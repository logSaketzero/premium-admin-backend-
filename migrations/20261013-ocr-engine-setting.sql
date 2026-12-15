-- Which OCR engine reads deposit screenshots, as chosen by a super admin in the
-- admin panel (Admin Area -> OCR Engine). This table is the ONLY place the choice
-- is stored: there is no OCR_ENGINE in any .env.
--
-- Single-row settings table (id is always 1), like tbl_website_on_off. The user
-- backend (webapis-gaming) reads it on every screenshot, so a change applies
-- immediately -- no restart.
--
-- The row is seeded with 'python', the engine that is active today, so the panel
-- always shows the engine that is really in use. (If the row or the table is ever
-- missing, the user backend falls back to 'python' as well.)
--
-- Run this on every database the admin panel and user backend share, BEFORE
-- using the OCR Engine page. Until it has run, the user backend uses 'python'
-- and the admin page reports that the table is missing.
CREATE TABLE IF NOT EXISTS tbl_ocr_setting (
  id TINYINT UNSIGNED NOT NULL,
  engine ENUM('python', 'google') NOT NULL,
  updated_by INT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- IGNORE: running this file again never overwrites a choice already made in the panel.
INSERT IGNORE INTO tbl_ocr_setting (id, engine, updated_by, updated_at)
VALUES (1, 'python', NULL, NOW());
