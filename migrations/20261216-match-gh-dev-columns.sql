-- Make the tables that a user's move copies match the Gaming Helper DEV database (checked 16 Dec 2026).
-- Gaming Helper dev has 5 newer columns that the Premium copy (made from live) did not have, and 2 columns that
-- may be empty there but not here. Without this, Mark Premium fails at the "rows" step.
-- Safe to run more than once.

-- 1. Columns Premium may now leave empty (Gaming Helper dev allows NULL). Defaults stay as they were.
ALTER TABLE tbl_registration MODIFY auth_provider VARCHAR(20) NULL DEFAULT 'local';
ALTER TABLE tbl_bet MODIFY processing_flag TINYINT(1) NULL DEFAULT 0;

-- 2. Newer Gaming Helper columns (same type as Gaming Helper dev).
SET @s = IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_user_account' AND COLUMN_NAME = 'primary_allowed_at') = 0,
  'ALTER TABLE tbl_user_account ADD COLUMN primary_allowed_at DATETIME NULL', 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_user_account' AND COLUMN_NAME = 'primary_unlocked_by') = 0,
  'ALTER TABLE tbl_user_account ADD COLUMN primary_unlocked_by INT(11) NULL', 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_withdrawal' AND COLUMN_NAME = 'payout_nature') = 0,
  'ALTER TABLE tbl_withdrawal ADD COLUMN payout_nature ENUM(''cycle'',''direct'') NULL', 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_with_dep' AND COLUMN_NAME = 'bank_nature') = 0,
  'ALTER TABLE tbl_with_dep ADD COLUMN bank_nature ENUM(''cycle'',''direct'') NULL', 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = IF((SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tbl_upcoming_match_coinflip' AND COLUMN_NAME = 'winner_generated') = 0,
  'ALTER TABLE tbl_upcoming_match_coinflip ADD COLUMN winner_generated TINYINT(4) NULL DEFAULT 0', 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
