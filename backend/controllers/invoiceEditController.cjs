const db = require("../config/db.cjs");
const path = require("path");
const ejs = require("ejs");
const puppeteer = require("puppeteer");
const timemoment = require("moment-timezone");

async function generatePdfFromHtml(htmlContent) {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  await page.setContent(htmlContent);
  const pdfArray = await page.pdf({ format: "A4" });
  await browser.close();
  return Buffer.from(pdfArray);
}

function parseCreatedAtParam(raw) {
  const s = decodeURIComponent(String(raw || "").trim());
  const parsedDate = timemoment.tz(s, "YYYY-MM-DD HH:mm:ss", "Asia/Kolkata");
  if (!parsedDate.isValid()) return null;
  return parsedDate.format("YYYY-MM-DD HH:mm:ss");
}

function invoiceDateFromDb(formattedDate) {
  return timemoment
    .tz(formattedDate, "YYYY-MM-DD HH:mm:ss", "Asia/Kolkata")
    .format("DD/MM/YYYY");
}

exports.getGstInvoicePayload = (req, res) => {
  let { customer_name, created_at } = req.params;
  customer_name = decodeURIComponent(customer_name).trim();
  const formattedDate = parseCreatedAtParam(created_at);
  if (!formattedDate) {
    return res.status(400).json({ error: "Invalid date format." });
  }
  db.query(
    "SELECT payload_json, invoiceno, customer_name, created_at FROM invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",
    [customer_name, formattedDate],
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: "Database error" });
      }
      if (!rows.length) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      const raw = rows[0].payload_json;
      if (!raw || String(raw).trim() === "") {
        return res.json({
          editable: false,
          message: "This invoice has no saved line items (older PDF-only record).",
        });
      }
      try {
        const payload = JSON.parse(raw);
        return res.json({
          editable: true,
          payload,
          invoiceno: rows[0].invoiceno,
          created_at: rows[0].created_at,
        });
      } catch (e) {
        console.error(e);
        return res.status(500).json({ error: "Invalid payload in database" });
      }
    }
  );
};

exports.getNonGstInvoicePayload = (req, res) => {
  let { customer_name, created_at } = req.params;
  customer_name = decodeURIComponent(customer_name).trim();
  const formattedDate = parseCreatedAtParam(created_at);
  if (!formattedDate) {
    return res.status(400).json({ error: "Invalid date format." });
  }
  db.query(
    "SELECT payload_json, customer_name, created_at FROM non_gst_invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",
    [customer_name, formattedDate],
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: "Database error" });
      }
      if (!rows.length) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      const raw = rows[0].payload_json;
      if (!raw || String(raw).trim() === "") {
        return res.json({
          editable: false,
          message: "This invoice has no saved line items (older PDF-only record).",
        });
      }
      try {
        const payload = JSON.parse(raw);
        return res.json({
          editable: true,
          payload,
          created_at: rows[0].created_at,
        });
      } catch (e) {
        console.error(e);
        return res.status(500).json({ error: "Invalid payload in database" });
      }
    }
  );
};

function validateGstProducts(products) {
  if (!Array.isArray(products) || products.length === 0) {
    return "At least one product line is required.";
  }
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    if (
      isNaN(p.quantity) ||
      isNaN(p.rate) ||
      isNaN(p.gst)
    ) {
      return `Invalid product data at index ${i}.`;
    }
    if (p.gst < 0 || p.gst > 100) {
      return `Invalid GST at index ${i}.`;
    }
  }
  return null;
}

