-- Premium Gaming Helper: users who arrive from Gaming Helper. Run once per environment, BEFORE the first user is
-- moved and before the first Coin Flip round or admin entry is made here.

-- One row per member. Only an 'active' member can log in and use the site.
CREATE TABLE IF NOT EXISTS tbl_premium_member (
  user_id INT NOT NULL,
  move_id CHAR(36) NOT NULL,
  status ENUM('receiving','active','aborted') NOT NULL DEFAULT 'receiving',
  previous_category VARCHAR(20) NULL,
  rows_moved INT NOT NULL DEFAULT 0,
  files_moved INT NOT NULL DEFAULT 0,
  files_missing INT NOT NULL DEFAULT 0,
  started_at DATETIME NOT NULL,
  activated_at DATETIME NULL,
  PRIMARY KEY (user_id),
  KEY idx_premium_member_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Login codes sent by SMS. Only a keyed hash of the code is stored.
CREATE TABLE IF NOT EXISTS tbl_premium_login_code (
  id BIGINT NOT NULL AUTO_INCREMENT,
  challenge_hash CHAR(64) NOT NULL,
  user_id INT NOT NULL,
  code_hash CHAR(64) NOT NULL,
  attempts TINYINT NOT NULL DEFAULT 0,
  ip_address VARCHAR(45) NULL,
  browser VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_premium_login_challenge (challenge_hash),
  KEY idx_premium_login_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Moved rows keep their Gaming Helper ids. Premium's own new rows start at 1,000,000,000, so the two never clash.
ALTER TABLE tbl_registration AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_transaction_history AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_archive_trans_his AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_transaction_request AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_with_dep AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_deposit_list AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_deposit_log AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_withdrawal AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_user_account AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_bet AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_coin_bet AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_report AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_coin_report AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_limbo AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_prediction AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_bonus AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_bonus_history AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_trans_bonus_his AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_match_id_reqs AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_user_match_ids AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_transfer_requests AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_match_id_password_change_req AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_support_ticket AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_support_chats AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_notification_user AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_deposit_approval AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_withdrawal_approval AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_upcoming_match AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_winner AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_upcoming_match_coinflip AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_coin_winner AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_team AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_demo_sites AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_notification AUTO_INCREMENT = 1000000000;
ALTER TABLE tbl_referral_history AUTO_INCREMENT = 1000000000;
