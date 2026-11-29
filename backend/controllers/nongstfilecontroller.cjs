// const puppeteer = require("puppeteer");

// const db = require("../config/db.cjs");

// const multer = require("multer");


// // Set up multer storage to handle file uploads in memory

// // 'pdfFile' is the name of the field in the form used for file upload

// const storage = multer.memoryStorage();

// const nongst_upload = multer({ storage: storage }).single("pdfFile");


// /**

//  * Generates a PDF document from the provided HTML content.

//  *

//  * This function uses Puppeteer to render the HTML content in a headless browser,

//  * and then generates a PDF document from the rendered content.

//  *

//  * @param {string} htmlContent - The HTML content that needs to be converted into PDF.

//  * @returns {Buffer} - Returns the generated PDF as a Buffer.

//  */

// const generatePdfFromHtml = async (htmlContent) => {

//     const browser = await puppeteer.launch(); // Launch a headless browser

//     const page = await browser.newPage(); // Create a new page/tab in the browser

//     await page.setContent(htmlContent); // Set the HTML content to the page

//     const pdfArray = await page.pdf(); // Generate PDF as a Uint8Array

//     await browser.close(); // Close the browser after PDF generation


//     const pdfBuffer = Buffer.from(pdfArray); // Convert the Uint8Array to a Buffer

//     return pdfBuffer; // Return the PDF Buffer

// };


// /**

//  * Handles the upload of the generated PDF to the database.

//  *

//  * This function expects HTML content in the request body, generates a PDF from it,

//  * and then stores the PDF in a MySQL database.

//  *

//  * @param {Object} req - The request object containing the HTML content.

//  * @param {Object} res - The response object used to send back the result or error.

//  */

// const nongst_uploadPdf = async (req, res) => {

//     try {

//         const htmlContent = req.body.htmlContent; // Retrieve HTML content from the request body

//         if (!htmlContent) {

//             return res.status(400).send("HTML content is missing"); // Handle missing HTML content

//         }


//         const pdfBuffer = await generatePdfFromHtml(htmlContent); // Generate the PDF from HTML content


//         if (!Buffer.isBuffer(pdfBuffer)) {

//             return res.status(500).send("Generated PDF is not a valid buffer."); // Validate if PDF is generated correctly

//         }


//         const timestamp = Date.now(); // Generate a unique filename using the current timestamp

//         const fileName = `bill-${timestamp}.pdf`; // Example: bill-1634667815000.pdf

//         const customerName = req.body.customerName;


//         // SQL query to insert the generated PDF into the database

//         const query =

//             "INSERT INTO non_gst_invoice (customer_name, invoice_pdf) VALUES (?, ?)";

//         db.query(query, [customerName, pdfBuffer], (err, results) => {

//             if (err) {

//                 return res.status(500).send("Error saving file to database."); // Handle database errors

//             }

//             res.send(

//                 `PDF generated and uploaded successfully with name: ${fileName}`

//             ); // Success response

//         });

//     } catch (error) {

//         console.error(error);

//         res.status(500).send("Error generating PDF"); // Handle unexpected errors

//     }

// };


// /**

//  * Downloads a PDF file from the MySQL database by its ID.

//  *

//  * This function retrieves the PDF file from the database and sends it as a downloadable

//  * response to the client. The client receives the PDF file with the proper content type

//  * and filename for download.

//  *

//  * @param {Object} req - The request object containing the file ID in the URL params.

//  * @param {Object} res - The response object used to send the file or error.

//  */

// const downloadFile = (req, res) => {

//     const fileId = req.params.id; // Get the file ID from the URL parameters


//     // SQL query to fetch the file's name and binary data from the database

//     const query = "SELECT customer_name, invoice_pdf FROM non_gst_invoice WHERE customername = ?";

//     db.query(query, [fileId], (err, results) => {

//         if (err || results.length === 0) {

//             return res.status(404).send("File not found."); // Handle file not found or query error

//         }


//         const file = results[0]; // Retrieve the first result from the query

//         const pdfBuffer = Buffer.from(file.file_data, "utf-8"); // Convert the stored data back to a Buffer


//         // Set the response headers for PDF file download

//         res.setHeader("Content-Type", "application/pdf");

//         res.setHeader(

//             "Content-Disposition",

//             `attachment; filename=${file.file_name}`

//         );


//         res.send(pdfBuffer); // Send the PDF buffer as a response to download

//     });

// };


// // Export the functions to be used in other parts of the application

// module.exports = { nongst_uploadPdf, downloadFile, nongst_upload };



const puppeteer = require("puppeteer");

const db = require("../config/db.cjs");

const multer = require("multer");


// Set up multer storage to handle file uploads in memory

const storage = multer.memoryStorage();

const nongst_upload = multer({ storage: storage }).single("pdfFile");


// Generates PDF from HTML content

