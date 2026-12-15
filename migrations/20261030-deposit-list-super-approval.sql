-- Deposit List-only delegated Super Admin approval right.
-- Run once before deploying the backend that uses this right.

INSERT INTO tbl_permission (name)
SELECT 'deposit_list_super_approval'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'deposit_list_super_approval'
);

CREATE TABLE IF NOT EXISTS tbl_deposit_super_approval_grant (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id BIGINT NOT NULL,
  permission_id BIGINT NOT NULL,
  granted_by BIGINT NULL,
  granted_at DATETIME NOT NULL,
  revoked_by BIGINT NULL,
  revoked_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_deposit_super_grant_active (admin_id, permission_id, revoked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE tbl_deposit_approval
  ADD COLUMN IF NOT EXISTS authority_source VARCHAR(40) NULL AFTER role,
  ADD COLUMN IF NOT EXISTS delegated_grant_id BIGINT UNSIGNED NULL AFTER authority_source,
  ADD KEY IF NOT EXISTS idx_deposit_approval_authority (deposit_id, status, role, authority_source);

-- Historical rows predate delegated rights. Preserve their existing meaning.
UPDATE tbl_deposit_approval
SET authority_source = CASE
  WHEN role = 'super_admin' THEN 'real_super_admin'
  ELSE 'normal_admin'
END
WHERE authority_source IS NULL;
