const express = require("express");

const db = require("./config/db.cjs");

const bodyParser = require("body-parser");

const billController = require("./controllers/billController.cjs");

const fileController = require("./controllers/fileController.cjs");

const CRUDController = require("./controllers/CRUDcontroller.cjs");

const invoiceEditController = require("./controllers/invoiceEditController.cjs");

const nongst_Bill = require("./controllers/nongstbillController.cjs");

const quotationbillController = require("./controllers/quotationbillController.cjs");

const quotationfileController = require("./controllers/quotationfileController.cjs");

const generatorquotationbillController = require("./controllers/generatorquotationbillController.cjs");

const cors = require("cors"); // Import cors

// const geoip = require("geoip-lite"); // Import geoip-lite

const path = require("path");

const app = express();

const port = 3000;

app.use(cors({ origin: "*" }));

// Middleware to parse raw data for HTML content

app.use(bodyParser.urlencoded({ extended: true }));

app.use(bodyParser.json());

//  Serve the React Web App on `/OmSaiWeb`



// app.get("/OmSaiWeb/*", (req, res) => {

//   res.sendFile(path.join(__dirname, "webbuild", "index.html"));

// });


//addvehicle

app.post("/addVehicle", CRUDController.addVehicle); //completely working

//update vehicle details

app.put("/updateCarDetails/:id", CRUDController.updateCarDetails); // completely working

//save cleared car details

app.post("/saveClearedDetails", CRUDController.saveClearedDetails); //completely working

//customer ledger for handling amounts

app.post("/processPendingAmount", CRUDController.processPendingAmount);

// get list of suggestions for issued to customer field

app.get("/issued-to-customer-suggestion",CRUDController.issued_to_customer_suggestion);

//delete vehicle

app.delete("/deleteVehicle/:id", CRUDController.deleteVehicle);

//allentries of vehicle

app.get("/allentries", CRUDController.allentries); //done with testing, completely working

//fetching data of all customer ledger

app.get("/search", CRUDController.search);

//particular customer ledger search

app.get("/getLedgerData", CRUDController.getledgerdata);

app.post("/saveCustomerLedger", CRUDController.saveCustomerLedger);

app.get("/searchById", CRUDController.searchbyID); //completely working

//EXPORTING DATA

app.get("/export-month", CRUDController.export_month); //completely working

//getting customer details for generating bill to known customer

app.get("/customers", CRUDController.customers);

//getting customer details auto fill for nongst invoice generation ( for existing nongstcustomers )

app.get("/nongstcustomer", CRUDController.nongstcustomers);

//getting quotation customer details , auto fill

app.get("/quotation-customers", CRUDController.quotationCustomers);

app.get(
  "/generator-quotation-customers",
  CRUDController.generatorquotationCustomers
);

// New route to generate a bill dynamically

app.post("/generate-bill", billController.generateBill); //done with testing, completely working

//route to nongst bill generation

app.post("/generate-nongst-bill", nongst_Bill.generate_nongst_Bill); //done with testing

//generate quotation

app.post("/generate-quotation", quotationbillController.generateBill);

app.post(
  "/generate-generator-quotation",
  generatorquotationbillController.generateBill
);

// Route to download PDF from MySQL

app.get("/download/:id", fileController.downloadFile); //implemented but not necessary for me

//Downloading invoice by CustomerName

app.get("/downloadByName/:customerName", CRUDController.downloadByName); //done with testing, completely working

//download gst invoice with timestamp

app.get(
  "/invoices/:customer_name(*)/:created_at/download",
  CRUDController.downloadwithTimestamp
);

//downloading quotations with customer name and timestamp

app.get(
  "/quotations/:customer_name(*)/:created_at/download",
  CRUDController.downloadQuotationwithTimestamp
);

app.get(
  "/generator-quotations/:customer_name(*)/:created_at/download",
  CRUDController.downloadgeneratorQuotationwithTimestamp
);

//download nongst invoice with timestamp

app.get(
  "/nongstinvoices/:customer_name(*)/:created_at/download",
  CRUDController.downloadnongstwithTimstamp
);

app.get(
  "/invoices/:customer_name(*)/:created_at/payload",
  invoiceEditController.getGstInvoicePayload
);

app.put(
  "/invoices/:customer_name(*)/:created_at",
  invoiceEditController.updateGstInvoice
);

app.get(
  "/nongstinvoices/:customer_name(*)/:created_at/payload",
  invoiceEditController.getNonGstInvoicePayload
);

app.put(
  "/nongstinvoices/:customer_name(*)/:created_at",
  invoiceEditController.updateNonGstInvoice
);

//downloading nongst invoice by customername

app.get(
  "/downloadnongstByName/:customerName",
  CRUDController.nongstInvoicedownloadByName
); //done with testing, completely working

//get list of all invoices

app.get("/allinvoices", CRUDController.invoices); //done with testing, completely working

//get list of all nongst invoices

