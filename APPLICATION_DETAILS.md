# CarFinance Application - Complete Details & Setup Guide

## 📋 Application Overview

**CarFinance** is a full-stack web application for managing car financing operations, invoicing, and quotations.

- **Frontend**: Next.js 15.1.7 with React 19, TypeScript, Tailwind CSS & Material-UI
- **Backend**: Node.js/Express.js with MySQL database
- **Purpose**: Invoice generation, quotation management, vehicle tracking, customer ledger management

---

## 🏗️ Architecture

### Frontend (`frontend/`)
**Technology Stack:**
- Framework: Next.js 15.1.7 with Turbopack
- UI Library: React 19 with TypeScript
- Styling: Tailwind CSS v4.0.6 + Material-UI v6.4.4
- State Management: Global state via `globalState.js`
- PDF Generation: jsPDF + jsPDF-AutoTable
- HTTP Client: Axios
- Date Handling: moment.js + react-datepicker
- Port: **8830**

**Key Features:**
- Sign In / Authentication
- Add Payment Popup
- Bank Account Details Management
- Billing Types Configuration
- Companies Management
- Customer Ledger & Wise Vehicle Records
- Generate Invoices (GST & Non-GST)
- Generate Quotations (Standard & Generator)
- Export Data
- Transaction Tracking
- View/Manage Vehicles, Invoices, Quotations

**Important Scripts:**
```json
"dev": "next dev --turbopack -p 8830",
"build": "next build",
"start": "next start -p 8830",
"lint": "next lint"
```

---

### Backend (`backend/`)
**Technology Stack:**
- Framework: Express.js
- Database: MySQL 8.0+
- PDF Generation: Puppeteer v24.0.0
- Port: **3000**
- CORS: Enabled for all origins

**Key Dependencies:**
- `express`: Web framework
- `mysql2`: Database driver
- `puppeteer`: PDF generation for bills/quotations
- `ejs`: Template engine for HTML rendering
- `multer`: File upload handling
- `moment.js`: Date/time handling
- `cors`: Cross-origin requests
- `body-parser`: Request parsing
- `nodemon`: Development server auto-restart

**Important Scripts:**
```json
"start": "node app.cjs",
"dev": "nodemon app.cjs"
```

---

## 📦 API Endpoints

### Vehicle Management
- `POST /addVehicle` - Add new vehicle
- `PUT /updateCarDetails/:id` - Update vehicle details
- `DELETE /deleteVehicle/:id` - Delete vehicle
- `GET /allentries` - Get all vehicle entries
- `GET /searchById` - Search vehicle by ID

### Billing & Invoicing
- `POST /generate-bill` - Generate GST Bill
- `POST /generate-nongst-bill` - Generate Non-GST Bill
- `GET /downloadByName/:customerName` - Download invoice
- `GET /invoices/:customer_name/:created_at/download` - Download with timestamp

### Quotations
- `POST /generate-quotation` - Generate standard quotation
- `POST /generate-generator-quotation` - Generate generator quotation
- `GET /quotations/:customer_name/:created_at/download` - Download quotation

### Customer Management
- `GET /customers` - Get GST customers
- `GET /nongstcustomer` - Get Non-GST customers
- `GET /quotation-customers` - Get quotation customers
- `GET /issued-to-customer-suggestion` - Get customer suggestions

### Ledger & Reporting
- `POST /saveCustomerLedger` - Save customer ledger
- `GET /getLedgerData` - Get ledger data
- `POST /processPendingAmount` - Process pending amounts
- `GET /export-month` - Export monthly data

---

## 🛢️ Database Setup

### Database Configuration
**File**: `config/db.cjs`

Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in the backend environment or an ignored local `backend/.env` file. Never commit actual credentials.

### Database Requirements
- MySQL 8.0 or higher
- Database user: `CarFinance`
- Database name: `carfinance`

The backend requires `DB_PASSWORD`; it does not provide a committed default password.

---

## ⚙️ Prerequisites

Before running the application:

1. **Node.js**: v18 or higher
2. **npm**: v9 or higher
3. **MySQL**: v8.0 or higher (running locally on port 3306)
4. **Git**: For version control

### Verify Prerequisites
```bash
node --version      # Should be v18+
npm --version       # Should be v9+
mysql --version     # Should be v8.0+
```

---

## 🚀 Setup Instructions

### Step 1: Install MySQL & Create Database

```bash
# Create database and user (run in MySQL shell). Include 127.0.0.1 because the app connects via TCP to 127.0.0.1.
CREATE DATABASE carfinance;
CREATE USER 'CarFinance'@'localhost' IDENTIFIED BY 'REPLACE_WITH_A_LOCAL_SECRET';
CREATE USER 'CarFinance'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_A_LOCAL_SECRET';
GRANT ALL PRIVILEGES ON carfinance.* TO 'CarFinance'@'localhost';
GRANT ALL PRIVILEGES ON carfinance.* TO 'CarFinance'@'127.0.0.1';
FLUSH PRIVILEGES;
```

### Optional: Import the bundled full database

From the project root, after MySQL is running (replace with your root password):

```bash
MYSQL_ROOT_PASSWORD='your_root_password' ./scripts/import-full-database.sh
```

This loads `database-dump-full/` and adds the missing `invoice` table from `database-dump-schema-only/carfinance_invoice.sql`.

### Step 2: Setup Backend

```bash
cd /path/to/OmSai\ Genreator/backend

# Install dependencies
npm install

# Start development server (with auto-restart)
npm run dev

# OR start production server
npm start
```

