-- Dashboard: exclude "Add Withdrawal & Deposit" rows from the Withdrawal
-- Processed / Pending Withdrawals cards and the 7-day chart (they're already
-- counted under the Add W&D card -- without this, they'd be double-counted).
--
-- Run this file once against the database configured for the gaming admin
-- backend. tbl_transaction_history.withdrawal_id already has an index here,
-- so unlike the equivalent playcode migration, no ADD INDEX step is needed
-- before the backfill.
--
-- If this is re-run against a database that's already had it applied, the
-- ADD COLUMN statement will error ("Duplicate column name") since this
-- MySQL version doesn't support IF NOT EXISTS for ALTER TABLE ADD COLUMN --
-- check information_schema.columns first, or just skip straight to the
-- backfill (harmless to re-run; it only sets is_add_wd = 1 where already
-- true).

-- 1. New column, denormalized so the dashboard never has to join
--    tbl_transaction_history on every request. NOT NULL DEFAULT 0 means
--    every existing row gets a real 0 immediately -- no NULL-handling
--    needed anywhere that reads this column.
ALTER TABLE tbl_withdrawal
  ADD COLUMN is_add_wd TINYINT(1) NOT NULL DEFAULT 0;

-- 2. One-time backfill: mark every withdrawal that was actually created via
--    the Add W&D admin flow (addWdModel.js sets is_add_wd=1 on INSERT for
--    all new rows going forward, so this only needs to run once for
--    historical data).
UPDATE tbl_withdrawal w
INNER JOIN tbl_transaction_history th ON th.withdrawal_id = w.id
SET w.is_add_wd = 1
WHERE th.d_w_id IS NOT NULL;
