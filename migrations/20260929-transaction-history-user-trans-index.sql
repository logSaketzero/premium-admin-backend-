-- The "latest balance for user" lookup pattern used throughout withdrawal
-- processing (transferWithdrawal, wallet_balance subqueries, etc.):
--   SELECT total_amount FROM tbl_transaction_history
--   WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1
-- only had a single-column index on user_id, so MySQL fetches all of that
-- user's rows and filesorts them by trans_id before taking the top 1
-- (confirmed via EXPLAIN: "Using where; Using filesort"). A composite index
-- lets it read the last matching row directly in index order, with no sort
-- step, regardless of how many transactions that user has.

ALTER TABLE tbl_transaction_history ADD INDEX idx_user_trans (user_id, trans_id);
