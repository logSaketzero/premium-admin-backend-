-- Premium: match the live Gaming Helper database structure (live dump of 16 Dec 2026).
-- Adds the tables and columns the Premium code already uses, live's default values, and live's indexes.
-- Safe to run more than once: every step checks first. Premium-only tables and columns are left alone.

-- tbl_rights.updated_at has an old zero-date default, which strict mode refuses on any change to that table.
-- Relax that check for this session only; restored at the end.
SET @old_sql_mode = @@SESSION.sql_mode;
SET SESSION sql_mode = REPLACE(REPLACE(@@SESSION.sql_mode, 'NO_ZERO_IN_DATE', ''), 'NO_ZERO_DATE', '');

-- 1. Tables that exist on live (and are used by the Premium code) but were missing in Premium
CREATE TABLE IF NOT EXISTS `cron_locks` (
  `name` varchar(50) NOT NULL,
  `locked_at` datetime DEFAULT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;

CREATE TABLE IF NOT EXISTS `tbl_bank_ranges` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `min_amount` decimal(10,2) NOT NULL,
  `max_amount` decimal(10,2) NOT NULL,
  `status` tinyint(4) DEFAULT 1 COMMENT '0=>Disable,1=>Enable',
  `universal_group_active` tinyint(1) NOT NULL DEFAULT 0,
  `universal_group_active_date` date DEFAULT NULL,
  `deleted` tinyint(1) NOT NULL DEFAULT 0 COMMENT '0=>Not Deleted,1=>Deleted',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;

CREATE TABLE IF NOT EXISTS `tbl_bank_groups` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `range_id` int(11) NOT NULL,
  `group_name` varchar(100) DEFAULT NULL,
  `priority` int(11) NOT NULL COMMENT '0 = Universal Group',
  `max_daily_amount` decimal(12,2) DEFAULT NULL,
  `consumed_amount` decimal(12,2) DEFAULT 0.00,
  `total_accounts_limit` int(11) DEFAULT NULL,
  `is_active` tinyint(4) DEFAULT 1,
  `is_universal` tinyint(4) DEFAULT NULL,
  `last_activated_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `range_id` (`range_id`),
  CONSTRAINT `tbl_bank_groups_ibfk_1` FOREIGN KEY (`range_id`) REFERENCES `tbl_bank_ranges` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;

CREATE TABLE IF NOT EXISTS `tbl_bank_group_accounts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `group_id` int(11) NOT NULL,
  `range_id` int(11) NOT NULL,
  `bank_id` int(11) NOT NULL,
  `is_chosen` tinyint(1) NOT NULL DEFAULT 0 COMMENT '0=>Not Chosen,1=>Chosen',
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `group_id` (`group_id`),
  KEY `idx_range_bank` (`range_id`,`bank_id`),
  CONSTRAINT `tbl_bank_group_accounts_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `tbl_bank_groups` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;

CREATE TABLE IF NOT EXISTS `tbl_deposit_ai_analysis` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `deposit_list_id` bigint(20) DEFAULT NULL,
  `request_id` varchar(100) DEFAULT NULL,
  `image_name` varchar(255) DEFAULT NULL,
  `amount` decimal(15,2) DEFAULT NULL,
  `transaction_id` varchar(100) DEFAULT NULL,
  `utr` varchar(100) DEFAULT NULL,
  `payment_reference_ids` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `transaction_date` date DEFAULT NULL,
  `transaction_time` varchar(50) DEFAULT NULL,
  `transaction_status` varchar(50) DEFAULT NULL,
  `receiver_name` varchar(255) DEFAULT NULL,
  `payment_app` varchar(100) DEFAULT NULL,
  `bank_name` varchar(255) DEFAULT NULL,
  `template_name` varchar(100) DEFAULT NULL,
  `confidence_score` decimal(5,2) DEFAULT NULL,
  `quality` varchar(50) DEFAULT NULL,
  `fraud_score` int(11) DEFAULT NULL,
  `fraud_flags` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `is_suspicious` tinyint(1) DEFAULT NULL,
  `review_required` tinyint(1) DEFAULT NULL,
  `review_reasons` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `nearest_similarity` decimal(5,4) DEFAULT NULL,
  `vector_template_hint` varchar(100) DEFAULT NULL,
  `ocr_text` longtext DEFAULT NULL,
  `full_response` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_transaction_id` (`transaction_id`),
  KEY `idx_utr` (`utr`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tbl_fraud_bank_detail` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `fraud_type` enum('upi','account') NOT NULL,
  `value` varchar(100) NOT NULL,
  `value_key` varchar(100) NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `added_by` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_fraud_type_key` (`fraud_type`,`value_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `tbl_ticket_event` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `message_id` int(11) DEFAULT NULL COMMENT 'tbl_support_ticket.id of the message (the row may be deleted later)',
  `token_no` varchar(50) NOT NULL,
  `event_type` enum('created','user_reply','admin_reply') NOT NULL,
  `user_id` bigint(20) DEFAULT NULL,
  `admin_id` int(11) DEFAULT NULL,
  `event_at` datetime NOT NULL,
  `approx` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ticket_event_message` (`message_id`),
  KEY `idx_ticket_event_at` (`event_at`),
  KEY `idx_ticket_event_token` (`token_no`,`event_at`),
  KEY `idx_ticket_event_admin` (`admin_id`,`event_at`),
  KEY `idx_ticket_event_type` (`event_type`,`event_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 2. Missing columns
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'otp_verified' AND column_name = 'created_at') = 0,
  'ALTER TABLE `otp_verified` ADD COLUMN `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_bank_details' AND column_name = 'is_assigned') = 0,
  'ALTER TABLE `tbl_bank_details` ADD COLUMN `is_assigned` TINYINT(4) NOT NULL DEFAULT 0', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_rights' AND column_name = 'bank_group_manager') = 0,
  'ALTER TABLE `tbl_rights` ADD COLUMN `bank_group_manager` TINYINT(1) NOT NULL DEFAULT 0', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_rights' AND column_name = 'pending_deposits_withdrawal') = 0,
  'ALTER TABLE `tbl_rights` ADD COLUMN `pending_deposits_withdrawal` TINYINT(4) NULL DEFAULT NULL', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
-- tbl_coinflip_logs: live calls the column "query"; Premium had "sql_query", so the Coin Flip log could not be written
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_coinflip_logs' AND column_name = 'sql_query') = 1
         AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_coinflip_logs' AND column_name = 'query') = 0,
  'ALTER TABLE `tbl_coinflip_logs` CHANGE `sql_query` `query` VARCHAR(2511) NULL DEFAULT NULL', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'tbl_coinflip_logs' AND column_name = 'query') = 0,
  'ALTER TABLE `tbl_coinflip_logs` ADD COLUMN `query` VARCHAR(2511) NULL DEFAULT NULL', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- 3. Default values as on live
-- A new bet starts as "processing" (1) and is set to 0 when done; Premium started it at 0.
ALTER TABLE tbl_bet MODIFY processing_flag TINYINT(1) NULL DEFAULT 1;
ALTER TABLE tbl_deposit_approval MODIFY role ENUM('admin','super_admin') NOT NULL DEFAULT 'admin';
ALTER TABLE tbl_deposit_approval MODIFY approved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 4. Indexes that live has (speed, and one duplicate-deposit guard)
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'otp_verified' AND index_name = 'idx_otp_user_purpose') = 0,
  'ALTER TABLE `otp_verified` ADD KEY `idx_otp_user_purpose` (`user_id`, `purpose`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_bet' AND index_name = 'idx_bet_date') = 0,
  'ALTER TABLE `tbl_bet` ADD KEY `idx_bet_date` (`bet_date`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_bet' AND index_name = 'idx_bet_match_id') = 0,
  'ALTER TABLE `tbl_bet` ADD KEY `idx_bet_match_id` (`match_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_demo_sites' AND index_name = 'idx_sites_id') = 0,
  'ALTER TABLE `tbl_demo_sites` ADD KEY `idx_sites_id` (`id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_approval' AND index_name = 'idx_deposit_id') = 0,
  'ALTER TABLE `tbl_deposit_approval` ADD KEY `idx_deposit_id` (`deposit_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_approval' AND index_name = 'idx_role') = 0,
  'ALTER TABLE `tbl_deposit_approval` ADD KEY `idx_role` (`role`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_approval' AND index_name = 'idx_status') = 0,
  'ALTER TABLE `tbl_deposit_approval` ADD KEY `idx_status` (`status`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_list' AND index_name = 'approved_date') = 0,
  'ALTER TABLE `tbl_deposit_list` ADD KEY `approved_date` (`approved_date`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_list' AND index_name = 'idx_dashboard_fake_approved') = 0,
  'ALTER TABLE `tbl_deposit_list` ADD KEY `idx_dashboard_fake_approved` (`fake_deposit`, `approved_date`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_list' AND index_name = 'idx_dl_id') = 0,
  'ALTER TABLE `tbl_deposit_list` ADD KEY `idx_dl_id` (`id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_deposit_list' AND index_name = 'uk_deposit_id') = 0,
  'ALTER TABLE `tbl_deposit_list` ADD UNIQUE KEY `uk_deposit_id` (`deposit_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_fast_withdrawal' AND index_name = 'admin_id') = 0,
  'ALTER TABLE `tbl_fast_withdrawal` ADD KEY `admin_id` (`admin_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_fast_withdrawal' AND index_name = 'status') = 0,
  'ALTER TABLE `tbl_fast_withdrawal` ADD KEY `status` (`status`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_registration' AND index_name = 'idx_last_name') = 0,
  'ALTER TABLE `tbl_registration` ADD KEY `idx_last_name` (`last_name`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_registration' AND index_name = 'idx_phone') = 0,
  'ALTER TABLE `tbl_registration` ADD KEY `idx_phone` (`phone`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_registration' AND index_name = 'idx_users_id') = 0,
  'ALTER TABLE `tbl_registration` ADD KEY `idx_users_id` (`id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_rights' AND index_name = 'user_id') = 0,
  'ALTER TABLE `tbl_rights` ADD KEY `user_id` (`user_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_support_chats' AND index_name = 'idx_sc_admin') = 0,
  'ALTER TABLE `tbl_support_chats` ADD KEY `idx_sc_admin` (`admin_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_support_chats' AND index_name = 'idx_sc_user_created') = 0,
  'ALTER TABLE `tbl_support_chats` ADD KEY `idx_sc_user_created` (`user_id`, `created_at`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_support_ticket' AND index_name = 'read_msg') = 0,
  'ALTER TABLE `tbl_support_ticket` ADD KEY `read_msg` (`read_msg`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_transfer_requests' AND index_name = 'idx_tr_id') = 0,
  'ALTER TABLE `tbl_transfer_requests` ADD KEY `idx_tr_id` (`id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_transfer_requests' AND index_name = 'idx_tr_user_site') = 0,
  'ALTER TABLE `tbl_transfer_requests` ADD KEY `idx_tr_user_site` (`user_id`, `site_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_user_match_ids' AND index_name = 'idx_umi_matchreq') = 0,
  'ALTER TABLE `tbl_user_match_ids` ADD KEY `idx_umi_matchreq` (`match_id_req_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_user_match_ids' AND index_name = 'idx_umi_user_site') = 0,
  'ALTER TABLE `tbl_user_match_ids` ADD KEY `idx_umi_user_site` (`user_id`, `site_id`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_withdrawal' AND index_name = 'idx_dashboard_status_modified') = 0,
  'ALTER TABLE `tbl_withdrawal` ADD KEY `idx_dashboard_status_modified` (`status`, `modified`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_withdrawal' AND index_name = 'idx_dashboard_status_wdate') = 0,
  'ALTER TABLE `tbl_withdrawal` ADD KEY `idx_dashboard_status_wdate` (`status`, `withdrawal_date`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_withdrawal' AND index_name = 'status') = 0,
  'ALTER TABLE `tbl_withdrawal` ADD KEY `status` (`status`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_withdrawal' AND index_name = 'withdrawal_amount') = 0,
  'ALTER TABLE `tbl_withdrawal` ADD KEY `withdrawal_amount` (`withdrawal_amount`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_withdrawal' AND index_name = 'withdrawal_date') = 0,
  'ALTER TABLE `tbl_withdrawal` ADD KEY `withdrawal_date` (`withdrawal_date`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IF((SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'tbl_with_dep' AND index_name = 'idx_dashboard_method_type_date') = 0,
  'ALTER TABLE `tbl_with_dep` ADD KEY `idx_dashboard_method_type_date` (`method`, `trans_type`, `created_date`)', 'DO 0');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET SESSION sql_mode = @old_sql_mode;
