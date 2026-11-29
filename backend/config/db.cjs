const mysql = require("mysql2"); 

require("dotenv").config(); 

const dbPassword = process.env.DB_PASSWORD;

if (!dbPassword) {
    throw new Error("DB_PASSWORD must be set in the backend environment.");
}

let db;

function handleDisconnect() {

    db = mysql.createConnection({

        host: process.env.DB_HOST || "127.0.0.1",
        port: Number(process.env.DB_PORT || 3306),
        //host: "localhost",
        user: process.env.DB_USER || "CarFinance",
        // user: "root",

        password: dbPassword,

        database: process.env.DB_NAME || "carfinance",

    });


    db.connect((err) => {

        if (err) {

            console.error("Error connecting to the database:", err);

            setTimeout(handleDisconnect, 5000); // Try reconnecting after 5 seconds

        } else {

            console.log("Connected to MySQL database");

        }

    });


    db.on("error", (err) => {

        console.error("Database error:", err);

        if (err.code === "PROTOCOL_CONNECTION_LOST" || err.code === "ECONNRESET" || err.code === "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR") {

            console.log("Reconnecting to the database...");

            handleDisconnect(); // Automatically reconnect

        } else {

            throw err;

        }

    });

}


// Initialize the connection

handleDisconnect();


module.exports = db;
