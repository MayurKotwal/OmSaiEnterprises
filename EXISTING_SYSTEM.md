# Existing System Context

## Why this document exists

This is a handoff for future design and implementation sessions. It records the current application's important flows, data model, observed integrity problems, available migration sources, and the intended direction for the first demo.

This describes the **legacy system**, not an approved target schema. The user wants to build a proper new billing system for the same business use case, with database architecture as the first major design task. Preserve useful existing data where possible; some fields or records may not migrate if they cannot be mapped reliably.

Review snapshot: 2026-11-29. Findings are based on the working tree at that time, which already contained many modified, deleted, and untracked files. Re-check the current code and `git status` before implementing or treating any finding as a regression against a clean baseline.

## Working preferences and scope

- Make routine implementation decisions without asking the client about every small detail.
- Bring the user/client into discussion for material business or architecture choices that change billing behavior, legal documents, historical data, or the migration/cutover strategy.
- Begin with the new relational database architecture and legacy-data mapping. Do not start by destructively modifying the legacy database.
- The current intended scope is a new billing, payment, ledger, and related vehicle/job workflow. Whether quotations, internal banking, and the rest of the application move in the first release has not been decided.
- Keep the legacy system and its data available during the new-system demo. Prefer a separate schema/database and a read-only legacy source until reconciliation and cutover are explicitly approved.
- Do not put credentials, customer names, phone numbers, addresses, GSTINs, or raw business records in this document, generated reports, or commits.

## Application overview

- Frontend: Next.js 15 / React 19 / TypeScript under `frontend/`.
- Backend: Node.js CommonJS and Express under `backend/`.
- Persistence: MySQL. The backend database configuration is in `backend/config/db.cjs`.
- Local development ports observed in project configuration: frontend 8830, backend 3000.
- The frontend uses the `/webbuild` base path and a Next.js rewrite to the backend; see `frontend/next.config.ts` and `frontend/src/lib/apiBase.ts`.
- Backend routing is centralized in `backend/app.cjs`. Active controller imports include `CRUDcontroller.cjs`, `billController.cjs`, `nongstbillController.cjs`, and file/quotation controllers. `backupCRUDcontroller.cjs` is a separate legacy copy; do not assume it is active.
- Invoice/quotation PDFs are rendered from EJS templates using Puppeteer. Examples are in `backend/views/`.
- The package scripts provide development/start/build/lint commands, but no dedicated test script was present in the manifests reviewed.
- The current sign-in is a client-side gate using browser storage, not server-side authorization. Do not treat it as access control for a hosted demo or production.

## Existing business domains and flows

1. **Fleet / vehicle / generator work**
   - Add and edit vehicle/generator records through the frontend vehicle pages and `POST /addVehicle`, `PUT /updateCarDetails/:id`.
   - A record has a registration-like identifier, equipment description, customer assignment, agreed/received amount, date, and expenses.
   - Clearing a record writes a row to `cleared_details` and resets fields on the current record.
   - The customer-wise vehicle view is based on cleared history.

2. **GST and non-GST billing**
   - Separate frontend flows create GST and non-GST bills.
   - Backend entry points include `POST /generate-bill` and `POST /generate-nongst-bill`.
   - Bill totals and tax are prepared in the controllers; EJS/Puppeteer renders a PDF; ledger and document data are persisted through separate operations.
   - Invoice numbers are maintained in JSON files under `backend/All_invoice_no/`, separately for GST, non-GST, and quotation types.

3. **Billing payments and statements**
   - GST and non-GST payment forms submit to `POST /addPayment` and `POST /nonaddPayment`.
   - Billing ledgers are read from `/gstbillingledger` and `/nongstbillingledger`.
   - The current payment helper records payment/allocation rows in `billing_payment_receipt`; the ledger screens also request `/billing-payment-lines`.
   - A separate `customer_ledger` workflow has debit/credit rows and editable balances.

4. **Quotations**
   - Standard and generator quotations have separate customer, numbering, PDF, and retrieval flows.
   - Defer these from the first billing demo unless the user confirms they are required to issue a bill.

5. **Internal accounts**
   - `accounts` and `transactions` support internal cash/bank tracking. The SQL schema has a declared relationship from `transactions.account_id` to `accounts.id`.
   - This is a distinct domain from customer invoice payment allocation; do not conflate an account transaction with a customer receipt.

## Current database model (legacy)

