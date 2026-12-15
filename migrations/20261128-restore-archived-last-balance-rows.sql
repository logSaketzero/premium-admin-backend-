-- Restore the wallet balance of users whose newest transaction row was archived by the 6-month archive job.
--
-- Why: a balance is the total_amount of the user's newest row in tbl_transaction_history. The old job moved
-- that row to tbl_archive_trans_his too, so the app showed 0 (example: user 16065 had 10.80 on 27 Apr 2026).
-- The job now keeps each user's newest row (cron-jobs/jobs/archive-old-transaction-history.js).
--
-- Run on the DATABASE OF THE ADMIN/USER API (production: gaminvdb). Take a backup first. Do steps in order and
-- stop after step 1 until the list has been looked at.

-- STEP 1 (read only): users who have no row left in the live table, with the balance of their last archived row.
SELECT a.user_id, a.trans_id, a.transaction_date, a.t_status, a.total_amount AS balance_to_restore
FROM tbl_archive_trans_his a
JOIN (SELECT user_id, MAX(trans_id) AS last_id FROM tbl_archive_trans_his WHERE user_id IS NOT NULL GROUP BY user_id) m
  ON m.user_id = a.user_id AND m.last_id = a.trans_id
WHERE a.total_amount > 0
  AND NOT EXISTS (SELECT 1 FROM tbl_transaction_history t WHERE t.user_id = a.user_id)
ORDER BY a.total_amount DESC;

-- STEP 2 (read only): the live table's column list, for step 3.
--   SELECT GROUP_CONCAT(CONCAT('`', COLUMN_NAME, '`') ORDER BY ORDINAL_POSITION)
--   FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_transaction_history';

-- STEP 3 (changes data): move those rows back, same trans_id, so history and balance stay exactly as they were.
-- Replace <COLUMNS> with the list from step 2 (the archive table has the same columns). Run all of it together.
--
-- START TRANSACTION;
--
-- CREATE TEMPORARY TABLE tmp_restore_ids AS
-- SELECT a.trans_id
-- FROM tbl_archive_trans_his a
-- JOIN (SELECT user_id, MAX(trans_id) AS last_id FROM tbl_archive_trans_his WHERE user_id IS NOT NULL GROUP BY user_id) m
--   ON m.user_id = a.user_id AND m.last_id = a.trans_id
-- WHERE a.total_amount > 0
--   AND NOT EXISTS (SELECT 1 FROM tbl_transaction_history t WHERE t.user_id = a.user_id);
--
-- INSERT INTO tbl_transaction_history (<COLUMNS>)
-- SELECT <COLUMNS> FROM tbl_archive_trans_his WHERE trans_id IN (SELECT trans_id FROM tmp_restore_ids);
--
-- -- the two numbers must be equal, and equal to the rows in step 1, before you commit
-- -- (a temporary table can be used only once per statement in MySQL, so these are two statements)
-- SELECT COUNT(*) AS to_restore FROM tmp_restore_ids;
-- SELECT COUNT(*) AS now_live FROM tbl_transaction_history h JOIN tmp_restore_ids r ON r.trans_id = h.trans_id;
--
-- DELETE FROM tbl_archive_trans_his WHERE trans_id IN (SELECT trans_id FROM tmp_restore_ids);
--
-- COMMIT;   -- or ROLLBACK; if the numbers above differ
--
-- STEP 4 (read only): check one user, for example 16065 should now show 10.80.
--   SELECT total_amount FROM tbl_transaction_history WHERE user_id = 16065 ORDER BY trans_id DESC LIMIT 1;
