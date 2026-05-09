const db = require("../config/db.cjs");

const moment = require("moment");

const addVehicle = (req, res) => {
  const {
    id,

    name_of_vehicle,

    issued_to,

    address,

    Agreed_amount,

    Received_amount,

    date,

    driver_expense,

    Fuel_expense,

    Maintenance,
  } = req.body;

  const query = `

        INSERT INTO allentries (

          id,

          name_of_vehicle,

          issued_to,

          address,

          agreed_amount,

          received_amount,

          date,

          driver_expense,

          fuel_expense,

          maintenance

        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

      `;

  const values = [
    id,

    name_of_vehicle,

    issued_to,

    address,

    Agreed_amount,

    Received_amount,

    date,

    driver_expense,

    Fuel_expense,

    Maintenance,
  ];

  db.query(query, values, (err, results) => {
    if (err) {
      console.error("Error inserting data:", err);

      return res

        .status(500)

        .send({ error: "Error inserting data into the database" });
    }

    res.status(200).send({ message: "Data inserted successfully" });
  });
};

const updateCarDetails = (req, res) => {
  const { id } = req.params;

  const updates = req.body;

  if (!id) {
    return res.status(400).json({ error: "Vehicle ID is required." });
  }

  // Trim all string fields
  Object.keys(updates).forEach((key) => {
    if (typeof updates[key] === "string") {
      updates[key] = updates[key].trim();
    }
  });

  const fetchQuery =
    "SELECT received_amount, agreed_amount FROM allentries WHERE id = ?";

  db.query(fetchQuery, [id], (fetchErr, fetchResults) => {
    if (fetchErr) {
      console.error("Fetch error:", fetchErr);
      return res.status(500).json({ error: "Fetch failed." });
    }

    if (fetchResults.length === 0) {
      return res.status(404).json({ error: "Vehicle not found." });
    }

    const currentReceivedAmount = fetchResults[0].received_amount;

    const fieldsToUpdate = [];
    const values = [];

    // received_amount (allow 0)
    if (updates.received_amount !== undefined) {
      const newAmount =
        currentReceivedAmount + Number(updates.received_amount || 0);

      fieldsToUpdate.push("received_amount = ?");
      values.push(newAmount);

      delete updates.received_amount;
    }

    // agreed_amount
    if (updates.agreed_amount !== undefined) {
      fieldsToUpdate.push("agreed_amount = ?");
      values.push(Number(updates.agreed_amount));

      delete updates.agreed_amount;
    }

    // issued_to
    if (updates.issued_to !== undefined) {
      fieldsToUpdate.push("issued_to = ?");
      values.push(updates.issued_to || "N/A");

      delete updates.issued_to;
    }

    // address
    if (updates.address !== undefined) {
      fieldsToUpdate.push("address = ?");
      values.push(updates.address || null);

      delete updates.address;
    }

    // other fields
    Object.keys(updates).forEach((key) => {
      fieldsToUpdate.push(`${key} = ?`);
      values.push(updates[key]);
    });

    if (fieldsToUpdate.length === 0) {
      return res
        .status(400)
        .json({ error: "No valid fields to update." });
    }

    const query = `
      UPDATE allentries
      SET ${fieldsToUpdate.join(", ")}
      WHERE id = ?
    `;

    values.push(id);

    db.query(query, values, (err, result) => {
      if (err) {
        console.error("Update error:", err);
        return res.status(500).json({ error: "Update failed." });
      }

      res.status(200).json({
        message: "Vehicle details updated successfully.",
      });
    });
  });
};


