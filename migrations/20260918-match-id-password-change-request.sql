-- Match ID Password Change Request feature — schema + permissions.
--
-- Idempotency:
--   - CREATE TABLE IF NOT EXISTS  → safe to re-run
--   - ALTER TABLE ADD COLUMN      → NOT idempotent on this MySQL version.
--                                   If re-running, drop the two ALTERs first
--                                   or check information_schema before.
--   - INSERT INTO tbl_permission  → NOT EXISTS guard, safe to re-run

/* ============================================================
 * 1. New table for the password-change requests
 * ============================================================ */

CREATE TABLE IF NOT EXISTS tbl_match_id_password_change_req (
    id                     INT AUTO_INCREMENT PRIMARY KEY,
    user_id                INT NOT NULL,
    site_id                INT NOT NULL,
    status                 ENUM('pending','completed') NOT NULL DEFAULT 'pending',
    requested_at           DATETIME NOT NULL,
    processed_at           DATETIME NULL,
    processed_by_admin_id  INT NULL,
    INDEX idx_status_requested (status, requested_at),
    INDEX idx_user (user_id),
    INDEX idx_site (site_id),
    INDEX idx_user_site_status (user_id, site_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

/* ============================================================
 * 2. Columns on tbl_user_match_ids for the "one-time NEW badge"
 *    - password_updated_at: set when admin approves a password change
 *    - password_seen_at:    updated by /mark-password-seen after the
 *                           user's browser renders the updated row
 *    Frontend shows badge iff
 *      password_updated_at IS NOT NULL
 *      AND (password_seen_at IS NULL OR password_seen_at < password_updated_at)
 * ============================================================ */

ALTER TABLE tbl_user_match_ids ADD COLUMN password_updated_at DATETIME NULL;
ALTER TABLE tbl_user_match_ids ADD COLUMN password_seen_at    DATETIME NULL;

/* ============================================================
 * 3. Permissions (idempotent NOT EXISTS pattern, mirrors
 *    20260914-add-dashboard-permissions.sql)
 *
 *    - password_change_request_access  → sidebar + route guard
 *    - password_change_request_listing → gate list fetch queries
 *    - password_change_request_approve → gate row-action processing
 * ============================================================ */

INSERT INTO tbl_permission (name)
SELECT * FROM (
    SELECT 'password_change_request_access'  AS name UNION ALL
    SELECT 'password_change_request_listing'          UNION ALL
    SELECT 'password_change_request_approve'
) t
WHERE NOT EXISTS (
    SELECT 1 FROM tbl_permission p WHERE p.name = t.name
);
