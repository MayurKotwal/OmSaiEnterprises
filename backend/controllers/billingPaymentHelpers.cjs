const db = require("../config/db.cjs");

const ADVANCE_ONLY_SQL = " AND (invoice_no IS NULL OR invoice_no = '')";

function fetchAdvanceTotal(ledgerType, customerName, cb) {
  db.query(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM billing_payment_receipt
     WHERE ledger_type = ? AND LOWER(TRIM(customer_name)) = LOWER(TRIM(?))${ADVANCE_ONLY_SQL}`,
    [ledgerType, customerName],
    (err, rows) => {
      if (err) return cb(err);
      cb(null, parseFloat(rows[0].total) || 0);
    }
  );
}

function clearAdvanceCredits(ledgerType, customerName, cb) {
  db.query(
    `DELETE FROM billing_payment_receipt
     WHERE ledger_type = ? AND LOWER(TRIM(customer_name)) = LOWER(TRIM(?))${ADVANCE_ONLY_SQL}`,
    [ledgerType, customerName],
    cb
  );
}

function insertPaymentReceipt(
  ledgerType,
  customerName,
  amount,
  method,
  paymentDate,
  invoiceNo,
  cb
) {
  const amt = parseFloat(amount);
  if (!amt || amt <= 0) return cb(null);
  db.query(
    `INSERT INTO billing_payment_receipt
      (ledger_type, customer_name, invoice_no, amount, payment_method, payment_received_date)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      ledgerType,
      customerName.trim(),
      invoiceNo != null && String(invoiceNo).trim() !== ""
        ? String(invoiceNo).trim()
        : null,
      amt,
      method,
      paymentDate,
    ],
    cb
  );
}

function insertAdvanceCredit(
  ledgerType,
  customerName,
  amount,
  method,
  paymentDate,
  cb
) {
  insertPaymentReceipt(
    ledgerType,
    customerName,
    amount,
    method,
    paymentDate,
    null,
    cb
  );
}

function ledgerTableForType(ledgerType) {
  return ledgerType === "gst" ? "gstBillingLedger" : "nongstBillingLedger";
}

function processAllocations(
  ledgerType,
  customerName,
  method,
  paymentDateParam,
  allocations,
  remainingAmount,
  advanceTotal,
  cb
) {
  const ledgerTable = ledgerTableForType(ledgerType);

  if (allocations.length === 0) {
    return cb(null, remainingAmount);
  }

  const updateQuery = `
    UPDATE ${ledgerTable}
    SET TotalPaid = ?, PaymentStatus = ?, PaymentMethod = ?,
        PaymentReceivedDate = COALESCE(?, PaymentReceivedDate)
    WHERE InvoiceNo = ?`;

  let done = 0;

  const onError = (err) => db.rollback(() => cb(err));

  allocations.forEach((alloc) => {
    db.query(
      updateQuery,
      [
        alloc.newTotalPaid,
        alloc.newStatus,
        method,
        paymentDateParam,
        alloc.invoiceNo,
      ],
      (errUpd) => {
        if (errUpd) return onError(errUpd);

        insertPaymentReceipt(
          ledgerType,
          customerName,
          alloc.applied,
          method,
          paymentDateParam,
          alloc.invoiceNo,
          (errIns) => {
            if (errIns) return onError(errIns);
            done++;
            if (done === allocations.length) {
              cb(null, remainingAmount);
            }
          }
        );
      }
    );
  });
}

/**
 * Apply cash + any stored advance to due invoices (FIFO). Leftover is stored as advance.
 * Each applied chunk is stored as its own row in billing_payment_receipt.
 */
