// const puppeteer = require("puppeteer");

// const ejs = require("ejs");

// const path = require("path");

// const fileController = require("./fileController.cjs");

// const fs = require('fs');

// const db = require("../config/db.cjs");


// // /**

// //  * Generates a bill by accepting customer details and product data, calculates totals,

// //  * GST, and then renders the bill in HTML format. Finally, the generated HTML content

// //  * is passed to the `uploadPdf` function to create and upload the PDF to the database.

// //  *

// //  * @param {Object} req - The request object containing the customer details and product data.

// //  * @param {Object} res - The response object used to send the result or errors.

// //  * @returns {number} - The next invoice number

// //  */


// const invoiceNoFilePath = path.join(__dirname, '../All_invoice_no/GST-bill-invoiceNo.json');


// const getInvoiceNumberFromFile = () => {

//     return new Promise((resolve, reject) => {

//         fs.readFile(invoiceNoFilePath, 'utf8', (err, data) => {

//             if (err) {

//                 reject("Error reading gst invoice number file");

//             } else {

//                 const invoiceData = JSON.parse(data);

//                 resolve(invoiceData.current_invoice_no);

//             }

//         });

//     });

// };


// const updateInvoiceNumberInFile = (newInvoiceNo) => {

//     return new Promise((resolve, reject) => {

//         fs.readFile(invoiceNoFilePath, 'utf8', (err, data) => {

//             if (err) {

//                 reject("Error reading invoice number file");

//             } else {

//                 const invoiceData = JSON.parse(data);

//                 invoiceData.current_invoice_no = newInvoiceNo;


//                 fs.writeFile(invoiceNoFilePath, JSON.stringify(invoiceData), (err) => {

//                     if (err) {

//                         reject("Error writing invoice number file");

//                     } else {

//                         resolve();

//                     }

//                 });

//             }

//         });

//     });

// };


// // This is the wrapper function where we can await async calls

// async function initializeInvoiceNumber() {

//     let invoiceNo = await getInvoiceNumberFromFile(); // In-memory variable to store the last invoice number

//     return invoiceNo;

// }


// // Call the function and store the invoice number

// initializeInvoiceNumber().then(invoiceNo => {

//     // console.log("Starting with invoice number:", invoiceNo);

// }).catch(err => {

//     console.error("Error initializing invoice number:", err);

// });


// // Async function to get the next invoice number

// async function getNextInvoiceNumber() {

//     let invoiceNo = await initializeInvoiceNumber(); // Get the current invoice number

//     invoiceNo += 1;

//     await updateInvoiceNumberInFile(invoiceNo); // Update the invoice number in the file

//     return invoiceNo;

// }



// exports.generateBill = async (req, res) => {

//     const {

//         customerName,

//         customerMobile,

//         customerAddress,

//         customerGstin,

//         products,

//     } = req.body;


//     // Validate that all required fields are present in the request body

//     if (

//         !customerName ||

//         !customerMobile ||

//         !customerAddress ||

//         !customerGstin ||

//         !products

//     ) {

//         return res.status(400).json({ error: "Invalid request data" });

//     }


//     // Validate product data

//     products.forEach((product, index) => {

//         if (isNaN(product.quantity) || isNaN(product.rate) || isNaN(product.gst)) {

//             console.error(`Invalid product data at index ${index}:`, product);

//             throw new Error(`Invalid product data at index ${index}: quantity, rate, or gst is not a number.`);

//         }

//         if (product.gst < 0 || product.gst > 100) {

//             throw new Error(`Invalid GST value in product at index ${index}. It must be a number between 0 and 100.`);

//         }

//     });


//     // Calculate total, GST, and other necessary values for the bill

//     let total = 0;

//     let totalGST = 0;


//     products.forEach((product) => {

//         const productTotal = product.quantity * product.rate;

//         total += productTotal; // Calculate total based on quantity and rate


//         const productGST = Math.round((productTotal * parseFloat(product.gst)) / 100); // Round GST to the nearest integer

//         totalGST += productGST; // Accumulate total GST

//     });


//     const cgst = Math.round(totalGST / 2); // Round CGST to the nearest integer

//     const sgst = Math.round(totalGST / 2); // Round SGST to the nearest integer

//     const totalIncludingGST = total + cgst + sgst; // Calculate total amount including GST


//     // console.log("Total:", total); // Debugging: Check the total amount

//     // console.log("Total GST:", totalGST); // Debugging: Check the total GST

//     // console.log("CGST:", cgst); // Debugging: Check CGST

//     // console.log("SGST:", sgst); // Debugging: Check SGST

//     // console.log("Total Including GST:", totalIncludingGST); // Debugging: Check totalIncludingGST


//     if (isNaN(totalIncludingGST)) {

//         throw new Error("Total including GST is not a valid number.");

//     }


//     const invoiceNo = await getNextInvoiceNumber();


//     // Insert into gstBillingLedger

//     db.promise().query(

//         `INSERT INTO gstBillingLedger (Date, InvoiceNo, CustomerName, ContactNumber, Company, PaymentStatus, PaymentMethod, TotalAmount, TotalPaid)

//          VALUES (NOW(), ?, ?, ?, 'OmSai Enterprises', 'Due', 'None', ?, 0)`,

//         [invoiceNo, customerName, customerMobile, totalIncludingGST.toFixed(2)] // Ensure TotalAmount has .00

//     );


//     // Render the bill template using EJS with all necessary variables

//     try {

//         const billHtml = await ejs.renderFile(

//             path.join(__dirname, "..", "views", "bill-template.ejs"),