The existing table descriptions are in [`DATABASE_ARCHITECTURE.md`](./DATABASE_ARCHITECTURE.md). SQL structure/data files were found under [`May26 - Om sai/`](<./May26 - Om sai/>). The documented `database-dump-full/` location and import script references do not match the dump location present in the reviewed working tree; verify and correct migration documentation before relying on it.

| Legacy concept | Existing storage | Important constraints/limitations |
|---|---|---|
| Vehicle/generator and current assignment | `allentries` | `id` is text, used like a registration number; the table has no declared primary key. It mixes long-lived asset identity with the current customer/job and financial state. |
| Cleared vehicle/job history | `cleared_details` | Has a row ID but `vehicle_number` is only a logical match to `allentries.id`; no foreign key. Stores total expenses rather than a reliable expense breakdown. |
| GST customer | `customer` | Separate master from non-GST and quotation customers. Name-based matches also occur in ledgers. |
| Non-GST customer | `nongst_customer` | A second customer master; the data contains legacy formatting/identity quality issues, so do not merge on name alone. |
| GST invoice/billing summary | `gstBillingLedger` | Contains invoice number, customer name, status/method, totals, paid amount, and generated due. The reviewed SQL dump definition has no primary key or invoice/customer foreign keys, although `DATABASE_ARCHITECTURE.md` says `Date` is the primary key. Verify the live schema before designing the import. |
| Non-GST invoice/billing summary | `nongstBillingLedger` | Similar denormalized summary; `Date` is the primary key, which is not a robust invoice identity. |
| GST PDF/document | `invoice` | PDF stored as a BLOB; `created_at` is the primary key. Current code may add `payload_json`; neither is a normalized invoice/line-item model. |
| Non-GST PDF/document | `non_gst_invoice` | PDF BLOB linked by customer name/time in application logic; no declared primary key or invoice foreign key in the reviewed dump. |
| Customer running ledger | `customer_ledger` | Stores customer name/address and a balance on each row; no customer foreign key. Current edit logic changes an existing row's balance rather than appending an auditable adjustment. |
| Billing payment/allocation | `billing_payment_receipt` | Created by `deploy/migrate.sql`; stores ledger type, customer name, optional invoice number, amount, method, and date. It does not model a parent payment with multiple allocations. |
| Bank/cash accounts | `accounts`, `transactions` | The only declared foreign key found is `transactions.account_id -> accounts.id`. |
| Quotations | Separate customer and PDF tables for standard/generator quotes | Mostly linked by names and timestamps, not enforced relationships. |

Across the reviewed legacy schemas, most references are application-level string/timestamp matches rather than foreign keys. In particular, timestamps and invoice numbers are being used where stable internal IDs should be used.

## Confirmed issues to carry into design

### Billing, payments, and ledgers

- The current payment helper orders due invoices by date ascending (FIFO). That is an implementation policy, not a confirmed business rule; the user has said the old credit behavior/reference is unsuitable. The new flow should let staff select invoice allocations and leave money as unapplied customer credit. FIFO can be a suggestion, not a silent rule.
- The helper updates a ledger row with `WHERE InvoiceNo = ?` only. Invoice numbers can repeat across customers/periods, and the GST ledger lacks a primary key; this can update the wrong/multiple rows. Give every invoice a stable internal ID and update by it.
- Stored advance rows are deleted when applying advance to invoices and then replacement allocation rows are inserted. This loses the original receipt event. Preserve receipts immutably; represent allocation, reversal, and reallocation as separate linked records.
- `customer_ledger` stores and mutates running balances. In the new system, derive statements from invoice, payment, allocation, and adjustment events. Do not let a user edit a past calculated balance as if it were the source of truth.
- Legacy billing data has inconsistencies, including paid totals/statuses that may not reconcile with invoice totals. Treat historical balance as source data to reconcile, not as guaranteed truth.
- Invoice numbering is file-based and can advance before all invoice/document writes succeed. Invoice deletion code can decrement the counter. Use database-managed sequences with an explicitly agreed company/series/fiscal-year scope; never silently reuse an issued number.
- Invoice ledger writes, advance application, PDF rendering, and document writes are separate steps. The new issue flow needs an explicit draft/issue boundary and a transaction/idempotency strategy so partial failures do not produce a ledger-only invoice or duplicate receipt.
- PDF files are useful migration evidence, but they do not replace normalized invoice headers, lines, and tax breakdowns.

### Vehicle and job workflow