const saveClearedDetails = (req, res) => {
  let {
    vehicle_number,
    agreed_amount,
    issued_to,
    address,
    total_expenses,
    cleared_date,
  } = req.body;

  // Trim inputs
  vehicle_number = vehicle_number ? vehicle_number.trim() : null;
  issued_to = issued_to ? issued_to.trim() : "N/A";
  address = address ? address.trim() : null;

  agreed_amount = Number(agreed_amount) || 0;
  total_expenses = Number(total_expenses) || 0;

  if (agreed_amount === 0 && issued_to === "N/A") {
    return res.status(400).json({
      message: "No action needed as both agreed_amount and issued_to are zero.",
    });
  }

  const insertQuery = `
    INSERT INTO cleared_details
      (vehicle_number, agreed_amount, issued_to, address, total_expenses, cleared_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const insertValues = [
    vehicle_number,
    agreed_amount,
    issued_to,
    address,
    total_expenses,
    cleared_date,
  ];

  db.query(insertQuery, insertValues, (insertError) => {
    if (insertError) {
      console.error("Insert error:", insertError);
      return res.status(500).json({
        message: "Failed to save cleared details.",
      });
    }

    const updateQuery = `
      UPDATE allentries
      SET
        issued_to = 'N/A',
        address = NULL,
        agreed_amount = 0,
        received_amount = 0,
        driver_expense = 0,
        fuel_expense = 0,
        maintenance = 0
      WHERE id = ?
    `;

    db.query(updateQuery, [vehicle_number], (updateError) => {
      if (updateError) {
        console.error("Reset error:", updateError);
        return res.status(500).json({
          message: "Failed to update allentries table.",
        });
      }

      res.status(200).json({
        message: "Everything went successfully.",
      });
    });
  });
};


const processPendingAmount = (req, res) => {
  const {
    customer_name,
    address,
    pending_amount,
    notes,
  } = req.body;

  if (!customer_name || !address || pending_amount === undefined) {
    return res.status(400).json({
      message: "Customer name, address, and pending amount are required.",
    });
  }

  const name = customer_name.trim();
  const addr = address.trim();

  const amount = Number(pending_amount);

  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({
      error: "Invalid pending amount",
    });
  }

  // Debit = customer owes money
  const balance = -amount;

  const insertQuery = `
    INSERT INTO customer_ledger
      (customer_name, address, transaction_type, amount, transaction_date, notes, balance)
    VALUES (?, ?, 'debit', ?, NOW(), ?, ?)
  `;

  db.query(
    insertQuery,
    [
      name,
      addr,
      amount,
      notes?.trim() || "Pending amount added",
      balance,
    ],
    (err, result) => {
      if (err) {
        console.error("Insert error:", err);
        return res.status(500).json({
          error: "Failed to insert ledger record",
        });
      }

      return res.status(201).json({
        message: "Ledger entry created",
        id: result.insertId,
      });
    }
  );
};




// const saveCustomerLedger = (req, res) => {
//   let { customer_name, modifyAmount, transactionType, address } = req.body;

//   if (!customer_name || !modifyAmount || !transactionType || !address) {
//     return res.status(400).send({
//       error: "Customer name, address, amount and transaction type are required",
//     });
//   }

//   customer_name = customer_name.trim();
//   address = address.trim();

//   const amountToModify =
//     transactionType === "credit"
//       ? Number(modifyAmount)
//       : -Number(modifyAmount);

//   if (isNaN(amountToModify)) {
//     return res.status(400).send({ error: "Invalid amount" });
//   }

//   const query = `
//     UPDATE customer_ledger
//     SET balance = balance + ?
//     WHERE TRIM(customer_name) = ?
//       AND TRIM(address) = ?
//   `;

//   db.query(query, [amountToModify, customer_name, address], (err, results) => {
//     if (err) {
//       console.error(err);
//       return res.status(500).send({ error: "DB error" });
//     }

//     if (results.affectedRows === 0) {
//       return res.status(404).send({
//         error: "No matching customer found",
//       });
//     }

//     res.send({ message: "Ledger updated successfully" });
//   });
// };

const saveCustomerLedger = (req, res) => {
  const { id, modifyAmount, transactionType } = req.body;

  if (!id) {
    return res.status(400).json({ error: "Ledger ID required" });
  }

  if (!modifyAmount || isNaN(modifyAmount) || modifyAmount <= 0) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  if (!["credit", "debit"].includes(transactionType)) {
    return res.status(400).json({ error: "Invalid type" });
  }

  const amount = Number(modifyAmount);

  const finalAmount =
    transactionType === "credit" ? amount : -amount;

  const query = `
    UPDATE customer_ledger
    SET balance = balance + ?
    WHERE id = ?
  `;

  db.query(query, [finalAmount, id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "DB error" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Ledger not found" });
    }

    res.json({ message: "Balance updated successfully" });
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
    return res.status(400).send("Vehicle ID is required");
  }

  // SQL query to delete the vehicle from the database

  const query = "DELETE FROM allentries WHERE id = ?";

  db.query(query, [vehicleId], (err, result) => {
    if (err) {
      console.error(err);

      return res.status(500).send("Error deleting vehicle from database");
    }

    // Check if any row was affected (vehicle with the given ID exists)

    if (result.affectedRows > 0) {
      res
        .status(200)
        .send(`Vehicle with ID: ${vehicleId} has been successfully deleted.`);
    } else {
      res.status(404).send("Vehicle not found.");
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
    return res
      .status(400)
      .send({ error: "Customer name parameter is required" });
  }

  // Correcting the query to search for customer_name instead of issued_to

  const query = `SELECT customer_name, amount, balance, transaction_date FROM customer_ledger WHERE LOWER(TRIM(customer_name)) = LOWER(TRIM(?))`;

  db.query(query, [customername], (err, results) => {
    if (err) {
      console.error("Error fetching data:", err);

      return res
        .status(500)
        .send({ error: "Error fetching data from the database" });
    }

    // Check if results are empty

    if (results.length === 0) {
      return res
        .status(404)
        .send({ message: "No records found for the given customer name." });
    }

    res.json(results); // Return the results as JSON
  });
};


// Export month-wise data with optional vehicle number filter

// const export_month = (req, res) => {
//   const { month, vehicle_number } = req.query; // Get the month and vehicle_number from query parameters

//   if (!month) {
//     return res.status(400).json({ error: "Month is required" });
//   }

//   // Get the current year for the query
//   const year = moment().year();

//   // Construct the start and end date for the given month
//   const startDate = `${year}-${month}-01 00:00:00`; // First day of the selected month

//   const endDate = moment(startDate)
//     .endOf("month")
//     .format("YYYY-MM-DD HH:mm:ss"); // Last day of the selected month

//   // If vehicle_number is provided, fetch data for the specific car

//   let query = `

//           SELECT id, vehicle_number, agreed_amount, issued_to, total_expenses, cleared_at

//           FROM cleared_details

//           WHERE cleared_at BETWEEN ? AND ?`;

//   let queryParams = [startDate, endDate];

//   if (vehicle_number) {
//     query += " AND vehicle_number = ?"; // Filter by vehicle_number

//     queryParams.push(vehicle_number);
//   }

//   // Execute the query

//   db.query(query, queryParams, (err, results) => {
//     if (err) {
//       console.error("Error fetching data:", err);

//       return res.status(500).json({ error: "Internal server error" });
//     }

//     if (results.length === 0) {
//       return res
//         .status(404)
//         .json({ message: "No data found for the selected month or vehicle" });
//     }

//     // Calculate totals (only for the filtered data)

//     let totalAgreedAmount = 0;

//     let totalExpenses = 0;

//     results.forEach((record) => {
//       totalAgreedAmount += parseFloat(record.agreed_amount);

//       totalExpenses += parseFloat(record.total_expenses);
//     });

//     const profit = totalAgreedAmount - totalExpenses;

//     // Send the detailed response

//     res.json({
//       results,
//       totalAgreedAmount,
//       totalExpenses,
//       profit,
//     });
//   });
// };

const export_month = (req, res) => {
  const { month, year, vehicle_number } = req.query;

  if (!month || !year) {
    return res.status(400).json({ error: "Month and Year are required" });
  }

  const yearNum = parseInt(year);
  if (isNaN(yearNum) || yearNum < 2025) {
    return res.status(400).json({ error: "Year must be 2025 or later" });
  }

  // Validate month
  if (!/^\d{2}$/.test(month) || month < "01" || month > "12") {
    return res.status(400).json({ error: "Invalid month" });
  }

  // Use the provided year instead of current year
  const startDate = `${year}-${month}-01 00:00:00`;

  const endDate = moment(startDate)
    .endOf("month")
    .format("YYYY-MM-DD HH:mm:ss");

  let query = `
    SELECT id, vehicle_number, agreed_amount, issued_to, total_expenses, cleared_at
    FROM cleared_details
    WHERE cleared_at BETWEEN ? AND ?
  `;

  let queryParams = [startDate, endDate];

  if (vehicle_number) {
    query += " AND vehicle_number = ?";
    queryParams.push(vehicle_number);
  }

  db.query(query, queryParams, (err, results) => {
    if (err) {
      console.error("Error fetching data:", err);
      return res.status(500).json({ error: "Internal server error" });
    }

    if (results.length === 0) {
      return res
        .status(404)
        .json({ message: "No data found for the selected month/year or vehicle" });
    }

    let totalAgreedAmount = 0;
    let totalExpenses = 0;

    results.forEach((record) => {
      totalAgreedAmount += parseFloat(record.agreed_amount || 0);
      totalExpenses += parseFloat(record.total_expenses || 0);
    });

    const profit = totalAgreedAmount - totalExpenses;

    res.json({
      results,
      totalAgreedAmount,
      totalExpenses,
      profit,
    });
  });
};

// const getledgerdata = (req, res) => {
//   const query = `

//         SELECT customer_name,

//             address,

//             amount,

//             balance,

//             transaction_date

//         FROM customer_ledger

//       `;

//   db.query(query, (err, results) => {
//     if (err) {
//       console.error("Error fetching data:", err);

//       return res
//         .status(500)
//         .send({ error: "Error fetching data from the database" });
//     }

//     res.json(results); // Return the results as JSON
//   });
// };

const getledgerdata = (req, res) => {
  const query = `
    SELECT 
      id,
      customer_name,
      address,
      amount,
      balance,
      transaction_date
    FROM customer_ledger
    WHERE balance != 0
    ORDER BY customer_name ASC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching data:", err);
      return res.status(500).json({
        error: "Error fetching data from the database",
      });
    }

    res.json(results);
  });
};


//getting customer details auto fill for gst invoice generation ( for existing customers )

const customers = (req, res) => {
  const query = "SELECT id, name, mobile, address, gstin FROM customer"; // Replace 'customer' with your actual table name if different

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching customers:", err);

      return res.status(500).send("Error fetching customers");
    }

    // Send the list of customers in the response

    res.json(results);
  });
};

//getting customer details auto fill for nongst invoice generation ( for nongst existing customers )

const nongstcustomers = (req, res) => {
  const query = "SELECT id, name, mobile, address FROM nongst_customer"; // Replace 'customer' with your actual table name if different

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching customers:", err);

      return res.status(500).send("Error fetching customers");
    }

    // Send the list of customers in the response

    res.json(results);
  });
};

const quotationCustomers = (req, res) => {
  const query =
    "SELECT id, name, mobile, address, gstin FROM quotation_customer"; // Replace 'customer' with your actual table name if different

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching customers:", err);

      return res.status(500).send("Error fetching customers");
    }

    // Send the list of customers in the response

    res.json(results);
  });
};

const generatorquotationCustomers = (req, res) => {
  const query =
    "SELECT id, name, mobile, address, gstin FROM generator_quotation_customer"; // Replace 'customer' with your actual table name if different

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching customers:", err);

      return res.status(500).send("Error fetching customers");
    }

    // Send the list of customers in the response

    res.json(results);
  });
};

// downloading invoice pdf using customer name

const downloadByName = (req, res) => {
  const customerName = req.params.customerName;

  const sql =
    "SELECT invoice_pdf FROM invoice WHERE customer_name = ? ORDER BY created_at DESC LIMIT 1";

  db.query(sql, [customerName], (err, results) => {
    if (err) {
      console.error("Error fetching invoice PDF:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    if (results.length === 0) {
      res.status(404).json({ message: "No invoices found for this customer." });

      return;
    }

    const pdfBuffer = results[0].invoice_pdf;

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=${customerName}_invoice.pdf`
    );

    res.send(pdfBuffer);
  });
};