app.get("/allnongstinvoices", CRUDController.nongst_invoices); //done with testing, completely working

//all quotations

app.get("/allquotations", CRUDController.quotations);

app.get("/allgeneratorquotations", CRUDController.generatorquotations);

//get invoice by customer name

app.get("/invoices/customer/:name", CRUDController.invoiceByCustomerName);

//get quotations by customer name

app.get("/quotations/customer/:name", CRUDController.quotationsByCustomerName);

app.get(
  "/generator-quotations/customer/:name",
  CRUDController.generatorquotationsByCustomerName
);

//get nongstinvoices by customer name

app.get(
  "/nongstinvoices/customer/:name",
  CRUDController.nongstinvoiceByCustomerName
);

//getting all gstbillingledger

app.get("/gstbillingledger", CRUDController.gstbillingledger);

//getting all nongstbillingledger

app.get("/nongstbillingledger", CRUDController.nongstbillingledger);

//adding ledger payments

app.post("/addPayment", CRUDController.addPayment);

//adding nonledger payments i.e generator ledger payments

app.post("/nonaddPayment", CRUDController.nonaddPayment);

app.get("/billing-advance-balance", CRUDController.getBillingAdvanceBalance);

const {
  getBillingPaymentLines,
} = require("./controllers/billingPaymentHelpers.cjs");
app.get("/billing-payment-lines", getBillingPaymentLines);

app.delete(
  "/deleteinvoices/:customerName(*)/:encodedCreatedAt",
  CRUDController.deleteInvoice
);

app.delete(
  "/deleteNonGstinvoices/:customerName(*)/:encodedCreatedAt",
  CRUDController.deleteNonGstInvoice
);

// app.get("/invoices/:customerName/:encodedCreatedAt/view", CRUDController.viewInvoice);

app.post("/api/transactions", (req, res) => {
  const { bankName, transactionType, amount, description } = req.body;

  // Basic input validation

  if (!bankName || !transactionType || !amount || isNaN(amount)) {
    return res.status(400).json({
      message:
        'Invalid input. Please provide bankName, transactionType ("credit" or "debit"), and a numeric amount.',
    });
  }

  if (transactionType !== "credit" && transactionType !== "debit") {
    return res
      .status(400)
      .json({ message: 'Transaction type must be "credit" or "debit".' });
  }

  const numericAmount = parseFloat(amount);

  // Begin a transaction

  db.beginTransaction((err) => {
    if (err) {
      console.error("Error starting transaction:", err);

      return res.status(500).json({ message: "Database error" });
    }

    // Retrieve the account by bankName (assumes bankName is unique)

    db.query(
      "SELECT id, current_balance FROM accounts WHERE name = ?",
      [bankName],
      (err, results) => {
        if (err) {
          return db.rollback(() => {
            console.error("Error selecting account:", err);

            return res.status(500).json({ message: "Database error" });
          });
        }

        if (results.length === 0) {
          return db.rollback(() => {
            return res.status(404).json({ message: "Account not found." });
          });
        }

        const account = results[0];

        // Convert the current_balance to a number

        let currentBalance = parseFloat(account.current_balance);

        let newBalance = currentBalance;

        // Update the balance based on transaction type

        if (transactionType === "credit") {
          newBalance += numericAmount;
        } else {
          // debit

          if (currentBalance < numericAmount) {
            return db.rollback(() => {
              return res
                .status(400)
                .json({ message: "Insufficient funds for debit transaction." });
            });
          }

          newBalance -= numericAmount;
        }

        // Log the balances for debugging

        console.log(
          "Old Balance:",
          currentBalance,
          "Transaction Amount:",
          numericAmount,
          "New Balance:",
          newBalance
        );

        // Insert the new transaction record

        const insertQuery = `

        INSERT INTO transactions (account_id, transaction_type, amount, description)

        VALUES (?, ?, ?, ?)

      `;

        db.query(
          insertQuery,
          [account.id, transactionType, numericAmount, description],
          (err, result) => {
            if (err) {
              return db.rollback(() => {
                console.error("Error inserting transaction:", err);

                return res.status(500).json({ message: "Database error" });
              });
            }

            // Update the account's current_balance

            db.query(
              "UPDATE accounts SET current_balance = ? WHERE id = ?",
              [newBalance, account.id],
              (err, result) => {
                if (err) {
                  return db.rollback(() => {
                    console.error("Error updating account balance:", err);

                    return res.status(500).json({ message: "Database error" });
                  });
                }

                // Commit the transaction

                db.commit((err) => {
                  if (err) {
                    return db.rollback(() => {
                      console.error("Error committing transaction:", err);

                      return res
                        .status(500)
                        .json({ message: "Database error" });
                    });
                  }

                  res.status(200).json({
                    message: "Transaction processed successfully",

                    newBalance,
                  });
                });
              }
            );
          }
        );
      }
    );
  });
});

