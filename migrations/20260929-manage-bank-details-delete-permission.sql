-- New permission gating the Delete action on Admin Area > Manage Bank
-- Details (the backend route existed but was disabled and no delete UI
-- was wired up; both are now enabled).
--
-- Idempotent: only inserted if it doesn't already exist.

INSERT INTO tbl_permission (name)
SELECT 'manage_bank_details_delete'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'manage_bank_details_delete'
);
