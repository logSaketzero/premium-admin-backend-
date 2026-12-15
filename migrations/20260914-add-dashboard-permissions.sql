-- Dashboard: new permission rows gating the Dashboard page and each of its
-- 8 cards + 2 charts (dashboard_access is the page-level master permission;
-- an admin with just one of the card/chart permissions below can still see
-- that one card without needing dashboard_access, see requirePermission.js).
--
-- Idempotent: each row is only inserted if a permission with that exact
-- name doesn't already exist, so this file is safe to re-run.

INSERT INTO tbl_permission (name)
SELECT x FROM (
  SELECT 'dashboard_access' AS x
  UNION ALL SELECT 'dashboard_total_deposit_access'
  UNION ALL SELECT 'dashboard_withdrawals_processed_access'
  UNION ALL SELECT 'dashboard_pending_withdrawals_access'
  UNION ALL SELECT 'dashboard_matches_access'
  UNION ALL SELECT 'dashboard_transfers_match_id_access'
  UNION ALL SELECT 'dashboard_add_wd_access'
  UNION ALL SELECT 'dashboard_coin_flip_access'
  UNION ALL SELECT 'dashboard_live_matches_access'
  UNION ALL SELECT 'dashboard_chart_deposit_withdrawal_access'
  UNION ALL SELECT 'dashboard_chart_match_id_access'
) t
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission p WHERE p.name = t.x
);