const timemoment = require("moment-timezone");

const downloadwithTimestamp = (req, res) => {
  // Decode and trim customer name to handle special characters and spaces

  let { customer_name, created_at } = req.params;

  customer_name = decodeURIComponent(customer_name).trim();

  // Validate the input

  if (!customer_name || !created_at) {
    return res
      .status(400)
      .json({ error: "Customer name and creation date are required." });
  }

  // Use moment-timezone to parse the created_at date string

  const parsedDate = timemoment.tz(
    created_at,
    "YYYY-MM-DD HH:mm:ss",
    "Asia/Kolkata"
  ); // Change to your timezone

  if (!parsedDate.isValid()) {
    return res.status(400).json({ error: "Invalid date format." });
  }

  const formattedDate = parsedDate.format("YYYY-MM-DD HH:mm:ss");

  // Debugging logs

  // console.log("Received Customer Name:", customer_name);

  // console.log("Formatted Date for Query:", formattedDate);

  // Use case-insensitive matching in the SQL query

  db.query(
    "SELECT invoice_pdf FROM invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",

    [customer_name, formattedDate],

    (err, rows) => {
      if (err) {
        console.error("Error fetching invoice:", err);

        return res.status(500).json({ error: "Internal server error" });
      }

      if (rows.length === 0) {
        console.log(
          `No invoice found for: ${customer_name}, created_at: ${formattedDate}`
        );

        return res.status(404).json({ error: "Invoice not found" });
      }

      const invoicePdf = rows[0].invoice_pdf;

      // Send the PDF response

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        'attachment; filename="invoice.pdf"'
      );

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
    return res
      .status(400)
      .json({ error: "Customer name and creation date are required." });
  }

  // Use moment-timezone to parse the created_at date string

  const parsedDate = timemoment.tz(
    created_at,
    "YYYY-MM-DD HH:mm:ss",
    "Asia/Kolkata"
  ); // Change to your timezone

  if (!parsedDate.isValid()) {
    return res.status(400).json({ error: "Invalid date format." });
  }

  const formattedDate = parsedDate.format("YYYY-MM-DD HH:mm:ss");

  // Debugging logs

  // console.log("Received Customer Name:", customer_name);

  // console.log("Formatted Date for Query:", formattedDate);

  // Use case-insensitive matching in the SQL query

  db.query(
    "SELECT invoice_pdf FROM generator_quotations_pdf WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",

    [customer_name, formattedDate],

    (err, rows) => {
      if (err) {
        console.error("Error fetching invoice:", err);

        return res.status(500).json({ error: "Internal server error" });
      }

      if (rows.length === 0) {
        console.log(
          `No invoice found for: ${customer_name}, created_at: ${formattedDate}`
        );

        return res.status(404).json({ error: "Invoice not found" });
      }

      const invoicePdf = rows[0].invoice_pdf;

      // Send the PDF response

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        'attachment; filename="invoice.pdf"'
      );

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
    return res
      .status(400)
      .json({ error: "Customer name and creation date are required." });
  }

  // Parse and format the timestamp correctly

  const parsedDate = timemoment.tz(
    created_at,
    "YYYY-MM-DD HH:mm:ss",
    "Asia/Kolkata"
  ); // Update to correct timezone

  if (!parsedDate.isValid()) {
    return res.status(400).json({ error: "Invalid date format." });
  }

  const formattedDate = parsedDate.format("YYYY-MM-DD HH:mm:ss");

  // Debugging logs

  // console.log("Received Customer Name:", customer_name);

  // console.log("Formatted Date for Query:", formattedDate);

  // Query with case-insensitive matching

  db.query(
    "SELECT invoice_pdf FROM non_gst_invoice WHERE LOWER(customer_name) = LOWER(?) AND created_at = ?",

    [customer_name, formattedDate],

    (err, rows) => {
      if (err) {
        console.error("Error fetching invoice:", err);

        return res.status(500).json({ error: "Internal server error" });
      }

      if (rows.length === 0) {
        console.log(
          `No invoice found for: ${customer_name}, created_at: ${formattedDate}`
        );

        return res.status(404).json({ error: "Invoice not found" });
      }

      const invoicePdf = rows[0].invoice_pdf;

      // Send the PDF response

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        'attachment; filename="invoice.pdf"'
      );

      res.send(invoicePdf);
    }
  );
};

