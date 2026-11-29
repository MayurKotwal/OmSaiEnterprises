USE carfinance;

START TRANSACTION;

-- ---------------------------------------------------------------
-- 1a. gstBillingLedger: add PaymentReceivedDate column
-- ---------------------------------------------------------------
SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'carfinance'
    AND TABLE_NAME   = 'gstBillingLedger'
    AND COLUMN_NAME  = 'PaymentReceivedDate'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE `gstBillingLedger`
     ADD COLUMN `PaymentReceivedDate` date DEFAULT NULL',
  'SELECT ''gstBillingLedger.PaymentReceivedDate already exists, skipping'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------
-- 1b. nongstBillingLedger: add PaymentReceivedDate column
-- ---------------------------------------------------------------
SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'carfinance'
    AND TABLE_NAME   = 'nongstBillingLedger'
    AND COLUMN_NAME  = 'PaymentReceivedDate'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE `nongstBillingLedger`
     ADD COLUMN `PaymentReceivedDate` date DEFAULT NULL',
  'SELECT ''nongstBillingLedger.PaymentReceivedDate already exists, skipping'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------
-- 2. invoice: add payload_json column
-- ---------------------------------------------------------------
SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'carfinance'
    AND TABLE_NAME   = 'invoice'
    AND COLUMN_NAME  = 'payload_json'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE `invoice`
     ADD COLUMN `payload_json` longtext',
  'SELECT ''invoice.payload_json already exists, skipping'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------
-- 3. non_gst_invoice: add payload_json column
-- ---------------------------------------------------------------
SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'carfinance'
    AND TABLE_NAME   = 'non_gst_invoice'
    AND COLUMN_NAME  = 'payload_json'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE `non_gst_invoice`
     ADD COLUMN `payload_json` longtext',
  'SELECT ''non_gst_invoice.payload_json already exists, skipping'' AS info'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ---------------------------------------------------------------
-- 4. billing_payment_receipt: create table if not exists
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `billing_payment_receipt` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ledger_type` enum('gst','nongst') NOT NULL,
  `customer_name` varchar(255) NOT NULL,
  `invoice_no` varchar(50) DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` varchar(50) DEFAULT NULL,
  `payment_received_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),

  KEY `idx_customer_ledger`
    (`customer_name`, `ledger_type`, `id`),

  KEY `idx_billing_payment_invoice`
    (`ledger_type`, `customer_name`, `invoice_no`, `id`)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4;

COMMIT;

-- =============================================================
-- End of migration
-- =============================================================