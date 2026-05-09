# CarFinance database architecture

MySQL database: **`carfinance`** (utf8mb4). This document describes **what each table is for** and **how data relates**, based on the shipped dumps and application usage.

---

## Important: there is no `vehicles` table

Generator sets / vehicles are stored in **`allentries`**, not in a table named `vehicle` or `vehicles`.

| Concept in the app | Table | How it is identified |
|--------------------|--------|----------------------|
| Add / manage a vehicle (registration, capacity, customer, amounts) | **`allentries`** | `id` is **text** and holds the **vehicle registration number** (e.g. `MH14AZ7859`). Other columns describe capacity label, who it is issued to, amounts, dates, expenses. |
| History of cleared jobs per vehicle | **`cleared_details`** | **`vehicle_number`** (varchar) should match **`allentries.id`** in normal use — **logical link**, not a foreign key. |

So if you looked for “vehicle addition” as a separate table, use **`allentries`** instead.

---

## Design style: mostly logical links

Only one **declared foreign key** exists in the schema:

- **`transactions.account_id` → `accounts.id`**

Everything else (GST customer name ↔ ledger rows, vehicle number ↔ cleared rows, invoice numbers) is tied together by **matching strings / numbers in the application** (and in reports), not by MySQL `FOREIGN KEY` constraints. That keeps imports simple but puts **referential integrity** on the backend code.

---

## High-level domains

```mermaid
flowchart TB
  subgraph fleet["Fleet & jobs"]
    allentries["allentries\n(vehicles / generators)"]
    cleared["cleared_details\n(per-job history)"]
    allentries -. "vehicle_number matches id" .-> cleared
  end

  subgraph gst["GST customers & invoices"]
    customer["customer\n(GST master)"]
    gstLed["gstBillingLedger\n(summary rows)"]
    invoice["invoice\n(GST PDF blobs)"]
    customer -. "name / mobile" .-> gstLed
    gstLed -. "logical" .-> invoice
  end

  subgraph nongst["Non-GST customers & invoices"]
    ngCust["nongst_customer"]
    ngLed["nongstBillingLedger"]
    ngInv["non_gst_invoice\n(PDF blobs)"]
    ngCust -. "logical" .-> ngLed
    ngLed -. "logical" .-> ngInv
  end

  subgraph quotes["Quotations"]
    qCust["quotation_customer"]
    qPdf["quotations_pdf"]
    gqCust["generator_quotation_customer"]
    gqPdf["generator_quotations_pdf"]
    qCust -. "logical" .-> qPdf
    gqCust -. "logical" .-> gqPdf
  end

  subgraph banking["Internal accounts"]
    accounts["accounts"]
    tx["transactions"]
    accounts --> tx
  end

  subgraph ledger["Customer running ledger"]
    custLed["customer_ledger"]
  end
```

---

## Table reference

### Fleet and operations

| Table | Purpose |
|--------|---------|
| **`allentries`** | Master list of each **vehicle / generator**: `id` = registration (text), `name_of_vehicle`, `issued_to`, `address`, `agreed_amount`, `received_amount`, `date`, expense fields. **`pending_amount`** is a **generated column**: `agreed_amount - received_amount`. |
| **`cleared_details`** | Line history when a vehicle is **cleared** for a job: `vehicle_number`, amounts, `issued_to`, `address`, `total_expenses`, `cleared_at`. Links to fleet by **`vehicle_number` ≈ `allentries.id`**. |

### GST billing

| Table | Purpose |
|--------|---------|
| **`customer`** | GST **customer master**: `name`, `mobile` (unique), `address`, `gstin` (unique), `created_at`. Integer **`id`** is the stable customer key where the app uses it. |
| **`gstBillingLedger`** | **One row per GST invoice / billing event**: date, `InvoiceNo`, customer name, contact, company label, payment status/method, totals. **`Due`** is generated: `TotalAmount - COALESCE(TotalPaid,0)`. **Primary key is `Date`** (timestamp) — unusual; two rows in the same second would collide. |
| **`invoice`** | **GST invoice PDF storage**: `customer_name`, `invoice_pdf` (longblob), `created_at`, `invoiceno`. **Primary key is `created_at`** — also unusual; suited to append-only PDF archive. |

### Non-GST billing

| Table | Purpose |
|--------|---------|
| **`nongst_customer`** | Non-GST customer master (no GSTIN): `name`, `mobile` (unique), `address`, `created_at`. |
| **`nongstBillingLedger`** | Same role as `gstBillingLedger` for **non-GST** flows; **`Date`** is primary key. |
| **`non_gst_invoice`** | **Non-GST invoice PDF blobs** keyed by `customer_name` + `created_at` (no formal FK to ledger). |

### Quotations

| Table | Purpose |
|--------|---------|
| **`quotation_customer`** | Party + terms for **standard quotations**: name, mobile, address, `gstin`, `terms_conditions`, `created_at`. |
| **`quotations_pdf`** | **Quotation PDF** blobs for that flow (`customer_name`, `invoice_pdf`, `created_at`). |
| **`generator_quotation_customer`** | Same shape as `quotation_customer` for **generator** quotation flow. |
| **`generator_quotations_pdf`** | PDF blobs for **generator** quotations. |

### Banking / cash accounts

| Table | Purpose |
|--------|---------|
| **`accounts`** | Named accounts (e.g. bank, cash): `name`, `opening_balance`, `current_balance`, `created_at`. |
| **`transactions`** | Movements on an account: `account_id` (**FK → `accounts.id`**), `transaction_type`, `amount`, `description`, `transaction_date`. **This is the only enforced FK in the schema.** |

### Customer ledger (running balance)

| Table | Purpose |
|--------|---------|
| **`customer_ledger`** | Debit/credit style lines: `customer_name`, `address`, `transaction_type` (`debit` / `credit`), `amount`, `transaction_date`, `notes`, **`balance`** (stored running balance per row as designed by the app). **No FK** to `customer` — linkage is by **name** (and app logic). |

---

## Quick “where do I look?”

| You want… | Table |
|-----------|--------|
| All vehicles / generators | `allentries` |
| Job / clearance history for a registration | `cleared_details` where `vehicle_number` = that registration |
| GST customer list | `customer` |
| GST invoice list / payment summary | `gstBillingLedger` |
| Actual GST PDF files | `invoice` |
| Non-GST customers | `nongst_customer` |
| Non-GST invoice summaries / PDFs | `nongstBillingLedger`, `non_gst_invoice` |
| Bank / cash balances and movements | `accounts`, `transactions` |
| Per-customer debit/credit ledger lines | `customer_ledger` |

---

## Files in the repo

| Location | Role |
|----------|------|
| `database-dump-full/*.sql` | Structure + **data** for most tables. |
| `database-dump-schema-only/carfinance_invoice.sql` | Extra **`invoice`** table definition (GST PDF); merged by `scripts/import-full-database.sh` because it was missing from the full dump. |

---

## Summary

- **Vehicles** = **`allentries`** (`id` = registration string).
- **GST** vs **non-GST** use **separate** customer and ledger tables.
- **PDFs** live in **`invoice`**, **`non_gst_invoice`**, **`quotations_pdf`**, **`generator_quotations_pdf`**.
- **True relational FK** exists only between **`transactions`** and **`accounts`**; the rest is **application-level** linking by names, numbers, and timestamps.