app.get("/api/transactions", (req, res) => {
  const { bankName, filter, start_date, end_date } = req.query;

  if (!bankName) {
    return res.status(400).json({ message: "bankName is required." });
  }

  let query = `

    SELECT t.* 

    FROM transactions t 

    JOIN accounts a ON t.account_id = a.id 

    WHERE a.name = ?

  `;

  const params = [bankName];

  // If a filter is provided, compute the date boundaries using local time.

  if (filter) {
    let startDate, endDateObj;

    if (filter === "last7days") {
      startDate = new Date();

      startDate.setDate(startDate.getDate() - 7);

      endDateObj = new Date();
    } else if (filter === "lastMonth") {
      startDate = new Date();

      startDate.setMonth(startDate.getMonth() - 1);

      endDateObj = new Date();
    } else if (filter === "last3Months") {
      startDate = new Date();

      startDate.setMonth(startDate.getMonth() - 3);

      endDateObj = new Date();
    } else if (filter === "custom") {
      if (!start_date || !end_date) {
        return res
          .status(400)
          .json({
            message: "For custom filter, start_date and end_date are required.",
          });
      }

      startDate = new Date(start_date);

      endDateObj = new Date(end_date);
    }

    // Local date formatter: formats the date using local time parts.

    const formatDateLocal = (date) => {
      const pad = (num) => num.toString().padStart(2, "0");

      const year = date.getFullYear();

      const month = pad(date.getMonth() + 1); // Months are zero-based.

      const day = pad(date.getDate());

      const hours = pad(date.getHours());

      const minutes = pad(date.getMinutes());

      const seconds = pad(date.getSeconds());

      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    };

    // Append the date range condition to the query.

    query += " AND t.transaction_date BETWEEN ? AND ?";

    params.push(formatDateLocal(startDate));

    params.push(formatDateLocal(endDateObj));
  }

  // Execute the query

  db.query(query, params, (err, results) => {
    if (err) {
      console.error("Error fetching transactions:", err);

      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json({ transactions: results });
  });
});

app.post("/api/accounts", (req, res) => {
  const { name, opening_balance } = req.body;

  if (!name || !opening_balance || isNaN(opening_balance)) {
    return res.status(400).json({
      message:
        "Invalid input. Please provide a valid bank name and opening balance.",
    });
  }

  const numericBalance = parseFloat(opening_balance);

  const query =
    "INSERT INTO accounts (name, opening_balance, current_balance) VALUES (?, ?, ?)";

  db.query(query, [name, numericBalance, numericBalance], (err, result) => {
    if (err) {
      console.error("Error inserting bank:", err);

      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json({
      message: "Bank account added successfully",

      accountId: result.insertId,
    });
  });
});

app.delete("/api/accounts", (req, res) => {
  const { bankName } = req.body;

  if (!bankName) {
    return res
      .status(400)
      .json({ message: "Invalid input. Please provide a bank name." });
  }

  db.beginTransaction((err) => {
    if (err) {
      console.error("Error starting transaction:", err);

      return res.status(500).json({ message: "Database error" });
    }

    // Find the account by bankName (assuming bankName is unique)

    db.query(
      "SELECT id FROM accounts WHERE name = ?",
      [bankName],
      (err, results) => {
        if (err) {
          return db.rollback(() => {
            console.error("Error selecting account:", err);

            return res.status(500).json({ message: "Database error" });
          });
        }

        if (results.length === 0) {
          return db.rollback(() => {
            return res.status(404).json({ message: "Account not found." });
          });
        }

        const accountId = results[0].id;

        // Optionally, delete transactions for the account

        db.query(
          "DELETE FROM transactions WHERE account_id = ?",
          [accountId],
          (err, result) => {
            if (err) {
              return db.rollback(() => {
                console.error("Error deleting transactions:", err);

                return res.status(500).json({ message: "Database error" });
              });
            }

            // Delete the account

            db.query(
              "DELETE FROM accounts WHERE id = ?",
              [accountId],
              (err, result) => {
                if (err) {
                  return db.rollback(() => {
                    console.error("Error deleting account:", err);

                    return res.status(500).json({ message: "Database error" });
                  });
                }

                // Commit the transaction

                db.commit((err) => {
                  if (err) {
                    return db.rollback(() => {
                      console.error("Error committing transaction:", err);

                      return res
                        .status(500)
                        .json({ message: "Database error" });
                    });
                  }

                  res
                    .status(200)
                    .json({ message: "Bank account removed successfully" });
                });
              }
            );
          }
        );
      }
    );
  });
});

app.get("/api/accounts", (req, res) => {
  db.query("SELECT * FROM accounts", (err, results) => {
    if (err) {
      console.error("Error fetching accounts:", err);

      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json({ accounts: results });
  });
});

app.get("/unique-customers", CRUDController.getUniqueCustomers);

app.get("/cleared-details", CRUDController.getClearedDetailsByCustomer);

// Start the server

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