exports.updateGstInvoice = async (req, res) => {
  let { customer_name, created_at } = req.params;
  customer_name = decodeURIComponent(customer_name).trim();
  const formattedDate = parseCreatedAtParam(created_at);
  if (!formattedDate) {
    return res.status(400).json({ error: "Invalid date format." });
  }

  const { customerMobile, customerAddress, customerGstin, products } = req.body;
  if (!customerMobile || !customerAddress || !customerGstin || !products) {
    return res.status(400).json({ error: "Invalid request data" });
  }
  const errMsg = validateGstProducts(products);
  if (errMsg) return res.status(400).json({ error: errMsg });

  try {
    const [rows] = await db.promise().query(
      "SELECT payload_json, invoiceno FROM invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",
      [customer_name, formattedDate]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Invoice not found" });
    }
    if (!rows[0].payload_json || String(rows[0].payload_json).trim() === "") {
      return res.status(400).json({
        error: "This invoice cannot be edited (no product data stored).",
      });
    }
    const invoiceNo = rows[0].invoiceno;
    if (invoiceNo == null) {
      return res.status(400).json({ error: "Missing invoice number on record." });
    }

    const trimmedCustomerName = customer_name.trim();
    let total = 0;
    let totalGST = 0;
    products.forEach((product) => {
      const productTotal = product.quantity * product.rate;
      total += productTotal;
      totalGST += Math.round((productTotal * parseFloat(product.gst)) / 100);
    });
    const cgst = Math.round(totalGST / 2);
    const sgst = Math.round(totalGST / 2);
    const totalIncludingGST = total + cgst + sgst;
    const gstRateDisplay = total > 0 ? (totalGST / total) * 100 : 0;

    const billHtml = await ejs.renderFile(
      path.join(__dirname, "..", "views", "bill-template.ejs"),
      {
        invoiceNo,
        invoiceDate: invoiceDateFromDb(formattedDate),
        customerName: trimmedCustomerName,
        customerMobile,
        customerAddress,
        customerGstin,
        products,
        total,
        gstRate: gstRateDisplay,
        cgst: cgst.toFixed(0),
        sgst: sgst.toFixed(0),
        totalIncludingGST: totalIncludingGST.toFixed(2),
      }
    );

    const pdfBuffer = await generatePdfFromHtml(billHtml);
    const payloadJson = JSON.stringify({
      version: 1,
      customerName: trimmedCustomerName,
      customerMobile,
      customerAddress,
      customerGstin,
      products,
      invoiceNo: String(invoiceNo),
      total,
      totalGST,
      cgst,
      sgst,
      totalIncludingGST: totalIncludingGST.toFixed(2),
    });

    await db.promise().query(
      "UPDATE invoice SET invoice_pdf = ?, payload_json = ? WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",
      [pdfBuffer, payloadJson, trimmedCustomerName, formattedDate]
    );

    await db.promise().query(
      "UPDATE gstBillingLedger SET TotalAmount = ? WHERE InvoiceNo = ? AND LOWER(TRIM(CustomerName)) = LOWER(TRIM(?))",
      [totalIncludingGST.toFixed(2), String(invoiceNo), trimmedCustomerName]
    );

    return res.json({ message: "Invoice updated successfully" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Error updating invoice" });
  }
};

function validateNonGstProducts(products) {
  if (!Array.isArray(products) || products.length === 0) {
    return "At least one product line is required.";
  }
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    if (isNaN(p.quantity) || isNaN(p.rate)) {
      return `Invalid product data at index ${i}.`;
    }
  }
  return null;
}

exports.updateNonGstInvoice = async (req, res) => {
  let { customer_name, created_at } = req.params;
  customer_name = decodeURIComponent(customer_name).trim();
  const formattedDate = parseCreatedAtParam(created_at);
  if (!formattedDate) {
    return res.status(400).json({ error: "Invalid date format." });
  }

  const { customerMobile, customerAddress, products } = req.body;
  if (!customerMobile || !customerAddress || !products) {
    return res.status(400).json({ error: "Invalid request data" });
  }
  const errMsg = validateNonGstProducts(products);
  if (errMsg) return res.status(400).json({ error: errMsg });

  try {
    const [rows] = await db.promise().query(
      "SELECT payload_json FROM non_gst_invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",
      [customer_name, formattedDate]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Invoice not found" });
    }
    if (!rows[0].payload_json || String(rows[0].payload_json).trim() === "") {
      return res.status(400).json({
        error: "This invoice cannot be edited (no product data stored).",
      });
    }
    let prev;
    try {
      prev = JSON.parse(rows[0].payload_json);
    } catch {
      return res.status(500).json({ error: "Invalid stored payload" });
    }
    const nongst_invoiceNo = prev.invoiceNo;
    if (!nongst_invoiceNo) {
      return res.status(400).json({ error: "Missing invoice number in saved payload." });
    }

    const trimmedCustomerName = customer_name.trim();
    let total = 0;
    products.forEach((product) => {
      total += product.quantity * product.rate;
    });
    const gstRate = 0.18;
    const cgst = (total * gstRate) / 2;
    const sgst = (total * gstRate) / 2;
    const totalIncludingGST = total;

    const billHtml = await ejs.renderFile(
      path.join(__dirname, "..", "views", "nongst-bill-template.ejs"),
      {
        nongst_invoiceNo,
        invoiceDate: invoiceDateFromDb(formattedDate),
        customerName: trimmedCustomerName,
        customerMobile,
        customerAddress,
        products,
        total,
        gstRate,
        cgst,
        sgst,
        totalIncludingGST,
      }
    );

    const pdfBuffer = await generatePdfFromHtml(billHtml);
    const payloadJson = JSON.stringify({
      version: 1,
      customerName: trimmedCustomerName,
      customerMobile,
      customerAddress,
      products,
      invoiceNo: String(nongst_invoiceNo),
      total,
      cgst,
      sgst,
      totalIncludingGST: totalIncludingGST.toFixed(2),
    });

    await db.promise().query(
      "UPDATE non_gst_invoice SET invoice_pdf = ?, payload_json = ? WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",
      [pdfBuffer, payloadJson, trimmedCustomerName, formattedDate]
    );

    await db.promise().query(
      "UPDATE nongstBillingLedger SET TotalAmount = ? WHERE InvoiceNo = ? AND LOWER(TRIM(CustomerName)) = LOWER(TRIM(?))",
      [totalIncludingGST.toFixed(2), String(nongst_invoiceNo), trimmedCustomerName]
    );

    return res.json({ message: "Invoice updated successfully" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Error updating invoice" });
  }
};
