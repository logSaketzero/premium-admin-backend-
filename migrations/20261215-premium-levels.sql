-- Premium levels: Premium -> Premium Lite -> Superactive, changed by hand in the admin panel.
-- Run ONCE per environment, after 20261214-premium-member.sql.
-- Premium-only tables: none of the tables moved from Gaming Helper is changed (the move needs identical columns).

-- The member's level and the month he was warned about (YYYY-MM, calendar month).
ALTER TABLE tbl_premium_member
  ADD COLUMN level ENUM('premium','lite','superactive') NOT NULL DEFAULT 'premium',
  ADD COLUMN warning_month CHAR(7) NULL,
  ADD COLUMN warned_at DATETIME NULL,
  ADD COLUMN warned_by INT NULL,
  ADD COLUMN level_changed_at DATETIME NULL,
  ADD KEY idx_premium_member_level (level);

-- Every warning, demotion and promotion, with the month's totals at that moment.
CREATE TABLE IF NOT EXISTS tbl_premium_level_log (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  action ENUM('warn','unwarn','demote','promote') NOT NULL,
  from_level ENUM('premium','lite','superactive') NOT NULL,
  to_level ENUM('premium','lite','superactive') NOT NULL,
  month CHAR(7) NULL,
  deposit_total DECIMAL(12,2) NULL,
  bet_total DECIMAL(12,2) NULL,
  deposit_target DECIMAL(12,2) NULL,
  bet_target DECIMAL(12,2) NULL,
  admin_id INT NULL,
  note VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_premium_level_log_user (user_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Targets and limits (amounts in rupees). A withdrawal limit of 0 means no limit.
CREATE TABLE IF NOT EXISTS tbl_premium_setting (
  name VARCHAR(50) NOT NULL,
  value VARCHAR(50) NOT NULL,
  updated_at DATETIME NULL,
  updated_by INT NULL,
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO tbl_premium_setting (name, value) VALUES
  ('deposit_target', '10000'),
  ('bet_target', '25000'),
  ('withdrawal_limit_normal', '50000'),
  ('withdrawal_limit_benefit', '200000');

-- Benefits and which level has them (demo set until the client decides the real ones).
CREATE TABLE IF NOT EXISTS tbl_premium_benefit (
  code VARCHAR(40) NOT NULL,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL,
  premium TINYINT(1) NOT NULL DEFAULT 1,
  lite TINYINT(1) NOT NULL DEFAULT 0,
  superactive TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO tbl_premium_benefit (code, name, description, premium, lite, superactive, sort_order) VALUES
  ('premium_badge', 'Premium badge', 'A Premium badge next to your name.', 1, 1, 0, 1),
  ('priority_support', 'Priority support', 'Your support tickets are marked Priority for the support team.', 1, 1, 0, 2),
  ('higher_withdrawal_limit', 'Higher withdrawal limit', 'A higher limit for each withdrawal request.', 1, 0, 0, 3),
  ('premium_bonus', 'Premium bonus page', 'Access to the Premium bonus offers page.', 1, 0, 0, 4);

-- Tickets opened by a user who had Priority support at that moment (one row per ticket).
CREATE TABLE IF NOT EXISTS tbl_premium_priority_ticket (
  token_no VARCHAR(50) NOT NULL,
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (token_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Right for the Premium Members page. Super admins always have it.
INSERT INTO tbl_permission (name)
SELECT 'premium_members_access'
WHERE NOT EXISTS (SELECT 1 FROM tbl_permission WHERE name = 'premium_members_access');