- `allentries` represents both an asset and a current job/assignment. Split long-lived asset identity from assignment/job lifecycle.
- In the reviewed UI/backend path, the detail page loads `received_amount` and sends it as a field value, while the backend adds the submitted value to the stored value. This appears to double-count when the user edits a displayed total; verify with a regression test before porting behavior.
- Clearing is a multi-step insert/reset without one database transaction. A failure between the two can leave history and live state inconsistent. Pending-amount insertion and job clearing are also separate requests.
- Clearing resets customer, amount, and expense fields on the current record. The history row keeps only a total expense, limiting auditability and reconstruction.
- Hard deletion of a vehicle removes the `allentries` row without referential constraints to protect history.
- Use typed money/date fields, stable asset/job IDs, itemized job expenses, and an explicit job status/close operation in the target design.

### Schema and migration process

- `deploy/migrate.sql` creates `billing_payment_receipt` and adds columns; `backend/migrations/001_billing_payment_receipt_invoice_no.sql` alters that table and assumes it already exists. These are separate, potentially out-of-order migration paths. Establish one ordered, repeatable migration mechanism for fresh databases and upgrades.
- The two migration paths also overlap: `deploy/migrate.sql` already creates `invoice_no` and `idx_billing_payment_invoice`, while migration `001` adds the same column and index. Running both as-is can fail with duplicate-column/index errors.
- No `billing_payment_receipt` SQL dump file was present among the reviewed legacy exports. Check the live database/migration history before assuming historical receipt events are available to migrate.
- The current SQL dump folder is untracked in the reviewed worktree and contains database export files. Do not commit raw customer/business data. Keep a protected backup and use a sanitized fixture for tests/demo where possible.
- Existing `DATABASE_ARCHITECTURE.md` is useful, but its dump/import paths should be updated to match the files actually present before migration work.
- The working tree contained broad local edits at review time. Future sessions should inspect the live state rather than assume this document describes a clean Git baseline.

## Suggested target model (starting point, not yet approved)

Design a normalized relational core with stable surrogate primary keys, explicit foreign keys, unique constraints, indexes, and database migrations:

- `party` / `party_tax_profile` / `party_alias`: one identity for a customer, with optional GST/tax identity and reviewed legacy aliases.
- `asset`: vehicle/generator identity and stable attributes.
- `job` or `rental`: asset, customer, issue/return/clear dates, agreed terms, status, and job-specific amounts.
- `job_expense`: itemized expense type, amount, date, and notes linked to a job.
- `invoice` / `invoice_line` / `invoice_tax_line`: immutable issued document identity, customer snapshot, invoice series/number/date, totals, and itemized charges/tax; optionally link lines to a job.
- `invoice_sequence`: concurrency-safe number allocation by agreed legal/company series and fiscal period.
- `payment_receipt`: one real payment event with customer, received date, amount, method/reference, and status.
- `payment_allocation`: many-to-many links from receipts to invoices and allocated amounts. Unallocated remainder is customer credit; reversals are explicit events, not deletes.
- `document`: archived/generated PDF and metadata linked to an invoice.
- `legacy_import_batch` / `legacy_record_map` / `migration_exception`: source table/key, target ID, import outcome, and reason for unmatched/ambiguous records.

Avoid storing calculated due/status/running-balance values as independent truth unless there is a specific performance need and a reconciliation rule. Use fixed precision (`DECIMAL` or integer minor units), normalized dates/timestamps, and immutable financial events. Keep legal GST/non-GST document rules and invoice numbering separate/configurable where required; do not assume one document series covers both.

## Existing data migration guidance

The target should fit a useful subset of existing data without inventing relationships:

1. Back up the legacy database/dumps and import copies into isolated staging. Never test destructive scripts against the only source copy.
2. Preserve each source row's table and stable source key (or a deterministic import key where the source has none). Retain raw source values for audit and make import batches repeatable.
3. Map customers using reliable identifiers and reviewed aliases. Where phone/GSTIN is missing, malformed, duplicated, or contradictory, keep separate parties until reviewed; do not fuzzy-merge by display name.
4. Map `allentries` into assets plus current/open jobs where evidence supports it. Map `cleared_details` to completed-job history only when the vehicle match is unambiguous; otherwise put it in a migration exception queue.
5. Import legacy invoice summaries with original printed invoice number, date, customer/company snapshot, totals, paid/due summary, status, and PDF where available. Keep invoice number as a string to preserve formatting.
6. If historical receipt events/allocation details are unavailable, preserve the known paid/due amount as a clearly labeled legacy opening/payment summary. Do not fabricate receipt dates or claim a payment settled a particular invoice without evidence.
7. Preserve PDFs even when line-item payload is missing. Mark missing line details as unavailable rather than reconstructing them silently.
8. Reconcile source/target counts, invoice totals and outstanding balances by customer/period, job/asset counts, PDF counts, and every unmatched record. Keep the legacy DB read-only until the user approves cutover.