**Backend will run on**: `http://localhost:3000`

### Step 3: Setup Frontend

```bash
cd /path/to/OmSai\ Genreator/frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

**Frontend will run on**: `http://localhost:8830`

---

## 📂 Project Structure

### Backend Structure
```
backend/
├── app.cjs                 # Main Express app
├── package.json            # Dependencies
├── config/
│   └── db.cjs             # MySQL connection
├── controllers/
│   ├── billController.cjs  # GST bill logic
│   ├── nongstbillController.cjs  # Non-GST bill logic
│   ├── quotationbillController.cjs  # Quotation logic
│   ├── CRUDcontroller.cjs  # Vehicle & ledger operations
│   ├── fileController.cjs  # File operations
│   └── generatorquotationbillController.cjs
├── views/                  # EJS templates
│   ├── bill-template.ejs
│   ├── nongst-bill-template.ejs
│   ├── quotation-template.ejs
│   └── quotation-generator-template.ejs
└── All_invoice_no/         # JSON files for tracking invoice numbers
    ├── GST-bill-invoiceNo.json
    ├── nonGst-bill-invoiceNo.json
    ├── quotationNo.json
    └── generator-quotationNo.json
```

### Frontend Structure
```
frontend/
├── package.json            # Dependencies
├── next.config.ts          # Next.js config
├── tsconfig.json           # TypeScript config
├── tailwind.config.ts      # Tailwind CSS config
├── src/
│   ├── globalState.js      # Global state management
│   ├── app/
│   │   ├── layout.tsx      # Root layout
│   │   ├── page.tsx        # Home page
│   │   ├── SignIn/         # Authentication
│   │   ├── GenerateInvoice/    # GST invoice generation
│   │   ├── GenerateNonGSTInvoice/   # Non-GST invoice
│   │   ├── generateQuotation/  # Quotation generation
│   │   ├── ViewInvoices/   # Invoice viewing
│   │   ├── customer_ledger/ # Ledger management
│   │   └── ... (other pages)
│   ├── components/         # Reusable components
│   │   └── ui/            # UI components
│   └── lib/               # Utilities
├── public/                 # Static assets
└── assets/                # Fonts and images
```

---

## 🔑 Key Features

### 1. Invoice Management
- **GST Invoices**: Complete GST bill generation with tax calculations
- **Non-GST Invoices**: Standard invoicing for non-GST customers
- PDF export with customizable templates

### 2. Quotations
- **Standard Quotations**: For regular customers
- **Generator Quotations**: Specialized quotation system
- Template-based PDF generation using Puppeteer

### 3. Vehicle Tracking
- Add/Update/Delete vehicle records
- Store vehicle-specific financial details
- Track vehicles per customer

### 4. Customer Ledger
- Maintain customer transaction history
- Track pending amounts
- Generate ledger reports

### 5. Data Management
- Export data by month
- Customer-wise filtering
- Real-time search capabilities

---

## 🔧 Configuration Files

### Backend Config
- **Database**: `config/db.cjs`
- **Port**: Hardcoded to 3000 in `app.cjs`
- **CORS**: Allows all origins (`*`)

### Frontend Config
- **Next.js**: `next.config.ts`
- **TypeScript**: `tsconfig.json`
- **Tailwind CSS**: `tailwind.config.ts`
- **ESLint**: `.eslintrc.mjs`
- **Backend URL**: Likely in API calls (check components for axios baseURL)

---

## ⚠️ Important Notes

1. **Database Connection**
   - MySQL must be running locally
   - Configure database credentials through environment variables; never commit them
   - Database auto-reconnects on connection loss

2. **PDF Generation**
   - Puppeteer requires Chrome/Chromium
   - First run may take time to download Chromium
   - Ensure sufficient disk space (~500MB)

3. **Port Requirements**
   - Backend: Port 3000 must be free
   - Frontend: Port 8830 must be free
   - MySQL: Port 3306 must be free

4. **CORS**
   - Backend allows all origins (remove for production)

5. **File Uploads**
   - Multer configured for file handling
   - Check upload folder permissions

---

## 🐛 Troubleshooting

### MySQL Connection Error
```bash
# Check if MySQL is running
mysql -u root -p

# Verify user exists
SELECT user FROM mysql.user;
```

### Port Already in Use
```bash
# Kill process on port 3000
lsof -i :3000
kill -9 <PID>

# Kill process on port 8830
lsof -i :8830
kill -9 <PID>
```

### Dependency Issues
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Puppeteer Issues
```bash
# Reinstall Puppeteer
npm uninstall puppeteer
npm install puppeteer
```

---

## 📝 Development Tips

1. **Backend Development**
   - Use `npm run dev` for auto-restart with nodemon
   - Check console for SQL errors
   - Review template files for bill formatting

2. **Frontend Development**
   - Use Turbopack for faster compilation
   - Check browser console for API errors
   - Test responsive design at 1920x1080, 1366x768, 768x1024, 375x667

3. **Database Debugging**
   - Use MySQL Workbench or CLI to inspect data
   - Check All_invoice_no/ JSON files for sequence tracking

---

## 🎯 Next Steps

1. Create MySQL database and user
2. Start MySQL service
3. Install backend dependencies and start server
4. Install frontend dependencies and start dev server
5. Open `http://localhost:8830` in browser
6. Test basic workflows (Sign In → Add Vehicle → Generate Invoice)

---

**Application Ready Status**: ✅ Ready to setup and run
**Last Updated**: April 22, 2026
