  const db = require("../config/db.cjs");


  const moment = require('moment');



  const addVehicle = (req, res) => {


      const {


        id,


        name_of_vehicle,


        issued_to,


        Agreed_amount,


        Received_amount,


        date,


        driver_expense,


        Fuel_expense,


        Maintenance,


      } = req.body;


    


    


      const query = `INSERT INTO allentries (


          id, name_of_vehicle, issued_to, agreed_amount,


          received_amount, date, driver_expense, fuel_expense, maintenance


      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;


    


      db.query(


        query,


        [


          id,


          name_of_vehicle,


          issued_to,


          Agreed_amount,


          Received_amount,


          date,


          driver_expense,


          Fuel_expense,


          Maintenance


        ],  


        (err, results) => {


          if (err) {


            console.error("Error inserting data:", err);


            return res


              .status(500)


              .send({ error: "Error inserting data into the database" });


          }


          // Optionally send a success response


          res.status(200).send({ message: "Data inserted successfully" });


        }


      );


    };



    const updateCarDetails = (req, res) => {


        const { id } = req.params;


        const updates = req.body;


      


        try {


          if (!id) {


            return res.status(400).json({ error: "Vehicle ID is required." });


          }


      


          const fieldsToUpdate = [];


          const values = [];


      


          const fetchQuery = "SELECT received_amount, agreed_amount, pending_amount, issued_to FROM allentries WHERE id = ?";


          db.query(fetchQuery, [id], (fetchErr, fetchResults) => {


            if (fetchErr) {


              console.error("Error fetching vehicle details:", fetchErr);


              return res.status(500).json({ error: "Error fetching vehicle details." });


            }


      


            if (fetchResults.length === 0) {


              return res.status(404).json({ error: "Vehicle not found." });


            }


      


            const currentReceivedAmount = fetchResults[0].received_amount;


            const currentAgreedAmount = fetchResults[0].agreed_amount;


      


            // Handle updates for received_amount


            if (updates.received_amount) {


              const updatedReceivedAmount = currentReceivedAmount + updates.received_amount;


              fieldsToUpdate.push("received_amount = ?");


              values.push(updatedReceivedAmount);


              delete updates.received_amount;


            }


      


            // Handle updates for agreed_amount


            if (updates.agreed_amount) {


              fieldsToUpdate.push("agreed_amount = ?");


              values.push(updates.agreed_amount);


              delete updates.agreed_amount;


            }


      


            // Handle updates for other fields like issued_to


            if (updates.issued_to) {


              fieldsToUpdate.push("issued_to = ?");


              values.push(updates.issued_to);


              delete updates.issued_to;


            }


      


            // Add other fields from updates


            Object.keys(updates).forEach((key) => {


              fieldsToUpdate.push(`${key} = ?`);


              values.push(updates[key]);


            });


      


            if (fieldsToUpdate.length === 0) {


              return res.status(400).json({ error: "No valid fields provided for update." });


            }


      


            const query = `UPDATE allentries SET ${fieldsToUpdate.join(", ")} WHERE id = ?`;


            values.push(id);


      


            db.query(query, values, (err, result) => {


              if (err) {


                console.error("Error updating vehicle details:", err);


                return res.status(500).json({ error: "An error occurred while updating vehicle details." });


              }


      


              if (result.affectedRows === 0) {


                return res.status(404).json({ error: "Vehicle not found." });


              }


      


              res.status(200).json({ message: "Vehicle details updated successfully." });


            });


          });


        } catch (error) {


          console.error("Error updating vehicle details:", error);


          res.status(500).json({ error: "An error occurred while updating vehicle details." });


        }


    };



  const saveClearedDetails = (req, res) => {


    const { vehicle_number, agreed_amount, issued_to, total_expenses, cleared_date } = req.body;


    


    if (agreed_amount === 0 && issued_to === 'N/A') {


        return res.status(400).json({ message: 'No action needed as both agreed_amount and issued_to are zero.' });


    }


    


    const insertQuery = `


        INSERT INTO cleared_details (vehicle_number, agreed_amount, issued_to, total_expenses, cleared_at)


        VALUES (?, ?, ?, ?, ?)


    `;


    const insertValues = [vehicle_number, agreed_amount, issued_to, total_expenses, cleared_date];


    


    db.query(insertQuery, insertValues, (insertError, insertResults) => {


        if (insertError) {


            console.error('Error saving cleared details:', insertError);


            return res.status(500).json({ message: 'Failed to save cleared details.' });


        }


        


        // Now, only if the insert is successful, execute the update query.


        const updateQuery = `


            UPDATE allentries


            SET 


                issued_to = 'N/A',


                agreed_amount = 0,


                received_amount = 0,


                driver_expense = 0,


                fuel_expense = 0,


                maintenance = 0


            WHERE id = ?


        `;


    


        db.query(updateQuery, [vehicle_number], (updateError, updateResults) => {


            if (updateError) {


                console.error('Error updating allentries table:', updateError);


                return res.status(500).json({ message: 'Failed to update allentries table.' });


            }


    


            return res.status(200).json({ message: 'Everything went successfully.' });


        });


    });


  };





  const processPendingAmount = (req, res) => {


    const { vehicleId, pending_amount, customer_name } = req.body;



    // Validate input


    if (!customer_name || pending_amount === undefined) {


      return res.status(400).json({ message: 'Customer name and pending amount are required.' });


    }



    // Normalize customer_name to lowercase to avoid case sensitivity issues


    const normalizedCustomerName = customer_name.trim().toLowerCase();



    // Check if customer already exists


    const query = 'SELECT * FROM customer_ledger WHERE LOWER(customer_name) = ?';  // Use LOWER() for case-insensitive comparison


    db.query(query, [normalizedCustomerName], (error, results) => {


        if (error) {


            console.error('Database query failed:', error); // Improved logging


            return res.status(500).json({ message: 'Database query failed', error });


        }



        if (results.length > 0) {


            // Customer exists, update the record


            const updateQuery = `


                UPDATE customer_ledger 


                SET amount = amount + ?, transaction_type = 'debit', transaction_date = NOW(), 


                    notes = 'Pending amount processed', balance = balance - ?


                WHERE LOWER(customer_name) = ?`;  // Use LOWER() in the WHERE clause for case-insensitive update


            db.query(updateQuery, [pending_amount, pending_amount, normalizedCustomerName], (updateError) => {


                if (updateError) {


                    console.error('Failed to update customer:', updateError); // Improved logging


                    return res.status(500).json({ message: 'Failed to update customer', error: updateError });


                }


                return res.status(200).json({ message: 'Customer updated successfully.' });


            });


        } else {


            // Customer does not exist, insert a new record


            const insertQuery = `


                INSERT INTO customer_ledger (customer_name, transaction_type, amount, transaction_date, notes, balance) 


                VALUES (?, 'debit', ?, NOW(), 'Pending amount processed', ?)`; 


            const initialBalance = 0 - pending_amount; // Assuming balance starts as negative of pending amount


            db.query(insertQuery, [normalizedCustomerName, pending_amount, initialBalance], (insertError) => {


                if (insertError) {


                    console.error('Failed to insert customer:', insertError); // Improved logging


                    return res.status(500).json({ message: 'Failed to insert customer', error: insertError });


                }


                return res.status(201).json({ message: 'Customer inserted successfully.' });


            });


        }


    });


  };




  // const saveCustomerLedger = (req, res) => {


  //   const { customer_name, modifyAmount, transactionType } = req.body; // Destructure the request body



  //   // Validate input


  //   if (!customer_name || modifyAmount === undefined || transactionType === undefined) {


  //       return res.status(400).send({ error: 'Customer name, modify amount, and transaction type are required' });


  //   }



  //   // Prepare the SQL query to update the ledger


  //   // Assuming 'balance' is the field we want to update


  //   const query = `


  //       UPDATE customer_ledger 


  //       SET balance = balance + ? 


  //       WHERE customer_name = ?


  //   `;



  //   // Determine the amount to apply based on transaction type


  //   const amountToModify = transactionType === 'credit' ? parseFloat(modifyAmount) : -parseFloat(modifyAmount);



  //   // Execute the query


  //   db.query(query, [amountToModify, customer_name], (err, results) => {


  //       if (err) {


  //           console.error('Error updating ledger:', err);


  //           return res.status(500).send({ error: 'Error updating ledger in the database' });


  //       }



  //       if (results.affectedRows === 0) {


  //           return res.status(404).send({ message: 'No records found to update' });


  //       }



  //       res.send({ message: 'Ledger updated successfully' });


  //   });


  // };



  const saveCustomerLedger = (req, res) => {


    const { customer_name, modifyAmount, transactionType } = req.body; // Destructure the request body



    // Validate input


    if (!customer_name || modifyAmount === undefined || transactionType === undefined) {


        return res.status(400).send({ error: 'Customer name, modify amount, and transaction type are required' });


    }



    // Normalize customer_name to lowercase to avoid case sensitivity issues


    const normalizedCustomerName = customer_name.trim().toLowerCase();



    // Prepare the SQL query to update the ledger


    // Use LOWER() function to make the comparison case-insensitive


    const query = `


        UPDATE customer_ledger 


        SET balance = balance + ? 


        WHERE LOWER(customer_name) = ?


    `;



    // Determine the amount to apply based on transaction type


    const amountToModify = transactionType === 'credit' ? parseFloat(modifyAmount) : -parseFloat(modifyAmount);



    // Execute the query


    db.query(query, [amountToModify, normalizedCustomerName], (err, results) => {


        if (err) {


            console.error('Error updating ledger:', err);


            return res.status(500).send({ error: 'Error updating ledger in the database' });


        }



        if (results.affectedRows === 0) {


            return res.status(404).send({ message: 'No records found to update' });


        }



        res.send({ message: 'Ledger updated successfully' });


    });


  };





  const allentries = (req, res) => {


      const query = "SELECT * FROM allentries"; // SQL query to fetch all data from the table


      const sumQuery =


        "SELECT SUM(pending_amount) AS totalPendingAmount, COUNT(*) AS totalCount FROM allentries"; // SQL query to get sum and count


    


      db.query(query, (err, results) => {


        if (err) {


          console.error("Error fetching data:", err);


          res.status(500).send({ error: "Error fetching data from the database" });


          return;


        }


    


          db.query(sumQuery, (err, sumResults) => {


              if (err) {


              console.error("Error fetching sum and count:", err);


              res


                  .status(500)


                  .send({ error: "Error fetching sum and count from the database" });


              return;


              }


    


          const totalPendingAmount = sumResults[0].totalPendingAmount;


          const totalCount = sumResults[0].totalCount;


    


          // console.log('Fetched Data:', results);


          // console.log("Total Pending Amount:", totalPendingAmount);


          // console.log("Total Count:", totalCount);


    


          res.json({


            data: results,


            totalPendingAmount: totalPendingAmount,


            totalCount: totalCount,


          }); // Send data, sum, and count as JSON to the browser and client


        });


      });


  };




  // DELETE vehicle by ID


  const deleteVehicle = (req, res) => {


      const vehicleId = req.params.id;



      if (!vehicleId) {


          return res.status(400).send('Vehicle ID is required');


      }



      // SQL query to delete the vehicle from the database


      const query = "DELETE FROM allentries WHERE id = ?";


      


      db.query(query, [vehicleId], (err, result) => {


          if (err) {


              console.error(err);


              return res.status(500).send('Error deleting vehicle from database');


          }



          // Check if any row was affected (vehicle with the given ID exists)


          if (result.affectedRows > 0) {


              res.status(200).send(`Vehicle with ID: ${vehicleId} has been successfully deleted.`);


          } else {


              res.status(404).send('Vehicle not found.');


          }


      });


  };




  //getting car details for ViewCarDetails.tsx


  const searchbyID = (req, res) => {


      const { id } = req.query; // Extract the 'id' query parameter


    


      if (!id) {


        return res.status(400).send({ error: "ID parameter is required" });


      }


    


      const query = `SELECT * FROM allentries WHERE id = ?`;


    


      db.query(query, [id], (err, results) => {


        if (err) {


          console.error("Error fetching data:", err);


          res.status(500).send({ error: "Error fetching data from the database" });


          return;


        }


    


        // console.log('Fetched Data:', results);


        res.json(results); // Return the results as JSON


      });


  };



  // Fetch all data by customer ledger 


  const search = (req, res) => {


    const { customername } = req.query; // Extract the 'customername' query parameter



    if (!customername) {


        return res.status(400).send({ error: "Customer name parameter is required" });


    }



    // Correcting the query to search for customer_name instead of issued_to


    const query = `SELECT customer_name, amount, balance, transaction_date FROM customer_ledger WHERE LOWER(TRIM(customer_name)) = LOWER(TRIM(?))`;



    db.query(query, [customername], (err, results) => {


        if (err) {


            console.error("Error fetching data:", err);


            return res.status(500).send({ error: "Error fetching data from the database" });


        }



        // Check if results are empty


        if (results.length === 0) {


            return res.status(404).send({ message: "No records found for the given customer name." });


        }



        res.json(results); // Return the results as JSON


    });


  };




  // const export_month = (req, res) => {


  //     const { month } = req.query;  // Get the month from query parameter


    


  //     if (!month) {


  //         return res.status(400).json({ error: 'Month is required' });


  //     }


    


  //     // Get the current year for the query


  //     const year = moment().year();  // You can customize this if you need a different year


    


  //     // Construct the start and end date for the given month


  //     const startDate = `${year}-${month}-01 00:00:00`;  // First day of the selected month


  //     const endDate = moment(startDate).endOf('month').format('YYYY-MM-DD HH:mm:ss');  // Last day of the selected month


    


  //     // Query to fetch records from the database based on the 'cleared_at' timestamp


  //     const query = `


  //         SELECT id, vehicle_number, agreed_amount, issued_to, total_expenses, cleared_at


  //         FROM cleared_details


  //         WHERE cleared_at BETWEEN ? AND ?


  //     `;


    


  //     // Execute the query with the start and end date


  //     db.query(query, [startDate, endDate], (err, results) => {


  //         if (err) {


  //             console.error('Error fetching data:', err);


  //             return res.status(500).json({ error: 'Internal server error' });


  //         }


    


  //         if (results.length === 0) {


  //             return res.status(404).json({ message: 'No data found for the selected month' });


  //         }


    


  //         // Calculate total agreed amount, total expenses, and profit


  //         let totalAgreedAmount = 0;


  //         let totalExpenses = 0;


    


  //         results.forEach(record => {


  //             totalAgreedAmount += parseFloat(record.agreed_amount);


  //             totalExpenses += parseFloat(record.total_expenses);


  //         });


    


  //         // Calculate profit


  //         const profit = totalAgreedAmount - totalExpenses;


    


  //         // Add the totals to the response


  //         res.json({


  //             results,


  //             totalAgreedAmount,


  //             totalExpenses,


  //             profit


  //         });


  //     });


  // };




  //customer ledger



  // Modified export_month to fetch details for a selected vehicle_number




  //chatgpt api (test this then go for deepseek)


  const export_month = (req, res) => {


    const { month, vehicle_number } = req.query;  // Get the month and vehicle_number from query parameters



    if (!month) {


        return res.status(400).json({ error: 'Month is required' });


    }



    // Get the current year for the query


    const year = moment().year();



    // Construct the start and end date for the given month


    const startDate = `${year}-${month}-01 00:00:00`;  // First day of the selected month


    const endDate = moment(startDate).endOf('month').format('YYYY-MM-DD HH:mm:ss');  // Last day of the selected month



    // If vehicle_number is provided, fetch data for the specific car


    let query = `


        SELECT id, vehicle_number, agreed_amount, issued_to, total_expenses, cleared_at


        FROM cleared_details


        WHERE cleared_at BETWEEN ? AND ?`;



    let queryParams = [startDate, endDate];



    if (vehicle_number) {


        query += ' AND vehicle_number = ?';  // Filter by vehicle_number


        queryParams.push(vehicle_number);


    }



    // Execute the query


    db.query(query, queryParams, (err, results) => {


        if (err) {


            console.error('Error fetching data:', err);


            return res.status(500).json({ error: 'Internal server error' });


        }



        if (results.length === 0) {


            return res.status(404).json({ message: 'No data found for the selected month or vehicle' });


        }



        // Calculate totals (only for the filtered data)


        let totalAgreedAmount = 0;


        let totalExpenses = 0;



        results.forEach(record => {


            totalAgreedAmount += parseFloat(record.agreed_amount);


            totalExpenses += parseFloat(record.total_expenses);


        });



        const profit = totalAgreedAmount - totalExpenses;



        // Send the detailed response


        res.json({


            results,


            totalAgreedAmount,


            totalExpenses,


            profit,


        });


    });


  };




  const getledgerdata = (req, res) => {


    const query = 'SELECT customer_name, amount, balance, transaction_date FROM customer_ledger';


    


    db.query(query, (err, results) => {


        if (err) {


            console.error('Error fetching data:', err);


            return res.status(500).send({ error: 'Error fetching data from the database' });


        }


        


        res.json(results); // Return the results as JSON


    });


  };




  //getting customer details auto fill for gst invoice generation ( for existing customers )


  const customers = (req, res) => {


      const query = 'SELECT id, name, mobile, address, gstin FROM customer'; // Replace 'customer' with your actual table name if different


      


      db.query(query, (err, results) => {


        if (err) {


          console.error('Error fetching customers:', err);


          return res.status(500).send('Error fetching customers');


        }


    


        // Send the list of customers in the response


        res.json(results);


      });


  };




  //getting customer details auto fill for nongst invoice generation ( for nongst existing customers )


  const nongstcustomers = (req, res) => {


      const query = 'SELECT id, name, mobile, address FROM nongst_customer'; // Replace 'customer' with your actual table name if different


      


      db.query(query, (err, results) => {


        if (err) {


          console.error('Error fetching customers:', err);


          return res.status(500).send('Error fetching customers');


        }


    


        // Send the list of customers in the response


        res.json(results);


      });


  };




  const quotationCustomers = (req, res) => {


    const query = 'SELECT id, name, mobile, address, gstin FROM quotation_customer'; // Replace 'customer' with your actual table name if different


    


    db.query(query, (err, results) => {


      if (err) {


        console.error('Error fetching customers:', err);


        return res.status(500).send('Error fetching customers');


      }



      // Send the list of customers in the response


      res.json(results);


    });


  };




  const generatorquotationCustomers = (req, res) => {


    const query = 'SELECT id, name, mobile, address, gstin FROM generator_quotation_customer'; // Replace 'customer' with your actual table name if different


    


    db.query(query, (err, results) => {


      if (err) {


        console.error('Error fetching customers:', err);


        return res.status(500).send('Error fetching customers');


      }



      // Send the list of customers in the response


      res.json(results);


    });


  };




  // downloading invoice pdf using customer name 


  const downloadByName = (req, res) => {


      const customerName = req.params.customerName;


      const sql = 'SELECT invoice_pdf FROM invoice WHERE customer_name = ? ORDER BY created_at DESC LIMIT 1';


      


      db.query(sql, [customerName], (err, results) => {


          if (err) {


              console.error('Error fetching invoice PDF:', err);


              res.status(500).json({ message: 'Database error' });


              return;


          }


          if (results.length === 0) {


              res.status(404).json({ message: 'No invoices found for this customer.' });


              return;


          }



          const pdfBuffer = results[0].invoice_pdf;


          res.setHeader('Content-Type', 'application/pdf');


          res.setHeader('Content-Disposition', `attachment; filename=${customerName}_invoice.pdf`);


          res.send(pdfBuffer);


      });


  };



  const timemoment = require('moment-timezone');



  const downloadwithTimestamp = (req, res) => {


    // Decode and trim customer name to handle special characters and spaces


    let { customer_name, created_at } = req.params;


    customer_name = decodeURIComponent(customer_name).trim();



    // Validate the input


    if (!customer_name || !created_at) {


      return res.status(400).json({ error: 'Customer name and creation date are required.' });


    }



    // Use moment-timezone to parse the created_at date string


    const parsedDate = timemoment.tz(created_at, 'YYYY-MM-DD HH:mm:ss', 'Asia/Kolkata'); // Change to your timezone


    if (!parsedDate.isValid()) {


      return res.status(400).json({ error: 'Invalid date format.' });


    }



    const formattedDate = parsedDate.format('YYYY-MM-DD HH:mm:ss');



    // Debugging logs


    // console.log("Received Customer Name:", customer_name);


    // console.log("Formatted Date for Query:", formattedDate);



    // Use case-insensitive matching in the SQL query


    db.query(


      'SELECT invoice_pdf FROM invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?',


      [customer_name, formattedDate],


      (err, rows) => {


        if (err) {


          console.error('Error fetching invoice:', err);


          return res.status(500).json({ error: 'Internal server error' });


        }



        if (rows.length === 0) {


          console.log(`No invoice found for: ${customer_name}, created_at: ${formattedDate}`);


          return res.status(404).json({ error: 'Invoice not found' });


        }



        const invoicePdf = rows[0].invoice_pdf;



        // Send the PDF response


        res.setHeader('Content-Type', 'application/pdf');


        res.setHeader('Content-Disposition', 'attachment; filename="invoice.pdf"');


        res.send(invoicePdf);


      }


    );


  };




//   const downloadwithTimestamp = (req, res) => {


//     let { customer_name, created_at } = req.params;



//     // Decode and trim customer name


//     customer_name = decodeURIComponent(decodeURIComponent(customer_name)).trim();



//     // Validate inputs


//     if (!customer_name || !created_at) {


//         return res.status(400).json({ error: "Customer name and creation date are required." });


//     }



//     // Convert the date to the correct format


//     const parsedDate = timemoment.tz(created_at, "YYYY-MM-DD HH:mm:ss", "Asia/Kolkata");


//     if (!parsedDate.isValid()) {


//         return res.status(400).json({ error: "Invalid date format." });


//     }


//     const formattedDate = parsedDate.utc().format("YYYY-MM-DD HH:mm:ss");



//     // Debugging logs


//     console.log("Decoded Customer Name:", customer_name, "| Length:", customer_name.length);


//     console.log("Formatted Date for Query:", formattedDate);



//     // Query database with TRIM


//     db.query(


//         "SELECT invoice_pdf FROM invoice WHERE TRIM(customer_name) = TRIM(?) AND created_at = ?",


//         [customer_name, formattedDate],


//         (err, rows) => {


//             if (err) {


//                 console.error("Error fetching invoice:", err);


//                 return res.status(500).json({ error: "Internal server error" });


//             }



//             console.log("DB Query Result:", rows);



//             if (rows.length === 0) {


//                 console.log(`No invoice found for: ${customer_name}, created_at: ${formattedDate}`);


//                 return res.status(404).json({ error: "Invoice not found" });


//             }



//             const invoicePdf = rows[0].invoice_pdf;


//             if (!invoicePdf) {


//                 console.log("Invoice found, but PDF data is empty.");


//                 return res.status(500).json({ error: "Invoice found, but PDF is missing." });


//             }



//             console.log("Invoice PDF found, sending response...");


//             res.setHeader("Content-Type", "application/pdf");


//             res.setHeader("Content-Disposition", 'attachment; filename="invoice.pdf"');


//             res.send(Buffer.isBuffer(invoicePdf) ? invoicePdf : Buffer.from(invoicePdf, "base64"));


//         }


//     );


// };





  //downloading quotations with customername and timestamp 


  const downloadQuotationwithTimestamp = (req, res) => {

  // 1) Decode & trim to remove stray spaces

  let { customer_name, created_at } = req.params;

  customer_name = decodeURIComponent(customer_name).trim();

  created_at = decodeURIComponent(created_at);


  // 2) Basic validation

  if (!customer_name || !created_at) {

    return res

      .status(400)

      .json({ error: "Customer name and creation date are required." });

  }


  // 3) Parse the timestamp in your desired timezone

  const parsedDate = moment.tz(

    created_at,

    "YYYY-MM-DD HH:mm:ss",

    "Asia/Kolkata"

  );

  if (!parsedDate.isValid()) {

    return res.status(400).json({ error: "Invalid date format." });

  }

  const formattedDate = parsedDate.format("YYYY-MM-DD HH:mm:ss");


  // 4) Fetch the BLOB from the database

  db.query(

    `

      SELECT invoice_pdf

      FROM quotations_pdf

      WHERE LOWER(customer_name) = LOWER(?)

        AND created_at = ?

    `,

    [customer_name, formattedDate],

    (err, rows) => {

      if (err) {

        console.error("Error fetching invoice:", err);

        return res.status(500).json({ error: "Internal server error" });

      }


      if (rows.length === 0) {

        console.warn(

          `No invoice found for ${customer_name} at ${formattedDate}`

        );

        return res.status(404).json({ error: "Invoice not found" });

      }


      // 5) Send back the PDF as an attachment

      const invoicePdf = rows[0].invoice_pdf;

      res

        .set("Content-Type", "application/pdf")

        .set(

          "Content-Disposition",

          `attachment; filename="${customer_name}-${formattedDate}.pdf"`

        )

        .send(invoicePdf);

    }

  );

};




  const downloadgeneratorQuotationwithTimestamp = (req, res) => {


    // Decode and trim customer name to handle special characters and spaces


    let { customer_name, created_at } = req.params;


    customer_name = decodeURIComponent(customer_name).trim();



    // Validate the input


    if (!customer_name || !created_at) {


      return res.status(400).json({ error: 'Customer name and creation date are required.' });


    }



    // Use moment-timezone to parse the created_at date string


    const parsedDate = timemoment.tz(created_at, 'YYYY-MM-DD HH:mm:ss', 'Asia/Kolkata'); // Change to your timezone


    if (!parsedDate.isValid()) {


      return res.status(400).json({ error: 'Invalid date format.' });


    }



    const formattedDate = parsedDate.format('YYYY-MM-DD HH:mm:ss');



    // Debugging logs


    // console.log("Received Customer Name:", customer_name);


    // console.log("Formatted Date for Query:", formattedDate);



    // Use case-insensitive matching in the SQL query


    db.query(


      'SELECT invoice_pdf FROM generator_quotations_pdf WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?',


      [customer_name, formattedDate],


      (err, rows) => {


        if (err) {


          console.error('Error fetching invoice:', err);


          return res.status(500).json({ error: 'Internal server error' });


        }



        if (rows.length === 0) {


          console.log(`No invoice found for: ${customer_name}, created_at: ${formattedDate}`);


          return res.status(404).json({ error: 'Invoice not found' });


        }



        const invoicePdf = rows[0].invoice_pdf;



        // Send the PDF response


        res.setHeader('Content-Type', 'application/pdf');


        res.setHeader('Content-Disposition', 'attachment; filename="invoice.pdf"');


        res.send(invoicePdf);


      }


    );


  };





  //downloading exact invoice using created at timestamp and customer name ( for customer having multiple bills)



  const downloadnongstwithTimstamp = (req, res) => {


    let { customer_name, created_at } = req.params;



    // Decode and trim customer name to handle special characters and spaces


    customer_name = decodeURIComponent(customer_name).trim();



    // Validate input


    if (!customer_name || !created_at) {


      return res.status(400).json({ error: 'Customer name and creation date are required.' });


    }



    // Parse and format the timestamp correctly


    const parsedDate = timemoment.tz(created_at, 'YYYY-MM-DD HH:mm:ss', 'Asia/Kolkata'); // Update to correct timezone


    if (!parsedDate.isValid()) {


      return res.status(400).json({ error: 'Invalid date format.' });


    }



    const formattedDate = parsedDate.format('YYYY-MM-DD HH:mm:ss');



    // Debugging logs


    // console.log("Received Customer Name:", customer_name);


    // console.log("Formatted Date for Query:", formattedDate);



    // Query with case-insensitive matching


    db.query(


      'SELECT invoice_pdf FROM non_gst_invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?',


      [customer_name, formattedDate],


      (err, rows) => {


        if (err) {


          console.error('Error fetching invoice:', err);


          return res.status(500).json({ error: 'Internal server error' });


        }



        if (rows.length === 0) {


          console.log(`No invoice found for: ${customer_name}, created_at: ${formattedDate}`);


          return res.status(404).json({ error: 'Invoice not found' });


        }



        const invoicePdf = rows[0].invoice_pdf;



        // Send the PDF response


        res.setHeader('Content-Type', 'application/pdf');


        res.setHeader('Content-Disposition', 'attachment; filename="invoice.pdf"');


        res.send(invoicePdf);


      }


    );


  };




  const nongstInvoicedownloadByName = (req, res) => {


      const customerName = req.params.customerName;


      const sql = 'SELECT invoice_pdf FROM non_gst_invoice WHERE customer_name = ? ORDER BY created_at DESC LIMIT 1';


      


      db.query(sql, [customerName], (err, results) => {


          if (err) {


              console.error('Error fetching invoice PDF:', err);


              res.status(500).json({ message: 'Database error' });


              return;


          }


          if (results.length === 0) {


              res.status(404).json({ message: 'No invoices found for this customer.' });


              return;


          }



          const pdfBuffer = results[0].invoice_pdf;


          res.setHeader('Content-Type', 'application/pdf');


          res.setHeader('Content-Disposition', `attachment; filename=${customerName}_invoice.pdf`);


          res.send(pdfBuffer);


      });


  };




  // API: Get All Invoices


  const invoices = (req, res) => {


      const sql = 'SELECT customer_name, created_at FROM invoice ORDER BY created_at DESC';


      db.query(sql, (err, results) => {


          if (err) {


              console.error('Error fetching invoices:', err);


              res.status(500).json({ message: 'Database error' });


              return;


          }


          res.status(200).json(results);


      });


  };




  //get all nongst invoices


  const nongst_invoices = (req, res) => {


      const sql = 'SELECT customer_name, created_at FROM non_gst_invoice ORDER BY created_at DESC';


      db.query(sql, (err, results) => {


          if (err) {


              console.error('Error fetching invoices:', err);


              res.status(500).json({ message: 'Database error' });


              return;


          }


          res.status(200).json(results);


      });


  };




  //get all quotations


  const quotations = (req, res) => {


    const sql = 'SELECT customer_name, created_at FROM quotations_pdf ORDER BY created_at DESC';


    db.query(sql, (err, results) => {


        if (err) {


            console.error('Error fetching invoices:', err);


            res.status(500).json({ message: 'Database error' });


            return;


        }


        res.status(200).json(results);


    });


  };




  const generatorquotations = (req, res) => {


    const sql = 'SELECT customer_name, created_at FROM generator_quotations_pdf ORDER BY created_at DESC';


    db.query(sql, (err, results) => {


        if (err) {


            console.error('Error fetching invoices:', err);


            res.status(500).json({ message: 'Database error' });


            return;


        }


        res.status(200).json(results);


    });


  };




  // Search invoices by customer name


  const invoiceByCustomerName = (req, res) => {


      const customerName = req.params.name;


      const sql = 'SELECT customer_name, created_at FROM invoice WHERE customer_name LIKE ?';


      


      db.query(sql, [`%${customerName}%`], (err, results) => {


          if (err) {


              console.error('Error fetching invoices:', err);


              res.status(500).json({ message: 'Database error' });


              return;


          }


          if (results.length === 0) {


              res.status(404).json({ message: 'No invoices found for this customer.' });


              return;


          }


          res.status(200).json(results);


      });


  };




  const nongstinvoiceByCustomerName = (req, res) => {


      const customerName = req.params.name;


      const sql = 'SELECT customer_name, created_at FROM non_gst_invoice WHERE customer_name LIKE ?';


      


      db.query(sql, [`%${customerName}%`], (err, results) => {


          if (err) {


              console.error('Error fetching invoices:', err);


              res.status(500).json({ message: 'Database error' });


              return;


          }


          if (results.length === 0) {


              res.status(404).json({ message: 'No invoices found for this customer.' });


              return;


          }


          res.status(200).json(results);


      });


  };




  const quotationsByCustomerName = (req, res) => {


    const customerName = req.params.name;


    const sql = 'SELECT customer_name, created_at FROM quotations_pdf WHERE customer_name LIKE ?';


    


    db.query(sql, [`%${customerName}%`], (err, results) => {


        if (err) {


            console.error('Error fetching invoices:', err);


            res.status(500).json({ message: 'Database error' });


            return;


        }


        if (results.length === 0) {


            res.status(404).json({ message: 'No invoices found for this customer.' });


            return;


        }


        res.status(200).json(results);


    });


  };




  const generatorquotationsByCustomerName = (req, res) => {


    const customerName = req.params.name;


    const sql = 'SELECT customer_name, created_at FROM generator_quotations_pdf WHERE customer_name LIKE ?';


    


    db.query(sql, [`%${customerName}%`], (err, results) => {


        if (err) {


            console.error('Error fetching invoices:', err);


            res.status(500).json({ message: 'Database error' });


            return;


        }


        if (results.length === 0) {


            res.status(404).json({ message: 'No invoices found for this customer.' });


            return;


        }


        res.status(200).json(results);


    });


  };




  // Helper function to wrap the callback-based query in a Promise


  const queryAsync = (query, params) => {


    return new Promise((resolve, reject) => {


      db.query(query, params, (err, results) => {


        if (err) {


          reject(err);


        } else {


          resolve(results);


        }


      });


    });


  };



  const gstbillingledger = async (req, res) => {


    const { customer_name, start_date, end_date, payment_status } = req.query;



    let query = `SELECT 


      DATE_FORMAT(Date, '%Y-%m-%d %H:%i:%s') AS Date, 


      InvoiceNo, 


      CustomerName, 


      ContactNumber, 


      Company, 


      PaymentStatus, 


      PaymentMethod, 


      IFNULL(TotalAmount, 0) AS TotalAmount, 


      IFNULL(TotalPaid, 0) AS TotalPaid, 


      IFNULL(Due, 0) AS Due 


      FROM gstBillingLedger WHERE 1=1`;



    const params = [];



    if (customer_name) {


      query += ` AND CustomerName LIKE ?`;


      params.push(`%${customer_name}%`);


    }


    if (start_date) {


      query += ` AND Date >= ?`;


      params.push(start_date);


    }


    if (end_date) {


      query += ` AND Date <= ?`;


      params.push(end_date);


    }



    if(payment_status) {


      query += ` AND PaymentStatus = ?`;


      params.push(payment_status);


    }



    // console.log("Executing query:", query);


    // console.log("With parameters:", params);



    try {


      // Use the queryAsync function to run the query


      const results = await queryAsync(query, params);


      res.status(200).json(results);


    } catch (error) {


      console.error("Error fetching data:", error);


      res.status(500).json({ error: 'Database error' });


    }


  };



  const nongstbillingledger = async (req, res) => {


    const { customer_name, start_date, end_date, payment_status } = req.query;



    let query = `SELECT 


      DATE_FORMAT(Date, '%Y-%m-%d %H:%i:%s') AS Date, 


      InvoiceNo, 


      CustomerName, 


      ContactNumber, 


      Company, 


      PaymentStatus, 


      PaymentMethod, 


      IFNULL(TotalAmount, 0) AS TotalAmount, 


      IFNULL(TotalPaid, 0) AS TotalPaid, 


      IFNULL(Due, 0) AS Due 


      FROM nongstBillingLedger WHERE 1=1`;



    const params = [];



    if (customer_name) {


      query += ` AND CustomerName LIKE ?`;


      params.push(`%${customer_name}%`);


    }


    if (start_date) {


      query += ` AND Date >= ?`;


      params.push(start_date);


    }


    if (end_date) {


      query += ` AND Date <= ?`;


      params.push(end_date);


    }



    if(payment_status) {


      query += ` AND PaymentStatus = ?`;


      params.push(payment_status);


    }


    query += ` ORDER BY Date ASC`;  // or DESC if you need descending

    // console.log("Executing query:", query);


    // console.log("With parameters:", params);



    try {


      // Use the queryAsync function to run the query


      const results = await queryAsync(query, params);


      res.status(200).json(results);


    } catch (error) {


      console.error("Error fetching data:", error);


      res.status(500).json({ error: 'Database error' });


    }


  };



  const addPayment = async (req, res) => {


    const { customer, method, amount } = req.body;


    let remainingAmount = parseFloat(amount);



    if (!customer || !method || isNaN(remainingAmount) || remainingAmount <= 0) {


      if (!res.headersSent) {


        return res.status(400).json({ error: 'Invalid input data' });


      }


    }



    db.beginTransaction((err) => {


      if (err) {


        console.error('Transaction start failed:', err);


        if (!res.headersSent) {


          return res.status(500).json({ error: 'Transaction start failed' });


        }


      }



      // Fetch all due invoices (FIFO order)


      const fetchQuery = `


        SELECT * FROM gstBillingLedger 


        WHERE CustomerName = ? AND Due > 0 


        ORDER BY Date ASC


      `;



      db.query(fetchQuery, [customer], (err, invoices) => {


        if (err) {


          db.rollback(() => {


            console.error('Error fetching invoices:', err);


            if (!res.headersSent) {


              return res.status(500).json({ error: 'Error fetching invoices' });


            }


          });


          return;


        }



        if (invoices.length === 0) {


          db.rollback(() => {


            if (!res.headersSent) {


              return res.status(400).json({ error: 'No due invoices found for this customer' });


            }


          });


          return;


        }



        // Process payments


        let updateQueries = [];


        invoices.forEach((invoice) => {


          if (remainingAmount <= 0) return;



          let invoiceDue = parseFloat(invoice.Due);


          let totalPaid = parseFloat(invoice.TotalPaid);


          let newTotalPaid = totalPaid;


          let newStatus = 'Due';



          if (remainingAmount >= invoiceDue) {


            // Fully pay the invoice


            newTotalPaid += invoiceDue;


            remainingAmount -= invoiceDue;


            newStatus = 'Paid';


          } else {


            // Partially pay the invoice


            newTotalPaid += remainingAmount;


            remainingAmount = 0;


            newStatus = 'Partial';


          }



          // Log query parameters for debugging


          // console.log('Update Params:', newTotalPaid, newStatus, method, invoice.InvoiceNo);



          updateQueries.push([newTotalPaid, newStatus, method, invoice.InvoiceNo]);


        });



        if (updateQueries.length === 0) {


          db.rollback(() => {


            if (!res.headersSent) {


              return res.status(400).json({ error: 'No invoices to update' });


            }


          });


          return;


        }



        // Prepare update query (exclude 'Due' from the update)


        const updateQuery = `


          UPDATE gstBillingLedger 


          SET TotalPaid = ?, PaymentStatus = ?, PaymentMethod = ? 


          WHERE InvoiceNo = ?


        `;



        let completedQueries = 0;


        updateQueries.forEach((params) => {


          db.query(updateQuery, params, (err, result) => {


            if (err) {


              db.rollback(() => {


                console.error('Error updating invoices:', err);


                if (!res.headersSent) {


                  return res.status(500).json({ error: 'Error updating invoices' });


                }


              });


              return;


            }



            // Log the result of each update query


            // console.log('Update Query Result:', result);



            completedQueries++;


            if (completedQueries === updateQueries.length) {


              db.commit((err) => {


                if (err) {


                  db.rollback(() => {


                    console.error('Transaction commit failed:', err);


                    if (!res.headersSent) {


                      return res.status(500).json({ error: 'Transaction commit failed' });


                    }


                  });


                  return;


                }


                // console.log('Transaction committed successfully.');


                if (!res.headersSent) {


                  res.json({ message: 'Payment applied successfully', remainingBalance: remainingAmount });


                }


              });


            }


          });


        });


      });


    });


  };


  // Add Payment API


  const nonaddPayment = async (req, res) => {


    const { customer_id, method, amount } = req.body;


    let remainingAmount = parseFloat(amount);



    if (!customer_id || !method || isNaN(remainingAmount) || remainingAmount <= 0) {


      if (!res.headersSent) {


        return res.status(400).json({ error: 'Invalid input data' });


      }


    }


    db.beginTransaction((err) => {


      if (err) {


        console.error('Transaction start failed:', err);


        if (!res.headersSent) {


          return res.status(500).json({ error: 'Transaction start failed' });


        }


      }


      // Fetch all due invoices (FIFO order)


      const fetchQuery = `


        SELECT * FROM nongstBillingLedger 


        WHERE CustomerName = ? AND Due > 0 


        ORDER BY Date ASC


      `;


      db.query(fetchQuery, [customer_id], (err, invoices) => {


        if (err) {


          db.rollback(() => {


            console.error('Error fetching invoices:', err);


            if (!res.headersSent) {


              return res.status(500).json({ error: 'Error fetching invoices' });


            }


          });


          return;


        }



        if (invoices.length === 0) {


          db.rollback(() => {


            if (!res.headersSent) {


              return res.status(400).json({ error: 'No due invoices found for this customer' });


            }


          });


          return;


        }


        // Process payments


        let updateQueries = [];


        invoices.forEach((invoice) => {


          if (remainingAmount <= 0) return;



          let invoiceDue = parseFloat(invoice.Due);


          let totalPaid = parseFloat(invoice.TotalPaid);


          let newTotalPaid = totalPaid;


          let newStatus = 'Due';


          if (remainingAmount >= invoiceDue) {


            // Fully pay the invoice


            newTotalPaid += invoiceDue;


            remainingAmount -= invoiceDue;


            newStatus = 'Paid';


          } else {


            // Partially pay the invoice


            newTotalPaid += remainingAmount;


            remainingAmount = 0;


            newStatus = 'Partial';


          }


          // Log query parameters for debugging


          // console.log('Update Params:', newTotalPaid, newStatus, method, invoice.InvoiceNo);



          updateQueries.push([newTotalPaid, newStatus, method, invoice.InvoiceNo]);


        });



        if (updateQueries.length === 0) {


          db.rollback(() => {


            if (!res.headersSent) {


              return res.status(400).json({ error: 'No invoices to update' });


            }


          });


          return;


        }


        // Prepare update query (exclude 'Due' from the update)


        const updateQuery = `


          UPDATE nongstBillingLedger 


          SET TotalPaid = ?, PaymentStatus = ?, PaymentMethod = ? 


          WHERE InvoiceNo = ?


        `;



        let completedQueries = 0;


        updateQueries.forEach((params) => {


          db.query(updateQuery, params, (err, result) => {


            if (err) {


              db.rollback(() => {


                console.error('Error updating invoices:', err);


                if (!res.headersSent) {


                  return res.status(500).json({ error: 'Error updating invoices' });


                }


              });


              return;


            }


            // Log the result of each update query


            // console.log('Update Query Result:', result);


            completedQueries++;


            if (completedQueries === updateQueries.length) {


              db.commit((err) => {


                if (err) {


                  db.rollback(() => {


                    console.error('Transaction commit failed:', err);


                    if (!res.headersSent) {


                      return res.status(500).json({ error: 'Transaction commit failed' });


                    }


                  });


                  return;


                }


                // console.log('Transaction committed successfully.');


                if (!res.headersSent) {


                  res.json({ message: 'Payment applied successfully', remainingBalance: remainingAmount });


                }


              });


            }


          });


        });


      });


    });


  };


  const path = require("path");


  const fs = require('fs');


  const deleteInvoice = (req, res) => {


    // Get parameters from the URL


    let { customerName, encodedCreatedAt } = req.params;


    // Decode the created_at string (format "YYYY-MM-DD HH:mm:ss")


    const createdAt = decodeURIComponent(encodedCreatedAt);


    customerName = decodeURIComponent(customerName).trim();


    // SQL query to delete from the invoice table (exact match)


    const deleteInvoiceQuery = `


      DELETE FROM invoice


      WHERE customer_name = ? AND created_at BETWEEN DATE_SUB(?, INTERVAL 7 SECOND) AND DATE_ADD(?, INTERVAL 7 SECOND)`;



    // SQL query to delete from gstbillingledger table


    // This query will delete any row where Date is within 10 seconds of the provided timestamp.


    const deleteGstQuery = `


      DELETE FROM gstBillingLedger


      WHERE CustomerName = ?


        AND Date BETWEEN DATE_SUB(?, INTERVAL 7 SECOND) AND DATE_ADD(?, INTERVAL 7 SECOND)


    `;


    // Delete from the invoice table first


    db.query(deleteInvoiceQuery, [customerName, createdAt, createdAt], (err, resultInvoice) => {


      if (err) {


        console.error("Error deleting from invoice table:", err);


        res.status(500).send({ error: "Error deleting invoice data" });


        return;


      }


      // Then delete from the gstbillingledger table with tolerance for a 10-second difference


      db.query(deleteGstQuery, [customerName, createdAt, createdAt], (err, resultGst) => {


        if (err) {


          console.error("Error deleting from gstbillingledger:", err);


          res.status(500).send({ error: "Error deleting GST billing ledger data" });


          return;


        }


        // After deletion from both tables, update the JSON file


        const jsonFilePath = path.join(__dirname, '../All_invoice_no', 'GST-bill-invoiceNo.json');



        fs.readFile(jsonFilePath, 'utf8', (err, data) => {


          if (err) {


            console.error("Error reading JSON file:", err);


            res.status(500).send({ error: "Error reading invoice number file" });


            return;


          }



          let invoiceData;


          try {


            invoiceData = JSON.parse(data);


          } catch (parseErr) {


            console.error("Error parsing JSON file:", parseErr);


            res.status(500).send({ error: "Error parsing invoice number file" });


            return;


          }



          // Decrement the current_invoice_no if it exists and is greater than zero


          if (invoiceData.current_invoice_no && invoiceData.current_invoice_no > 0) {


            invoiceData.current_invoice_no -= 1;


          }



          // Write the updated data back to the file


          fs.writeFile(jsonFilePath, JSON.stringify(invoiceData, null, 2), 'utf8', (err) => {


            if (err) {


              console.error("Error writing JSON file:", err);


              res.status(500).send({ error: "Error updating invoice number file" });


              return;


            }


            res.json({ message: "Invoice deleted successfully" });


          });


        });


      });


    });


  };


  const deleteNonGstInvoice = (req, res) => {


    // Get parameters from the URL


    let { customerName, encodedCreatedAt } = req.params;


    // Decode the created_at string (format "YYYY-MM-DD HH:mm:ss")


    const createdAt = decodeURIComponent(encodedCreatedAt);


    // Correctly decode customerName using the correct variable name


    customerName = decodeURIComponent(customerName).trim();



    // SQL query to delete from the invoice table (exact match)


    const deleteInvoiceQuery = `


      DELETE FROM non_gst_invoice


      WHERE customer_name = ? AND created_at = ?`;



    // SQL query to delete from gstBillingLedger table


    // This query will delete any row where Date is within 10 seconds of the provided timestamp.


    const deleteGstQuery = `


      DELETE FROM nongstBillingLedger


      WHERE CustomerName = ?


        AND Date BETWEEN DATE_SUB(?, INTERVAL 10 SECOND) AND DATE_ADD(?, INTERVAL 10 SECOND)


    `;



    // Delete from the invoice table first


    db.query(deleteInvoiceQuery, [customerName, createdAt], (err, resultInvoice) => {


      if (err) {


        console.error("Error deleting from invoice table:", err);


        res.status(500).send({ error: "Error deleting invoice data" });


        return;


      }


      // Then delete from the gstBillingLedger table with tolerance for a 10-second difference


      db.query(deleteGstQuery, [customerName, createdAt, createdAt], (err, resultGst) => {


        if (err) {


          console.error("Error deleting from gstBillingLedger:", err);


          res.status(500).send({ error: "Error deleting GST billing ledger data" });


          return;


        }


        // After deletion from both tables, update the JSON file


        const jsonFilePath = path.join(__dirname, '../All_invoice_no', 'nonGst-bill-invoiceNo.json');



        fs.readFile(jsonFilePath, 'utf8', (err, data) => {


          if (err) {


            console.error("Error reading JSON file:", err);


            res.status(500).send({ error: "Error reading invoice number file" });


            return;


          }


          let invoiceData;


          try {


            invoiceData = JSON.parse(data);


          } catch (parseErr) {


            console.error("Error parsing JSON file:", parseErr);


            res.status(500).send({ error: "Error parsing invoice number file" });


            return;


          }


          // Decrement the current_invoice_no if it exists and is greater than zero


          if (invoiceData.current_invoice_no && invoiceData.current_invoice_no > 0) {


            invoiceData.current_invoice_no -= 1;


          }


          // Write the updated data back to the file


          fs.writeFile(jsonFilePath, JSON.stringify(invoiceData, null, 2), 'utf8', (err) => {


            if (err) {


              console.error("Error writing JSON file:", err);


              res.status(500).send({ error: "Error updating invoice number file" });


              return;


            }


            res.json({ message: "Invoice deleted successfully" });


          });


        });


      });


    });


  };


  //customerwise vehicle record new feature in version 2.0

  // New function to get unique customer names

const getUniqueCustomers = (req, res) => {

    const query = "SELECT DISTINCT issued_to FROM cleared_details";

    db.query(query, (err, results) => {

        if (err) {

            console.error("Error fetching unique customers:", err);

            return res.status(500).send({ error: "Error fetching unique customers" });

        }

        const customers = results.map(row => row.issued_to);

        res.json({ customers });

    });

};


// New function to get cleared details by customer with optional timeframe

const getClearedDetailsByCustomer = (req, res) => {

    const { customer_name, start_date, end_date } = req.query;

    

    if (!customer_name) {

        return res.status(400).send({ error: "Customer name is required" });

    }

    

    let query = "SELECT * FROM cleared_details WHERE issued_to = ?";

    let params = [customer_name];

    

    if (start_date && end_date) {

        query += " AND cleared_at >= ? AND cleared_at < DATE_ADD(?, INTERVAL 1 DAY)";

        params.push(start_date, end_date);

    } else if (start_date || end_date) {

        return res.status(400).send({ error: "Both start_date and end_date must be provided if filtering by date" });

    }

    

    db.query(query, params, (err, results) => {

        if (err) {

            console.error("Error fetching cleared details:", err);

            return res.status(500).send({ error: "Error fetching data from the database" });

        }

        

        res.json({ data: results });

    });

};


  module.exports = { 


    addVehicle, 


    allentries, 


    downloadByName, 


    invoices, 


    search, 


    invoiceByCustomerName, 


    updateCarDetails, 


    saveClearedDetails, 


    export_month, 


    customers, 


    searchbyID, 


    nongstcustomers, 


    nongstInvoicedownloadByName, 


    nongst_invoices, 


    nongstinvoiceByCustomerName, 


    deleteVehicle, 


    downloadwithTimestamp, 


    downloadnongstwithTimstamp, 


    processPendingAmount, 


    getledgerdata, 


    saveCustomerLedger, 


    downloadQuotationwithTimestamp, 


    downloadgeneratorQuotationwithTimestamp,


    quotations, 


    generatorquotations,


    quotationsByCustomerName, 


    generatorquotationsByCustomerName,


    quotationCustomers,


    generatorquotationCustomers, 


    gstbillingledger,


    nongstbillingledger,


    addPayment,


    nonaddPayment,


    deleteInvoice,


    deleteNonGstInvoice,


    getUniqueCustomers, // Added new function


    getClearedDetailsByCustomer // Added new function


  };