For the first demo, prefer a small representative import covering a GST invoice, non-GST invoice, paid/partial/unpaid cases, unapplied credit if present, an active asset/job, and a cleared job. The exact sample size is an implementation choice; selecting representative cases is more useful than bulk-loading every questionable row.

## Suggested first-demo vertical slice

1. Create a customer/party and a vehicle/generator asset.
2. Assign the asset to a customer through a job with dates, agreed price, and itemized expenses.
3. Issue a GST or non-GST invoice from normalized line items and generate its PDF.
4. Record a payment receipt; explicitly allocate it to one or more invoices, or leave part/all as customer credit.
5. Show a customer statement derived from invoice/payment events, including the invoice reference, receipt, allocations, and remaining due.
6. Close a job and retain its full history without resetting/deleting the asset.
7. Import a curated subset of legacy records and display the migration exceptions/reconciliation results.

Keep the old app and database separate during this demo. Quotations, advanced account reconciliation, broad reporting/export parity, and a full rewrite of unrelated pages can follow after the core invoice/payment/job lifecycle is validated.

## Major decisions to discuss; routine details can use defaults

Bring the user/client in when deciding:

1. **Payment policy:** invoice-specific/manual allocation, FIFO allocation, or manual with FIFO suggested; what to do with overpayments, refunds, and advances.
2. **Invoice/legal rules:** which company/brand issues each type, GST applicability, tax-inclusive/exclusive pricing, tax split/rounding, and invoice numbering/reset period.
3. **Vehicle/job meaning:** whether each vehicle assignment is a rental/job and which events make it active, closed, billable, or reusable.
4. **Migration/cutover:** which historical period and documents must be retained, what data can be omitted, and when the old system becomes read-only.
5. **First-demo boundary:** whether quotations and internal cash/bank accounts are required to demonstrate the new billing flow.

For ordinary UI, validation, database naming, API shape, test fixture, and migration implementation choices, proceed with established project conventions and safe, reversible defaults; report assumptions rather than pausing for minor approvals.

## Source map for future sessions

- Existing data model notes: [`DATABASE_ARCHITECTURE.md`](./DATABASE_ARCHITECTURE.md)
- Application overview (check for path/config drift): [`APPLICATION_DETAILS.md`](./APPLICATION_DETAILS.md)
- Backend routes: [`backend/app.cjs`](./backend/app.cjs)
- Vehicle/job and customer ledger handlers: [`backend/controllers/CRUDcontroller.cjs`](./backend/controllers/CRUDcontroller.cjs)
- Billing allocation helper: [`backend/controllers/billingPaymentHelpers.cjs`](./backend/controllers/billingPaymentHelpers.cjs)
- GST/non-GST bill generation: [`backend/controllers/billController.cjs`](./backend/controllers/billController.cjs), [`backend/controllers/nongstbillController.cjs`](./backend/controllers/nongstbillController.cjs)
- PDF persistence: [`backend/controllers/fileController.cjs`](./backend/controllers/fileController.cjs)
- Existing migration scripts: [`deploy/migrate.sql`](./deploy/migrate.sql), [`backend/migrations/`](./backend/migrations/)
- Vehicle UI: [`frontend/src/app/HomeforNewVehicle/page.tsx`](./frontend/src/app/HomeforNewVehicle/page.tsx), [`frontend/src/app/ViewCarDetails/page.tsx`](./frontend/src/app/ViewCarDetails/page.tsx)
- Billing/payment UI: [`frontend/src/app/GenerateInvoice/page.tsx`](./frontend/src/app/GenerateInvoice/page.tsx), [`frontend/src/app/GenerateNonGSTInvoice/page.tsx`](./frontend/src/app/GenerateNonGSTInvoice/page.tsx), [`frontend/src/app/Addpaymentpopup/page.tsx`](./frontend/src/app/Addpaymentpopup/page.tsx), [`frontend/src/app/GstBilling_ledger/page.tsx`](./frontend/src/app/GstBilling_ledger/page.tsx), [`frontend/src/app/NonGstBilling_ledger/page.tsx`](./frontend/src/app/NonGstBilling_ledger/page.tsx)
- Legacy SQL dump location observed: [`May26 - Om sai/`](<./May26 - Om sai/>)
