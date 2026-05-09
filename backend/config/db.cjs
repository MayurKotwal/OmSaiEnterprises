const mysql = require("mysql2"); 

require("dotenv").config(); 


let db;

function handleDisconnect() {

    db = mysql.createConnection({

        host: "127.0.0.1",
        //host: "localhost",
        user: "CarFinance",
        // user: "root",

        password: "Chaku@MySqlBase#321$",

        database: "carfinance",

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