const nongstInvoicedownloadByName = (req, res) => {
  const customerName = req.params.customerName;

  const sql =
    "SELECT invoice_pdf FROM non_gst_invoice WHERE customer_name = ? ORDER BY created_at DESC LIMIT 1";

  db.query(sql, [customerName], (err, results) => {
    if (err) {
      console.error("Error fetching invoice PDF:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    if (results.length === 0) {
      res.status(404).json({ message: "No invoices found for this customer." });

      return;
    }

    const pdfBuffer = results[0].invoice_pdf;

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=${customerName}_invoice.pdf`
    );

    res.send(pdfBuffer);
  });
};

// API: Get All Invoices

const invoices = (req, res) => {
  const sql =
    "SELECT customer_name, created_at, (payload_json IS NOT NULL AND CHAR_LENGTH(TRIM(payload_json)) > 0) AS editable FROM invoice ORDER BY created_at DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    res.status(200).json(results);
  });
};

//get all nongst invoices

const nongst_invoices = (req, res) => {
  const sql =
    "SELECT customer_name, created_at, (payload_json IS NOT NULL AND CHAR_LENGTH(TRIM(payload_json)) > 0) AS editable FROM non_gst_invoice ORDER BY created_at DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    res.status(200).json(results);
  });
};

//get all quotations

const quotations = (req, res) => {
  const sql =
    "SELECT customer_name, created_at FROM quotations_pdf ORDER BY created_at DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    res.status(200).json(results);
  });
};

const generatorquotations = (req, res) => {
  const sql =
    "SELECT customer_name, created_at FROM generator_quotations_pdf ORDER BY created_at DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    res.status(200).json(results);
  });
};

// Search invoices by customer name

const invoiceByCustomerName = (req, res) => {
  const customerName = req.params.name;

  const sql =
    "SELECT customer_name, created_at, (payload_json IS NOT NULL AND CHAR_LENGTH(TRIM(payload_json)) > 0) AS editable FROM invoice WHERE customer_name LIKE ?";

  db.query(sql, [`%${customerName}%`], (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    if (results.length === 0) {
      res.status(200).json([]);

      return;
    }

    res.status(200).json(results);
  });
};

const nongstinvoiceByCustomerName = (req, res) => {
  const customerName = req.params.name;

  const sql =
    "SELECT customer_name, created_at, (payload_json IS NOT NULL AND CHAR_LENGTH(TRIM(payload_json)) > 0) AS editable FROM non_gst_invoice WHERE customer_name LIKE ?";

  db.query(sql, [`%${customerName}%`], (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    if (results.length === 0) {
      res.status(200).json([]);

      return;
    }

    res.status(200).json(results);
  });
};

const quotationsByCustomerName = (req, res) => {
  const customerName = req.params.name;

  const sql =
    "SELECT customer_name, created_at FROM quotations_pdf WHERE customer_name LIKE ?";

  db.query(sql, [`%${customerName}%`], (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    if (results.length === 0) {
      res.status(404).json({ message: "No invoices found for this customer." });

      return;
    }

    res.status(200).json(results);
  });
};

const generatorquotationsByCustomerName = (req, res) => {
  const customerName = req.params.name;

  const sql =
    "SELECT customer_name, created_at FROM generator_quotations_pdf WHERE customer_name LIKE ?";

  db.query(sql, [`%${customerName}%`], (err, results) => {
    if (err) {
      console.error("Error fetching invoices:", err);

      res.status(500).json({ message: "Database error" });

      return;
    }

    if (results.length === 0) {
      res.status(404).json({ message: "No invoices found for this customer." });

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


        DATE_FORMAT(PaymentReceivedDate, '%Y-%m-%d') AS PaymentReceivedDate, 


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

  if (payment_status) {
    query += ` AND PaymentStatus = ?`;

    params.push(payment_status);
  }

  query += ` ORDER BY Date ASC`;

  // console.log("Executing query:", query);

  // console.log("With parameters:", params);

  try {
    // Use the queryAsync function to run the query

    const results = await queryAsync(query, params);

    res.status(200).json(results);
  } catch (error) {
    console.error("Error fetching data:", error);

    res.status(500).json({ error: "Database error" });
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


        DATE_FORMAT(PaymentReceivedDate, '%Y-%m-%d') AS PaymentReceivedDate, 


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

  if (payment_status) {
    query += ` AND PaymentStatus = ?`;

    params.push(payment_status);
  }

  query += ` ORDER BY Date ASC`; // or DESC if you need descending

  // console.log("Executing query:", query);

  // console.log("With parameters:", params);

  try {
    // Use the queryAsync function to run the query

    const results = await queryAsync(query, params);

    res.status(200).json(results);
  } catch (error) {
    console.error("Error fetching data:", error);

    res.status(500).json({ error: "Database error" });
  }
};

const addPayment = async (req, res) => {
  const { customer, method, amount, paymentReceivedDate } = req.body;

  let remainingAmount = parseFloat(amount);

  let paymentDateParam = null;
  if (
    paymentReceivedDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(paymentReceivedDate).slice(0, 10))
  ) {
    paymentDateParam = String(paymentReceivedDate).slice(0, 10);
  }

  if (!customer || !method || isNaN(remainingAmount) || remainingAmount <= 0) {
    if (!res.headersSent) {
      return res.status(400).json({ error: "Invalid input data" });
    }
  }

  db.beginTransaction((err) => {
    if (err) {
      console.error("Transaction start failed:", err);

      if (!res.headersSent) {
        return res.status(500).json({ error: "Transaction start failed" });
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
          console.error("Error fetching invoices:", err);

          if (!res.headersSent) {
            return res.status(500).json({ error: "Error fetching invoices" });
          }
        });

        return;
      }

      if (invoices.length === 0) {
        db.rollback(() => {
          if (!res.headersSent) {
            return res
              .status(400)
              .json({ error: "No due invoices found for this customer" });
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

        let newStatus = "Due";

        if (remainingAmount >= invoiceDue) {
          // Fully pay the invoice

          newTotalPaid += invoiceDue;

          remainingAmount -= invoiceDue;

          newStatus = "Paid";
        } else {
          // Partially pay the invoice

          newTotalPaid += remainingAmount;

          remainingAmount = 0;

          newStatus = "Partial";
        }

        // Log query parameters for debugging

        // console.log('Update Params:', newTotalPaid, newStatus, method, invoice.InvoiceNo);

        updateQueries.push([
          newTotalPaid,
          newStatus,
          method,
          paymentDateParam,
          invoice.InvoiceNo,
        ]);
      });

      if (updateQueries.length === 0) {
        db.rollback(() => {
          if (!res.headersSent) {
            return res.status(400).json({ error: "No invoices to update" });
          }
        });

        return;
      }

      // Prepare update query (exclude 'Due' from the update)

      const updateQuery = `


            UPDATE gstBillingLedger 


            SET TotalPaid = ?, PaymentStatus = ?, PaymentMethod = ?, PaymentReceivedDate = COALESCE(?, PaymentReceivedDate) 


            WHERE InvoiceNo = ?


          `;

      let completedQueries = 0;

      updateQueries.forEach((params) => {
        db.query(updateQuery, params, (err, result) => {
          if (err) {
            db.rollback(() => {
              console.error("Error updating invoices:", err);

              if (!res.headersSent) {
                return res
                  .status(500)
                  .json({ error: "Error updating invoices" });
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
                  console.error("Transaction commit failed:", err);

                  if (!res.headersSent) {
                    return res
                      .status(500)
                      .json({ error: "Transaction commit failed" });
                  }
                });

                return;
              }

              // console.log('Transaction committed successfully.');

              if (!res.headersSent) {
                res.json({
                  message: "Payment applied successfully",
                  remainingBalance: remainingAmount,
                });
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
  const { customer_id, method, amount, paymentReceivedDate } = req.body;

  let remainingAmount = parseFloat(amount);

  let paymentDateParam = null;
  if (
    paymentReceivedDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(paymentReceivedDate).slice(0, 10))
  ) {
    paymentDateParam = String(paymentReceivedDate).slice(0, 10);
  }

  if (
    !customer_id ||
    !method ||
    isNaN(remainingAmount) ||
    remainingAmount <= 0
  ) {
    if (!res.headersSent) {
      return res.status(400).json({ error: "Invalid input data" });
    }
  }

  db.beginTransaction((err) => {
    if (err) {
      console.error("Transaction start failed:", err);

      if (!res.headersSent) {
        return res.status(500).json({ error: "Transaction start failed" });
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
          console.error("Error fetching invoices:", err);

          if (!res.headersSent) {
            return res.status(500).json({ error: "Error fetching invoices" });
          }
        });

        return;
      }

      if (invoices.length === 0) {
        db.rollback(() => {
          if (!res.headersSent) {
            return res
              .status(400)
              .json({ error: "No due invoices found for this customer" });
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

        let newStatus = "Due";

        if (remainingAmount >= invoiceDue) {
          // Fully pay the invoice

          newTotalPaid += invoiceDue;

          remainingAmount -= invoiceDue;

          newStatus = "Paid";
        } else {
          // Partially pay the invoice

          newTotalPaid += remainingAmount;

          remainingAmount = 0;

          newStatus = "Partial";
        }

        // Log query parameters for debugging

        // console.log('Update Params:', newTotalPaid, newStatus, method, invoice.InvoiceNo);

        updateQueries.push([
          newTotalPaid,
          newStatus,
          method,
          paymentDateParam,
          invoice.InvoiceNo,
        ]);
      });

      if (updateQueries.length === 0) {
        db.rollback(() => {
          if (!res.headersSent) {
            return res.status(400).json({ error: "No invoices to update" });
          }
        });

        return;
      }

      // Prepare update query (exclude 'Due' from the update)

      const updateQuery = `


            UPDATE nongstBillingLedger 


            SET TotalPaid = ?, PaymentStatus = ?, PaymentMethod = ?, PaymentReceivedDate = COALESCE(?, PaymentReceivedDate) 


            WHERE InvoiceNo = ?


          `;

      let completedQueries = 0;

      updateQueries.forEach((params) => {
        db.query(updateQuery, params, (err, result) => {
          if (err) {
            db.rollback(() => {
              console.error("Error updating invoices:", err);

              if (!res.headersSent) {
                return res
                  .status(500)
                  .json({ error: "Error updating invoices" });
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
                  console.error("Transaction commit failed:", err);

                  if (!res.headersSent) {
                    return res
                      .status(500)
                      .json({ error: "Transaction commit failed" });
                  }
                });

                return;
              }

              // console.log('Transaction committed successfully.');

              if (!res.headersSent) {
                res.json({
                  message: "Payment applied successfully",
                  remainingBalance: remainingAmount,
                });
              }
            });
          }
        });
      });
    });
  });
};

const path = require("path");

const fs = require("fs");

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


          AND Date BETWEEN DATE_SUB(?, INTERVAL 5 SECOND) AND DATE_ADD(?, INTERVAL 5 SECOND)


      `;

  // Delete from the invoice table first

  db.query(
    deleteInvoiceQuery,
    [customerName, createdAt, createdAt],
    (err, resultInvoice) => {
      if (err) {
        console.error("Error deleting from invoice table:", err);

        res.status(500).send({ error: "Error deleting invoice data" });

        return;
      }

      // Then delete from the gstbillingledger table with tolerance for a 10-second difference

      db.query(
        deleteGstQuery,
        [customerName, createdAt, createdAt],
        (err, resultGst) => {
          if (err) {
            console.error("Error deleting from gstbillingledger:", err);

            res
              .status(500)
              .send({ error: "Error deleting GST billing ledger data" });

            return;
          }

          // After deletion from both tables, update the JSON file

          const jsonFilePath = path.join(
            __dirname,
            "../All_invoice_no",
            "GST-bill-invoiceNo.json"
          );

          fs.readFile(jsonFilePath, "utf8", (err, data) => {
            if (err) {
              console.error("Error reading JSON file:", err);

              res
                .status(500)
                .send({ error: "Error reading invoice number file" });

              return;
            }

            let invoiceData;

            try {
              invoiceData = JSON.parse(data);
            } catch (parseErr) {
              console.error("Error parsing JSON file:", parseErr);

              res
                .status(500)
                .send({ error: "Error parsing invoice number file" });

              return;
            }

            // Decrement the current_invoice_no if it exists and is greater than zero

            if (
              invoiceData.current_invoice_no &&
              invoiceData.current_invoice_no > 0
            ) {
              invoiceData.current_invoice_no -= 1;
            }

            // Write the updated data back to the file

            fs.writeFile(
              jsonFilePath,
              JSON.stringify(invoiceData, null, 2),
              "utf8",
              (err) => {
                if (err) {
                  console.error("Error writing JSON file:", err);

                  res
                    .status(500)
                    .send({ error: "Error updating invoice number file" });

                  return;
                }

                res.json({ message: "Invoice deleted successfully" });
              }
            );
          });
        }
      );
    }
  );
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


          AND Date BETWEEN DATE_SUB(?, INTERVAL 5 SECOND) AND DATE_ADD(?, INTERVAL 5 SECOND)


      `;

  // Delete from the invoice table first

  db.query(
    deleteInvoiceQuery,
    [customerName, createdAt],
    (err, resultInvoice) => {
      if (err) {
        console.error("Error deleting from invoice table:", err);

        res.status(500).send({ error: "Error deleting invoice data" });

        return;
      }

      // Then delete from the gstBillingLedger table with tolerance for a 10-second difference

      db.query(
        deleteGstQuery,
        [customerName, createdAt, createdAt],
        (err, resultGst) => {
          if (err) {
            console.error("Error deleting from gstBillingLedger:", err);

            res
              .status(500)
              .send({ error: "Error deleting GST billing ledger data" });

            return;
          }

          // After deletion from both tables, update the JSON file

          const jsonFilePath = path.join(
            __dirname,
            "../All_invoice_no",
            "nonGst-bill-invoiceNo.json"
          );

          fs.readFile(jsonFilePath, "utf8", (err, data) => {
            if (err) {
              console.error("Error reading JSON file:", err);

              res
                .status(500)
                .send({ error: "Error reading invoice number file" });

              return;
            }

            let invoiceData;

            try {
              invoiceData = JSON.parse(data);
            } catch (parseErr) {
              console.error("Error parsing JSON file:", parseErr);

              res
                .status(500)
                .send({ error: "Error parsing invoice number file" });

              return;
            }

            // Decrement the current_invoice_no if it exists and is greater than zero

            if (
              invoiceData.current_invoice_no &&
              invoiceData.current_invoice_no > 0
            ) {
              invoiceData.current_invoice_no -= 1;
            }

            // Write the updated data back to the file

            fs.writeFile(
              jsonFilePath,
              JSON.stringify(invoiceData, null, 2),
              "utf8",
              (err) => {
                if (err) {
                  console.error("Error writing JSON file:", err);

                  res
                    .status(500)
                    .send({ error: "Error updating invoice number file" });

                  return;
                }

                res.json({ message: "Invoice deleted successfully" });
              }
            );
          });
        }
      );
    }
  );
};

//customerwise vehicle record new feature in version 2.0

// New function to get unique customer names

// GET /unique-customers

const getUniqueCustomers = (req, res) => {
  const query = "SELECT DISTINCT issued_to AS name FROM cleared_details";

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching unique customers:", err);

      return res.status(500).send({ error: "Error fetching unique customers" });
    }

    // results = [ { name: 'Alice' }, { name: 'Bob' }, … ]

    const customers = results.map((r) => r.name);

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
    query +=
      " AND cleared_at >= ? AND cleared_at < DATE_ADD(?, INTERVAL 1 DAY)";

    params.push(start_date, end_date);
  } else if (start_date || end_date) {
    return res
      .status(400)
      .send({
        error:
          "Both start_date and end_date must be provided if filtering by date",
      });
  }

  db.query(query, params, (err, results) => {
    if (err) {
      console.error("Error fetching cleared details:", err);

      return res
        .status(500)
        .send({ error: "Error fetching data from the database" });
    }

    res.json({ data: results });
  });
};

// GET customer name suggestions for issued to field.
const issued_to_customer_suggestion = (req, res) => {
  const { name } = req.query;

  if (!name || name.trim().length < 1) {
    return res.json({ customers: [] });
  }

  const searchTerm = name.trim();

  const query = `
    SELECT DISTINCT TRIM(issued_to) AS customer_name
    FROM cleared_details
    WHERE issued_to IS NOT NULL 
      AND issued_to != 'N/A'
      AND TRIM(issued_to) LIKE ?
      AND cleared_at >= '2026-01-05 00:00:00'
    ORDER BY customer_name
    LIMIT 10
  `;

  const searchParam = `%${searchTerm}%`;

  db.query(query, [searchParam], (err, results) => {
    if (err) {
      console.error("Error searching customers:", err);
      return res.status(500).json({ error: "Database error" });
    }

    const customers = results.map(row => row.customer_name).filter(Boolean);

    res.json({ customers });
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

  getClearedDetailsByCustomer,
  
  issued_to_customer_suggestion,
};
