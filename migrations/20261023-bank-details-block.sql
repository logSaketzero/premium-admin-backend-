-- Manage Bank Details: block / unblock a record (admin panel: Admin Area -> Manage Bank Details).
--
-- A BLOCKED bank detail is frozen: it cannot be edited, switched Active/Inactive or deleted by anyone until it
-- is unblocked (enforced by the admin API on every one of those actions, not only hidden in the panel). Blocking
-- does not change whether users are shown the account - that is still the Active/Inactive status - and the
-- deposit rotation marker (chosen_flag) that the user API sets on each deposit is not an admin edit, so it keeps
-- working.
--
--   tbl_bank_details.is_blocked  0 = normal (default, every existing row), 1 = blocked
--   permission manage_bank_details_block-unblock  gates the Block / Unblock button and endpoint
--                                                  (super admins always have it; grant it in Manage Rights)
--
-- Run this on every database the admin API uses. Safe to run again (the ALTER is skipped when the column is
-- already there, written with a prepared statement because ADD COLUMN IF NOT EXISTS is not available on every
-- MySQL/MariaDB version used here; the permission has a NOT EXISTS guard).
-- Until it has run, Manage Bank Details works exactly as before and nothing can be blocked; the admin API notices
-- the column within a minute of it being added, no restart needed.

-- 1. is_blocked
SET @has_is_blocked := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'tbl_bank_details'
    AND COLUMN_NAME = 'is_blocked'
);

SET @ddl := IF(
  @has_is_blocked = 0,
  'ALTER TABLE tbl_bank_details ADD COLUMN is_blocked TINYINT(1) NOT NULL DEFAULT 0 AFTER status',
  'SELECT ''tbl_bank_details.is_blocked already exists'' AS note'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. the right that allows blocking / unblocking
INSERT INTO tbl_permission (name)
SELECT 'manage_bank_details_block-unblock'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'manage_bank_details_block-unblock'
);
