-- Support tickets: remember WHO closed a ticket (admin panel: Manage Tickets).
--
-- tbl_support_ticket.status is SET('Open','Processing','Close') and cannot say who closed a ticket, so two
-- new columns hold it:
--   closed_by           'user'  - the player closed it from the site (Gaming-Helper -> Tickets -> close, user API)
--                       'admin' - an admin closed it from the panel (Close or Delete button, admin API)
--                       NULL    - closed before this column existed (nothing recorded, so the panel shows no
--                                 "closed by" text)
--   closed_by_admin_id  tbl_admin.id of the admin who closed it (only set when closed_by = 'admin'; NULL for
--                       tickets closed by an admin before this column existed, the panel then says "an admin")
-- Both are written on every row of the ticket together with status = 'Close'; the panel reads the latest row.
--
-- Run this on every database the user API and the admin API use. Safe to run again, and safe to run when the
-- first version of this file (closed_by only) was already run: each ALTER is skipped when its column is already
-- there (written with prepared statements because ADD COLUMN IF NOT EXISTS is not available on every
-- MySQL/MariaDB version used here).
-- Until it has run, closing tickets and the Manage Tickets page keep working exactly as before; the panel
-- just does not show who closed a ticket. The APIs notice a new column within a minute of it being added.

-- 1. closed_by
SET @has_closed_by := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'tbl_support_ticket'
    AND COLUMN_NAME = 'closed_by'
);

SET @ddl := IF(
  @has_closed_by = 0,
  'ALTER TABLE tbl_support_ticket ADD COLUMN closed_by ENUM(''user'',''admin'') NULL DEFAULT NULL AFTER status',
  'SELECT ''tbl_support_ticket.closed_by already exists'' AS note'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. closed_by_admin_id
SET @has_closed_by_admin_id := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'tbl_support_ticket'
    AND COLUMN_NAME = 'closed_by_admin_id'
);

SET @ddl := IF(
  @has_closed_by_admin_id = 0,
  'ALTER TABLE tbl_support_ticket ADD COLUMN closed_by_admin_id INT NULL DEFAULT NULL AFTER closed_by',
  'SELECT ''tbl_support_ticket.closed_by_admin_id already exists'' AS note'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