//             {

//                 invoiceNo,

//                 // invoiceDate: new Date().toLocaleDateString(),

//                 invoiceDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }),

//                 customerName,

//                 customerMobile,

//                 customerAddress,

//                 customerGstin,

//                 products,

//                 total,

//                 gstRate: (totalGST / total) * 100, // Pass GST rate as a percentage for display

//                 cgst: cgst.toFixed(0), // Ensure CGST is an integer for display

//                 sgst: sgst.toFixed(0), // Ensure SGST is an integer for display

//                 totalIncludingGST: totalIncludingGST.toFixed(2), // Ensure totalIncludingGST has .00 for display

//             }

//         );


//         // Add the rendered bill HTML to the request body to be used by the uploadPdf function

//         req.body.htmlContent = billHtml;


//         // Call the uploadPdf function from the fileController to generate and upload the PDF

//         fileController.uploadPdf(req, res);

//     } catch (error) {

//         console.error("Error generating bill:", error);

//         res.status(500).json({ error: "Error generating the bill" });

//     }

// };



const puppeteer = require("puppeteer");

const ejs = require("ejs");

const path = require("path");

const fileController = require("./fileController.cjs");

const { applyStoredAdvanceToInvoices } = require("./billingPaymentHelpers.cjs");

const fs = require('fs');

const db = require("../config/db.cjs");


const invoiceNoFilePath = path.join(__dirname, '../All_invoice_no/GST-bill-invoiceNo.json');


const getInvoiceNumberFromFile = () => {

    return new Promise((resolve, reject) => {

        fs.readFile(invoiceNoFilePath, 'utf8', (err, data) => {

            if (err) {

                reject("Error reading gst invoice number file");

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


async function initializeInvoiceNumber() {

    let invoiceNo = await getInvoiceNumberFromFile();

    return invoiceNo;

}


initializeInvoiceNumber().then(invoiceNo => {

    // console.log("Starting with invoice number:", invoiceNo);

}).catch(err => {

    console.error("Error initializing invoice number:", err);

});


async function getNextInvoiceNumber() {

    let invoiceNo = await initializeInvoiceNumber();

    invoiceNo += 1;

    await updateInvoiceNumberInFile(invoiceNo);

    return invoiceNo;

}


exports.generateBill = async (req, res) => {

    try {

        const {

            customerName,

            customerMobile,

            customerAddress,

            customerGstin,

            products,

        } = req.body;


        if (

            !customerName ||

            !customerMobile ||

            !customerAddress ||

            !customerGstin ||

            !products

        ) {

            return res.status(400).json({ error: "Invalid request data" });

        }


        // Trim extra spaces from customerName

        const trimmedCustomerName = customerName.trim();


        if (!Array.isArray(products) || products.length === 0) {

            return res.status(400).json({ error: "At least one product is required" });

        }


        for (let index = 0; index < products.length; index++) {

            const product = products[index];

            if (isNaN(product.quantity) || isNaN(product.rate) || isNaN(product.gst)) {

                console.error(`Invalid product data at index ${index}:`, product);

                return res.status(400).json({

                    error: `Invalid product data at index ${index}: quantity, rate, or gst is not a number.`,

                });

            }

            if (product.gst < 0 || product.gst > 100) {

                return res.status(400).json({

                    error: `Invalid GST value in product at index ${index}. It must be a number between 0 and 100.`,

                });

            }

        }


        let total = 0;

        let totalGST = 0;


        products.forEach((product) => {

            const productTotal = product.quantity * product.rate;

            total += productTotal;

            const productGST = Math.round((productTotal * parseFloat(product.gst)) / 100);

            totalGST += productGST;

        });


        const cgst = Math.round(totalGST / 2);

        const sgst = Math.round(totalGST / 2);

        const totalIncludingGST = total + cgst + sgst;


        if (isNaN(totalIncludingGST)) {

            return res.status(400).json({ error: "Total including GST is not a valid number." });

        }


        const invoiceNo = await getNextInvoiceNumber();


        // Insert into gstBillingLedger

        await db.promise().query(

            `INSERT INTO gstBillingLedger (Date, InvoiceNo, CustomerName, ContactNumber, Company, PaymentStatus, PaymentMethod, TotalAmount, TotalPaid)

             VALUES (NOW(), ?, ?, ?, 'OmSai Enterprises', 'Due', 'None', ?, 0)`,

            [invoiceNo, trimmedCustomerName, customerMobile, totalIncludingGST.toFixed(2)]

        );


        await new Promise((resolve) => {
            applyStoredAdvanceToInvoices("gst", trimmedCustomerName, () => resolve());
        });


        const billHtml = await ejs.renderFile(

            path.join(__dirname, "..", "views", "bill-template.ejs"),

            {

                invoiceNo,

                invoiceDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }),

                customerName: trimmedCustomerName,

                customerMobile,

                customerAddress,

                customerGstin,

                products,

                total,

                gstRate: total > 0 ? (totalGST / total) * 100 : 0,

                cgst: cgst.toFixed(0),

                sgst: sgst.toFixed(0),

                totalIncludingGST: totalIncludingGST.toFixed(2),

            }

        );


        req.body.htmlContent = billHtml;

        req.body.invoiceNo = String(invoiceNo);

        req.body.payloadJson = JSON.stringify({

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


        fileController.uploadPdf(req, res);

    } catch (error) {

        console.error("Error generating bill:", error);

        if (!res.headersSent) {

            res.status(500).json({ error: "Error generating the bill" });

        }

    }

};

