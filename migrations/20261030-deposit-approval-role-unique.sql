-- Allow one normal approval and one Super-level approval from the same admin
-- for the same deposit. This preserves normal 1/2 history during promotion.
-- Run after 20261030-deposit-list-super-approval.sql. Safe to re-run: the old
-- one-row-per-admin index is dropped under whichever name it has, only if present.

SET @sql = (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE tbl_deposit_approval DROP INDEX uq_deposit_admin', 'SELECT 1')
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_approval' AND index_name = 'uq_deposit_admin');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) > 0,
  'ALTER TABLE tbl_deposit_approval DROP INDEX uq_deposit_approval_admin', 'SELECT 1')
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_approval' AND index_name = 'uq_deposit_approval_admin');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE tbl_deposit_approval ADD UNIQUE KEY uq_deposit_admin_role (deposit_id, admin_id, role)', 'SELECT 1')
  FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_approval' AND index_name = 'uq_deposit_admin_role');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
