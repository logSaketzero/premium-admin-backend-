-- Premium welcome screen: shown once per member, on any device. NULL = not seen yet.
-- Safe to run more than once.
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_premium_member' AND column_name = 'welcome_seen_at') = 0,
  'ALTER TABLE `tbl_premium_member` ADD COLUMN `welcome_seen_at` DATETIME NULL DEFAULT NULL', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
