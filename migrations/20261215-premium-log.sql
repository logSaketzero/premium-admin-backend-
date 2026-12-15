-- Premium log: one list of every member's join, promotion and demotion, with the admin and the reason.
-- 'joined' rows are written when a user arrives from Gaming Helper (Mark Premium); the admin who marked him
-- is a Gaming Helper admin, so his name is kept as text in admin_name.

ALTER TABLE tbl_premium_member
  ADD COLUMN marked_by VARCHAR(100) NULL AFTER previous_category;

ALTER TABLE tbl_premium_level_log
  MODIFY COLUMN action ENUM('joined','warn','unwarn','demote','promote') NOT NULL,
  ADD COLUMN admin_name VARCHAR(100) NULL AFTER admin_id,
  ADD KEY idx_premium_level_log_action (action, id);

-- Members who arrived before this log existed get their 'joined' row now.
INSERT INTO tbl_premium_level_log (user_id, action, from_level, to_level, admin_id, admin_name, note, created_at)
SELECT m.user_id, 'joined', 'premium', 'premium', NULL, NULL,
       CONCAT('Moved from Gaming Helper', IF(m.previous_category IS NULL, '', CONCAT(' (was ', m.previous_category, ')'))),
       COALESCE(m.activated_at, m.started_at, NOW())
  FROM tbl_premium_member m
 WHERE m.status = 'active'
   AND NOT EXISTS (SELECT 1 FROM tbl_premium_level_log l WHERE l.user_id = m.user_id AND l.action = 'joined');
