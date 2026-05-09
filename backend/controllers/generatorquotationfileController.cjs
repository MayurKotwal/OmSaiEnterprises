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
 * Handles the upload of the generated PDF to the database.
 *
 * @param {Object} req - The request object containing the HTML content and timestamp.
 * @param {Object} res - The response object used to send back the result or error.
 */
// Function to insert invoice details (PDF) into 'quotations_pdf' table
const insertInvoice = (customerName, pdfBuffer, fileName, res) => {
    // Prepare the SQL query to insert the invoice into the non_gst_invoice table
    const query =
        "INSERT INTO generator_quotations_pdf (customer_name, invoice_pdf, created_at) VALUES (?, ?, NOW())";

    // Execute the query, passing the necessary data
    db.query(query, [customerName, pdfBuffer], (err, results) => {
        if (err) {
            console.error("Error saving file to database:", err); // Log any error that occurs during the insert
            return res.status(500).send("Error saving file to database.");
        }
        
        // Send success response once the invoice has been successfully inserted
        res.send(`PDF generated and uploaded successfully for customer: ${fileName}`);
    });
};

// const uploadPdf = async (req, res) => {
//     try {
//         const htmlContent = req.body.htmlContent; // Retrieve HTML content from the request body
//         const customerName = req.body.customerName; // Retrieve customer name from the request body
//         const customerMobile = req.body.customerMobile; // Retrieve customer mobile from the request body
//         const customerAddress = req.body.customerAddress; // Retrieve customer address from the request body
//         const customerGstin = req.body.customerGstin;
//         const termsConditions = req.body.termsConditions;

//         if (!htmlContent || !customerName || !customerMobile || !customerAddress || !customerGstin || !termsConditions) {
//             // Handle missing fields
//             return res.status(400).send("HTML content, customer name, mobile, gstin, terms&conditions, address are required."); 
//         }

//         const pdfBuffer = await generatePdfFromHtml(htmlContent); // Generate the PDF from HTML content
//         const timestamp = Date.now();
//         const fileName = `bill-${timestamp}.pdf`;
//         if (!Buffer.isBuffer(pdfBuffer)) {
//             return res.status(500).send("Generated PDF is not a valid buffer."); // Validate if PDF is generated correctly
//         }

//         // Check if the customer already exists in the 'nongst_customer' table
//         const customerQuery = "SELECT id FROM quotation_customer WHERE name = ? AND mobile = ? AND address = ?";
//         db.query(customerQuery, [customerName, customerMobile, customerAddress], (err, results) => {
//             if (err) {
//                 console.error("Error checking customer in database:", err); // Log any error that occurs during the query
//                 return res.status(500).send("Error checking customer in database.");
//             }

//             if (results.length > 0) {
//                 //Customer exists, insert the PDF into 'invoice' table (using customer name and timestamp)
//                 insertInvoice(customerName, pdfBuffer, fileName, res);
//             } else {
//                 // Customer doesn't exist, insert customer details and then insert the PDF
//                 const insertCustomerQuery =
//                     "INSERT INTO quotation_customer (name, mobile, address, gstin, terms_conditions, created_at) VALUES (?, ?, ?, ?, ?, NOW())";

//                 // Execute the insert query for the customer
//                 db.query(insertCustomerQuery, [customerName, customerMobile, customerAddress, customerGstin, termsConditions], (err, insertResults) => {
//     		if (err) {
//         		console.error("Error saving customer to database:", err); // Log any error that occurs during the insert
//         		return res.status(500).send("Error saving customer to database.");
//     		}

//     		// Now that customer is inserted, insert the PDF into 'invoice' table (using customer name and timestamp)
//     		insertInvoice(customerName, pdfBuffer, fileName, res);
// 	     });

//             }
//         });
//     } catch (error) {
//         console.error("Error generating PDF:", error); // Log any unexpected errors
//         res.status(500).send("Error generating PDF");
//     }
// };

const uploadPdf = async (req, res) => {
    try {
        const htmlContent = req.body.htmlContent; // Retrieve HTML content from the request body
        const customerName = req.body.customerName; // Retrieve customer name from the request body
        const customerMobile = req.body.customerMobile; // Retrieve customer mobile from the request body
        const customerAddress = req.body.customerAddress; // Retrieve customer address from the request body
        const customerGstin = req.body.customerGstin;
        const termsConditions = req.body.termsConditions;

        if (!htmlContent || !customerName || !customerMobile || !customerAddress || !customerGstin || !termsConditions) {
            // Handle missing fields
            return res.status(400).send("HTML content, customer name, mobile, gstin, terms&conditions, address are required."); 
        }

        const pdfBuffer = await generatePdfFromHtml(htmlContent); // Generate the PDF from HTML content
        const timestamp = Date.now();
        const fileName = `bill-${timestamp}.pdf`;
        if (!Buffer.isBuffer(pdfBuffer)) {
            return res.status(500).send("Generated PDF is not a valid buffer."); // Validate if PDF is generated correctly
        }

        // Check if the customer already exists in the 'quotation_customer' table
        const customerQuery = "SELECT id FROM generator_quotation_customer WHERE name = ? AND mobile = ? AND address = ?";
        db.query(customerQuery, [customerName, customerMobile, customerAddress], (err, results) => {
            if (err) {
                console.error("Error checking customer in database:", err); // Log any error that occurs during the query
                return res.status(500).send("Error checking customer in database.");
            }

            if (results.length > 0) {
                // Customer exists, update terms_conditions
                const updateQuery = "UPDATE generator_quotation_customer SET terms_conditions = ?  WHERE id = ?";
                db.query(updateQuery, [termsConditions, results[0].id], (err, updateResults) => {
                    if (err) {
                        console.error("Error updating customer terms and conditions:", err);
                        return res.status(500).send("Error updating customer terms and conditions.");
                    }

                    // Insert the PDF into 'invoice' table (using customer name and timestamp)
                    insertInvoice(customerName, pdfBuffer, fileName, res);
                });
            } else {
                // Customer doesn't exist, insert customer details and then insert the PDF
                const insertCustomerQuery =
                    "INSERT INTO generator_quotation_customer (name, mobile, address, gstin, terms_conditions, created_at) VALUES (?, ?, ?, ?, ?, NOW())";

                // Execute the insert query for the customer
                db.query(insertCustomerQuery, [customerName, customerMobile, customerAddress, customerGstin, termsConditions], (err, insertResults) => {
                    if (err) {
                        console.error("Error saving customer to database:", err); // Log any error that occurs during the insert
                        return res.status(500).send("Error saving customer to database.");
                    }

                    // Now that customer is inserted, insert the PDF into 'invoice' table (using customer name and timestamp)
                    insertInvoice(customerName, pdfBuffer, fileName, res);
                });
            }
        });
    } catch (error) {
        console.error("Error generating PDF:", error); // Log any unexpected errors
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
    const query = "SELECT customer_name, invoice_pdf FROM generator_quotation_pdf WHERE customername = ?";
    db.query(query, [fileId], (err, results) => {
        if (err || results.length === 0) {
            return res.status(404).send("File not found."); // Handle file not found or query error
        }

        const file = results[0]; // Retrieve the first result from the query
        const pdfBuffer = Buffer.from(file.file_data, "utf-8"); // Convert the stored data back to a Buffer

        // Set the response headers for PDF file download
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=${file.file_name}`
        );

        res.send(pdfBuffer); // Send the PDF buffer as a response to download
    });
};

// Export the functions to be used in other parts of the application
module.exports = { uploadPdf, downloadFile, upload };