function runBillingPaymentAllocation(
  { ledgerType, customerName, method, cashAmount, paymentDateParam },
  cb
) {
  const ledgerTable = ledgerTableForType(ledgerType);
  let remainingAmount = parseFloat(cashAmount) || 0;

  db.beginTransaction((err) => {
    if (err) return cb(err);

    fetchAdvanceTotal(ledgerType, customerName, (errAdv, advanceTotal) => {
      if (errAdv) {
        return db.rollback(() => cb(errAdv));
      }

      clearAdvanceCredits(ledgerType, customerName, (errClear) => {
        if (errClear) {
          return db.rollback(() => cb(errClear));
        }

        remainingAmount += advanceTotal;

        const fetchQuery = `
          SELECT * FROM ${ledgerTable}
          WHERE LOWER(TRIM(CustomerName)) = LOWER(TRIM(?)) AND Due > 0
          ORDER BY Date ASC`;

        db.query(fetchQuery, [customerName], (errInv, invoices) => {
          if (errInv) {
            return db.rollback(() => cb(errInv));
          }

          const finishWithAdvance = (advanceRecorded, invoicesUpdated) => {
            const done = () => {
              db.commit((errCommit) => {
                if (errCommit) {
                  return db.rollback(() => cb(errCommit));
                }
                cb(null, {
                  advanceRecorded: advanceRecorded || 0,
                  advanceAppliedFromCredit: advanceTotal,
                  invoicesUpdated: invoicesUpdated || 0,
                  remainingBalance: remainingAmount,
                });
              });
            };

            if (remainingAmount > 0) {
              insertAdvanceCredit(
                ledgerType,
                customerName,
                remainingAmount,
                method,
                paymentDateParam,
                (errIns) => {
                  if (errIns) {
                    return db.rollback(() => cb(errIns));
                  }
                  done();
                }
              );
            } else {
              done();
            }
          };

          if (!invoices || invoices.length === 0) {
            if (remainingAmount <= 0) {
              return db.rollback(() =>
                cb(new Error("No due invoices and no payment amount to record"))
              );
            }
            return finishWithAdvance(remainingAmount, 0);
          }

          const allocations = [];

          invoices.forEach((invoice) => {
            if (remainingAmount <= 0) return;

            const invoiceDue = parseFloat(invoice.Due);
            const totalPaid = parseFloat(invoice.TotalPaid);
            let applied = 0;
            let newTotalPaid = totalPaid;
            let newStatus = "Due";

            if (remainingAmount >= invoiceDue) {
              applied = invoiceDue;
              newTotalPaid += invoiceDue;
              remainingAmount -= invoiceDue;
              newStatus = "Paid";
            } else {
              applied = remainingAmount;
              newTotalPaid += remainingAmount;
              remainingAmount = 0;
              newStatus = "Partial";
            }

            if (applied > 0) {
              allocations.push({
                invoiceNo: invoice.InvoiceNo,
                applied,
                newTotalPaid,
                newStatus,
              });
            }
          });

          if (allocations.length === 0) {
            return finishWithAdvance(remainingAmount, 0);
          }

          processAllocations(
            ledgerType,
            customerName,
            method,
            paymentDateParam,
            allocations,
            remainingAmount,
            advanceTotal,
            (errAlloc, remainingAfter) => {
              if (errAlloc) return cb(errAlloc);
              remainingAmount = remainingAfter;
              finishWithAdvance(
                remainingAmount > 0 ? remainingAmount : 0,
                allocations.length
              );
            }
          );
        });
      });
    });
  });
}

function processBillingPayment(
  { ledgerType, customerName, method, cashAmount, paymentDateParam },
  res
) {
  const amount = parseFloat(cashAmount);
  if (!customerName || !method || isNaN(amount) || amount <= 0) {
    if (!res.headersSent) {
      return res.status(400).json({ error: "Invalid input data" });
    }
    return;
  }

  runBillingPaymentAllocation(
    {
      ledgerType,
      customerName,
      method,
      cashAmount: amount,
      paymentDateParam,
    },
    (err, result) => {
      if (err) {
        console.error("Payment allocation failed:", err);
        if (!res.headersSent) {
          const msg = String(err.message || err);
          if (msg.includes("No due invoices and no payment")) {
            return res.status(400).json({ error: "Invalid payment amount" });
          }
          return res.status(500).json({ error: "Error processing payment" });
        }
        return;
      }

      if (!res.headersSent) {
        const isAdvanceOnly =
          result.invoicesUpdated === 0 && result.advanceRecorded > 0;
        res.json({
          message: isAdvanceOnly
            ? "Advance payment recorded successfully"
            : "Payment applied successfully",
          advanceRecorded: result.advanceRecorded,
          advanceAppliedFromCredit: result.advanceAppliedFromCredit,
          invoicesUpdated: result.invoicesUpdated,
          remainingBalance: result.remainingBalance,
        });
      }
    }
  );
}

function applyStoredAdvanceToInvoices(ledgerType, customerName, callback) {
  runBillingPaymentAllocation(
    {
      ledgerType,
      customerName,
      method: "advance",
      cashAmount: 0,
      paymentDateParam: null,
    },
    (err, result) => {
      if (err) {
        console.error("applyStoredAdvanceToInvoices:", err);
        return callback(err);
      }
      callback(null, result);
    }
  );
}

function fetchPaymentReceipts(ledgerType, customerName, cb) {
  db.query(
    `SELECT
       invoice_no AS invoiceNo,
       amount,
       payment_method AS paymentMethod,
       DATE_FORMAT(payment_received_date, '%Y-%m-%d') AS paymentReceivedDate,
       DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS createdAt
     FROM billing_payment_receipt
     WHERE ledger_type = ?
       AND LOWER(TRIM(customer_name)) = LOWER(TRIM(?))
     ORDER BY COALESCE(payment_received_date, DATE(created_at)) ASC, id ASC`,
    [ledgerType, customerName],
    (err, rows) => {
      if (err) return cb(err);
      cb(null, rows);
    }
  );
}

function getBillingPaymentLines(req, res) {
  const { ledger_type, customer_name } = req.query;
  if (
    !ledger_type ||
    !customer_name ||
    !["gst", "nongst"].includes(String(ledger_type))
  ) {
    return res
      .status(400)
      .json({ error: "ledger_type and customer_name required" });
  }
  fetchPaymentReceipts(
    String(ledger_type),
    String(customer_name),
    (err, rows) => {
      if (err) {
        console.error("Error fetching payment lines:", err);
        return res.status(500).json({ error: "Database error" });
      }
      res.json(rows);
    }
  );
}

module.exports = {
  processBillingPayment,
  applyStoredAdvanceToInvoices,
  fetchAdvanceTotal,
  fetchPaymentReceipts,
  getBillingPaymentLines,
};
