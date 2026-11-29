const puppeteer = require("puppeteer");

const ejs = require("ejs");

const path = require("path");

const fileController = require("./nongstfilecontroller.cjs");

const { applyStoredAdvanceToInvoices } = require("./billingPaymentHelpers.cjs");

const fs = require('fs');

const db = require("../config/db.cjs");


/**

 * Generates a bill by accepting customer details and product data, calculates totals,

 * GST, and then renders the bill in HTML format. Finally, the generated HTML content

 * is passed to the `uploadPdf` function to create and upload the PDF to the database.

 *

 * @param {Object} req - The request object containing the customer details and product data.

 * @param {Object} res - The response object used to send the result or errors.

 * @returns {number} - The next invoice number

 */


const invoiceNoFilePath = path.join(__dirname, '../All_invoice_no/nonGst-bill-invoiceNo.json');


const getInvoiceNumberFromFile = () => {

    return new Promise((resolve, reject) => {

        fs.readFile(invoiceNoFilePath, 'utf8', (err, data) => {

            if (err) {

                reject("Error reading nongst invoice number file");

            } else {

                const invoiceData = JSON.parse(data);

                resolve(invoiceData.current_invoice_no);

            }

        });

    });

};


const updateInvoiceNumberInFile = (newInvoiceNo) => {

    return new Promise((resolve, reject) => {

        fs.readFile(invoiceNoFilePath, 'utf8', (err, data) => {

            if (err) {

                reject("Error reading invoice number file");

            } else {

                const invoiceData = JSON.parse(data);

                invoiceData.current_invoice_no = newInvoiceNo;


                fs.writeFile(invoiceNoFilePath, JSON.stringify(invoiceData), (err) => {

                    if (err) {

                        reject("Error writing invoice number file");

                    } else {

                        resolve();

                    }

                });

            }

        });

    });

};


// This is the wrapper function where we can await async calls

async function initializeInvoiceNumber() {

    let invoiceNo = await getInvoiceNumberFromFile(); // In-memory variable to store the last invoice number

    return invoiceNo;

}


// Call the function and store the invoice number

initializeInvoiceNumber().then(invoiceNo => {

    // console.log("Starting with invoice number:", invoiceNo);

}).catch(err => {

    console.error("Error initializing invoice number:", err);

});


// Async function to get the next invoice number

async function nongst_getNextInvoiceNumber() {

    let invoiceNo = await initializeInvoiceNumber(); // Get the current invoice number

    invoiceNo += 1;

    await updateInvoiceNumberInFile(invoiceNo); // Update the invoice number in the file

    return invoiceNo;

}



exports.generate_nongst_Bill = async (req, res) => {

    try {

        const {

            customerName,

            customerMobile,

            customerAddress,

            // customerGstin,

            products,

        } = req.body;


        // Validate that all required fields are present in the request body

        if (

            !customerName ||

            !customerMobile ||

            !customerAddress ||

            // !customerGstin ||

            !products

        ) {

            return res.status(400).json({ error: "Invalid request data" }); // Return error if any required data is missing

        }


        // Trim extra spaces from customerName

        const trimmedCustomerName = customerName.trim();


        if (!Array.isArray(products) || products.length === 0) {

            return res.status(400).json({ error: "At least one product is required" });

        }


        // Calculate total, GST, and other necessary values for the bill

        let total = 0;

        products.forEach((product) => {

            total += product.quantity * product.rate; // Calculate total based on quantity and rate

        });


        if (isNaN(total)) {

            return res.status(400).json({ error: "Invalid product quantities or rates" });

        }


        const gstRate = 0.18; // Define GST rate as 18%

        const cgst = (total * gstRate) / 2; // Calculate CGST (half of total GST)

        const sgst = (total * gstRate) / 2; // Calculate SGST (half of total GST)

        const totalIncludingGST = total; // Calculate total amount including GST


        // Add the current date as the invoice date

        let invoiceDate = new Date(); // Get the current date as a valid Date object


        /**

         * Function to format the date in dd/mm/yyyy format.

         *

         * @param {Date} date - The Date object to be formatted.

         * @returns {string} - Formatted date in dd/mm/yyyy format.

         */

        function formatDate(date) {

            if (!(date instanceof Date) || isNaN(date)) {

                throw new Error("Invalid date object"); // Validate if the input is a valid Date object

            }


            const day = String(date.getDate()).padStart(2, "0"); // Ensure day is two digits

            const month = String(date.getMonth() + 1).padStart(2, "0"); // Month is 0-based, so add 1

            const year = date.getFullYear(); // Get the full year

            return `${day}/${month}/${year}`; // Return formatted date

        }


        try {

            const formattedInvoiceDate = formatDate(invoiceDate); // Format the invoice date

            // console.log(formattedInvoiceDate); // Output will be in dd/mm/yyyy format

            invoiceDate = formattedInvoiceDate; // Assign the formatted date to invoiceDate

        } catch (error) {

            console.error(error.message); // Log any errors that occur during date formatting

        }


        const nongst_invoiceNo = await nongst_getNextInvoiceNumber();


        // invoiceNo = await getNextInvoiceNumber();

        // Insert into gstBillingLedger after customer insertion or check

        await db.promise().query(

            `INSERT INTO nongstBillingLedger (Date, InvoiceNo, CustomerName, ContactNumber, Company, PaymentStatus, PaymentMethod, TotalAmount, TotalPaid)

             VALUES (NOW(), ?, ?, ?, 'OmSai Generators', 'Due', 'None', ?, 0)`,

            [nongst_invoiceNo, trimmedCustomerName, customerMobile, totalIncludingGST.toFixed(2)] // Ensure TotalAmount has .00

        );


        await new Promise((resolve) => {
            applyStoredAdvanceToInvoices("nongst", trimmedCustomerName, () => resolve());
        });


        // Render the bill template using EJS with all necessary variables

        const billHtml = await ejs.renderFile(

            path.join(__dirname, "..", "views", "nongst-bill-template.ejs"),

            {

                nongst_invoiceNo,

                invoiceDate,

                customerName: trimmedCustomerName,

                customerMobile,

                customerAddress,

                // customerGstin,

                products,

                total,

                gstRate,

                cgst,

                sgst,

                totalIncludingGST,

            }

        );


        // Add the rendered bill HTML to the request body to be used by the uploadPdf function

        req.body.htmlContent = billHtml; // Pass the generated HTML as a new property in the request body

        req.body.payloadJson = JSON.stringify({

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


        // Call the uploadPdf function from the fileController to generate and upload the PDF

        fileController.nongst_uploadPdf(req, res); // Delegate the PDF creation and upload process to the fileController

    } catch (error) {

        console.error("Error generating bill:", error); // Log errors related to bill generation

        if (!res.headersSent) {

            res.status(500).json({ error: "Error generating the bill" }); // Return error response in case of failure

        }

    }

};

