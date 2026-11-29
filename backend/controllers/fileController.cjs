const puppeteer = require("puppeteer");

const db = require("../config/db.cjs");

const multer = require("multer");


// Set up multer storage to handle file uploads in memory

const storage = multer.memoryStorage();

const upload = multer({ storage: storage }).single("pdfFile");

/**

 * Generates a PDF document from the provided HTML content.

 *

 * @param {string} htmlContent - The HTML content that needs to be converted into PDF.

 * @returns {Buffer} - Returns the generated PDF as a Buffer.

 */

const generatePdfFromHtml = async (htmlContent) => {

    const browser = await puppeteer.launch(); // Launch a headless browser

    const page = await browser.newPage(); // Create a new page/tab in the browser

    await page.setContent(htmlContent); // Set the HTML content to the page

    const pdfArray = await page.pdf({ format: "A4" }); // Generate PDF as a Uint8Array

    await browser.close(); // Close the browser after PDF generation


    const pdfBuffer = Buffer.from(pdfArray); // Convert the Uint8Array to a Buffer

    return pdfBuffer; // Return the PDF Buffer

};


/**

 * Handles the insertion of invoice details (PDF) into the 'invoice' table.

 * Trims any extra spaces from the customer name before insertion.

 *

 * @param {string} customerName - The customer's name.

 * @param {Buffer} pdfBuffer - The generated PDF Buffer.

 * @param {string} fileName - The name of the file.

 * @param {Object} res - The response object.

 */

const insertInvoice = (customerName, pdfBuffer, fileName, res, meta = {}) => {

    // Trim extra spaces from customerName

    const trimmedCustomerName = customerName.trim();

    const invoiceNo = meta.invoiceNo != null ? parseInt(String(meta.invoiceNo), 10) : null;

    const payloadJson = meta.payloadJson && String(meta.payloadJson).trim() !== "" ? String(meta.payloadJson) : null;


    const query =

        invoiceNo != null && payloadJson

            ? "INSERT INTO invoice (customer_name, invoice_pdf, invoiceno, payload_json) VALUES (?, ?, ?, ?)"

            : "INSERT INTO invoice (customer_name, invoice_pdf, created_at) VALUES (?, ?, NOW())";


    const params =

        invoiceNo != null && payloadJson

            ? [trimmedCustomerName, pdfBuffer, invoiceNo, payloadJson]

            : [trimmedCustomerName, pdfBuffer];


    // Execute the query, passing the necessary data

    db.query(query, params, (err, results) => {

        if (err) {

            console.error("Error saving file to database:", err);

            return res.status(500).send("Error saving file to database.");

        }

        // Send success response once the invoice has been successfully inserted

        res.send(`PDF generated and uploaded successfully for customer: ${fileName}`);

    });

};

const uploadPdf = async (req, res) => {

    try {

        const htmlContent = req.body.htmlContent; // Retrieve HTML content from the request body

        const customerName = req.body.customerName; // Retrieve customer name from the request body

        const customerMobile = req.body.customerMobile; // Retrieve customer mobile from the request body

        const customerAddress = req.body.customerAddress; // Retrieve customer address from the request body

        const customerGstin = req.body.customerGstin;

        const totalIncludingGST = req.body.totalIncludingGST;


        if (!htmlContent || !customerName || !customerMobile || !customerAddress || !customerGstin) {

            return res.status(400).send("HTML content, customer name, mobile, gstin and address are required.");

        }

        // Trim extra spaces from customerName before any database work

        const trimmedCustomerName = customerName.trim();


        const pdfBuffer = await generatePdfFromHtml(htmlContent); // Generate the PDF from HTML content

        const timestamp = Date.now();

        const fileName = `bill-${timestamp}.pdf`;

        if (!Buffer.isBuffer(pdfBuffer)) {

            return res.status(500).send("Generated PDF is not a valid buffer.");

        }

        // Check if the customer already exists in the 'customer' table

        const customerQuery = "SELECT id FROM customer WHERE name = ? AND mobile = ? AND address = ?";

        db.query(customerQuery, [trimmedCustomerName, customerMobile, customerAddress], (err, results) => {

            if (err) {

                console.error("Error checking customer in database:", err);

                return res.status(500).send("Error checking customer in database.");

            }

            if (results.length > 0) {

                // Customer exists, insert the PDF into 'invoice' table (using trimmed customer name and timestamp)

                insertInvoice(trimmedCustomerName, pdfBuffer, fileName, res, {

                    invoiceNo: req.body.invoiceNo,

                    payloadJson: req.body.payloadJson,

                });

            } else {

                // Customer doesn't exist, insert customer details and then insert the PDF

                const insertCustomerQuery =

                    "INSERT INTO customer (name, mobile, address, gstin, created_at) VALUES (?, ?, ?, ?, NOW())";


                // Execute the insert query for the customer using the trimmed customer name

                db.query(insertCustomerQuery, [trimmedCustomerName, customerMobile, customerAddress, customerGstin], (err, insertResults) => {

                    if (err) {

                        console.error("Error saving customer to database:", err);

                        if (err.code === 'ER_DUP_ENTRY' && err.sqlMessage && err.sqlMessage.includes('mobile')) {

                            return res.status(409).json({ error: "DUPLICATE_MOBILE", message: "A customer with this mobile number already exists." });

                        }

                        if (err.code === 'ER_DUP_ENTRY' && err.sqlMessage && err.sqlMessage.includes('gstin')) {

                            return res.status(409).json({ error: "DUPLICATE_GSTIN", message: "A customer with this GSTIN already exists." });

                        }

                        return res.status(500).json({ error: "DB_ERROR", message: "Error saving customer to database." });

                    }


                    // Now that customer is inserted, insert the PDF into 'invoice' table (using trimmed customer name and timestamp)

                    insertInvoice(trimmedCustomerName, pdfBuffer, fileName, res, {

                        invoiceNo: req.body.invoiceNo,

                        payloadJson: req.body.payloadJson,

                    });

                });

            }       

        });

    } catch (error) {

        console.error("Error generating PDF:", error);

        res.status(500).send("Error generating PDF");

    }

};

/**

 * Downloads a PDF file from the MySQL database by its ID.

 *

 * This function retrieves the PDF file from the database and sends it as a downloadable

 * response to the client. The client receives the PDF file with the proper content type

 * and filename for download.

 *

 * @param {Object} req - The request object containing the file ID in the URL params.

 * @param {Object} res - The response object used to send the file or error.

 */

const downloadFile = (req, res) => {

    const fileId = req.params.id; // Get the file ID from the URL parameters


    // SQL query to fetch the file's name and binary data from the database

    const query = "SELECT customer_name, invoice_pdf FROM invoice WHERE customername = ?";

    db.query(query, [fileId], (err, results) => {

        if (err || results.length === 0) {

            return res.status(404).send("File not found.");

        }

        const file = results[0];

        const pdfBuffer = Buffer.from(file.file_data, "utf-8");

        // Set the response headers for PDF file download

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader("Content-Disposition", `attachment; filename=${file.file_name}`);

        res.send(pdfBuffer);

    });

};

module.exports = { uploadPdf, downloadFile, upload };