const generatePdfFromHtml = async (htmlContent) => {

    const browser = await puppeteer.launch();

    const page = await browser.newPage();

    await page.setContent(htmlContent);

    const pdfArray = await page.pdf();

    await browser.close();

    const pdfBuffer = Buffer.from(pdfArray);

    return pdfBuffer;

};


// Function to insert invoice details (PDF) into 'non_gst_invoice' table

const insertInvoice = (customerName, pdfBuffer, fileName, res, meta = {}) => {


    // Trim extra spaces from customerName

    const trimmedCustomerName = customerName.trim();

    const payloadJson = meta.payloadJson && String(meta.payloadJson).trim() !== "" ? String(meta.payloadJson) : null;


    const query =

        payloadJson

            ? "INSERT INTO non_gst_invoice (customer_name, invoice_pdf, payload_json) VALUES (?, ?, ?)"

            : "INSERT INTO non_gst_invoice (customer_name, invoice_pdf, created_at) VALUES (?, ?, NOW())";


    const params = payloadJson ? [trimmedCustomerName, pdfBuffer, payloadJson] : [trimmedCustomerName, pdfBuffer];


    // Execute the query, passing the necessary data

    db.query(query, params, (err, results) => {

        if (err) {

            console.error("Error saving file to database:", err); // Log any error that occurs during the insert

            return res.status(500).send("Error saving file to database.");

        }

        

        // Send success response once the invoice has been successfully inserted

        res.send(`PDF generated and uploaded successfully for customer: ${fileName}`);

    });

};


// Handles the upload of the generated PDF to the database

const nongst_uploadPdf = async (req, res) => {

    try {

        const htmlContent = req.body.htmlContent; // Retrieve the HTML content from the request body

        if (!htmlContent) {

            return res.status(400).send("HTML content is missing"); // Handle missing HTML content

        }


        

        const pdfBuffer = await generatePdfFromHtml(htmlContent); // Generate the PDF buffer from HTML content

        if (!Buffer.isBuffer(pdfBuffer)) {

            return res.status(500).send("Generated PDF is not a valid buffer.");

        }

        

        const timestamp = Date.now();

        const fileName = `bill-${timestamp}.pdf`;

        const { customerName, customerMobile, customerAddress } = req.body;

        

        const trimmedCustomerName = customerName.trim();

        // Check if the customer already exists in the 'nongst_customer' table

        const customerQuery = "SELECT id FROM nongst_customer WHERE name = ? AND mobile = ? AND address = ?";

        db.query(customerQuery, [trimmedCustomerName, customerMobile, customerAddress], (err, results) => {

            if (err) {

                console.error("Error checking customer in database:", err); // Log database errors

                return res.status(500).send("Error checking customer in database.");

            }


            if (results.length > 0) {

                // Customer exists, insert the PDF into 'non_gst_invoice' table (using customer name)

                insertInvoice(trimmedCustomerName, pdfBuffer, fileName, res, {

                    payloadJson: req.body.payloadJson,

                });

            } else {

                // Customer doesn't exist, insert customer details and then insert the PDF

                const insertCustomerQuery =

                    "INSERT INTO nongst_customer (name, mobile, address, created_at) VALUES (?, ?, ?, NOW())";


                // Execute the insert query for the customer

                db.query(insertCustomerQuery, [trimmedCustomerName, customerMobile, customerAddress], (err, insertResults) => {

                    if (err) {

                        console.error("Error saving customer to database:", err); // Log database errors

                        if (err.code === 'ER_DUP_ENTRY' && err.sqlMessage && err.sqlMessage.includes('mobile')) {

                            return res.status(409).json({ error: "DUPLICATE_MOBILE", message: "A customer with this mobile number already exists." });

                        }

                        return res.status(500).json({ error: "DB_ERROR", message: "Error saving customer to database." });

                    }


                    // Now that customer is inserted, insert the PDF into 'non_gst_invoice' table (using customer name)

                    insertInvoice(trimmedCustomerName, pdfBuffer, fileName, res, {

                        payloadJson: req.body.payloadJson,

                    }); // Use customerName (not customerId)

                });

            }

        });

    } catch (error) {

        console.error("Error generating PDF:", error); // Log any unexpected errors

        res.status(500).send("Error generating PDF");

    }

};


// Function to download a PDF file by its ID

const downloadFile = (req, res) => {

    const fileId = req.params.id;


    const query = "SELECT customer_name, invoice_pdf FROM non_gst_invoice WHERE id = ?";

    db.query(query, [fileId], (err, results) => {

        if (err || results.length === 0) {

            return res.status(404).send("File not found.");

        }


        const file = results[0];

        const pdfBuffer = Buffer.from(file.invoice_pdf);


        res.setHeader("Content-Type", "application/pdf");

        res.setHeader("Content-Disposition", `attachment; filename=${file.customer_name}.pdf`);


        res.send(pdfBuffer);

    });

};


// Export the functions to be used in other parts of the application

module.exports = { nongst_uploadPdf, downloadFile, nongst_upload };



