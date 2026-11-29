-- One row per payment event (supports multiple partial payments per invoice).
USE carfinance;

ALTER TABLE billing_payment_receipt
  ADD COLUMN invoice_no VARCHAR(50) NULL DEFAULT NULL AFTER customer_name;

CREATE INDEX idx_billing_payment_invoice
  ON billing_payment_receipt (ledger_type, customer_name, invoice_no, id);
