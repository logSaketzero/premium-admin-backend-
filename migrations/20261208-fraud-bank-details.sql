-- Fraud Bank Details (admin panel: Admin Area -> Fraud Bank Details).
--
-- Admins keep a list of UPI IDs and bank account numbers known to be used for fraud. When an admin opens the
-- Transfer popup of a withdrawal request whose UPI ID or account number is on this list, the popup marks it
-- and asks the admin to confirm before going on (Withdrawal Request page).
--
--   tbl_fraud_bank_detail.fraud_type  'upi' | 'account'
--   tbl_fraud_bank_detail.value       as the admin typed it (trimmed)
--   tbl_fraud_bank_detail.value_key   lower-cased, spaces removed: what is compared and kept unique
--   permission fraud_bank_details_access  opens the page and allows add / delete (super admins always have it;
--                                         grant it in Manage Rights)
--
-- Run this on every database the admin API uses. Safe to run again. Until it has run, the withdrawal Transfer
-- popup works exactly as before (no fraud check) and the Fraud Bank Details page shows an error.

CREATE TABLE IF NOT EXISTS tbl_fraud_bank_detail (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  fraud_type  ENUM('upi','account') NOT NULL,
  value       VARCHAR(100) NOT NULL,
  value_key   VARCHAR(100) NOT NULL,
  note        VARCHAR(255) NULL,
  added_by    INT NULL,
  created_at  DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_fraud_type_key (fraud_type, value_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO tbl_permission (name)
SELECT 'fraud_bank_details_access'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'fraud_bank_details_access'
);
