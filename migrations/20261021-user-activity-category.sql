-- Track Users (admin panel: User Management -> Track Users).
--
-- One row per NON-BLOCKED user holding the user's activity level over the last 90 days, computed from
-- tbl_bet (Live Betting, valid = status 1 and processing_flag 0) and tbl_coin_bet (Coin Flip). It is a SNAPSHOT:
-- the Track Users API rebuilds it (one INSERT ... SELECT, every 15 minutes at most, under a named lock), so the
-- dashboard counts and the Register User category filter read the same rows and always agree, and they do not
-- have to scan ~1M bets on every click.
--
-- Nothing else is stored: NEW users and the "registered but never played" group are worked out live from
-- tbl_registration / tbl_bet / tbl_coin_bet, and blocked users (tbl_registration.status = 0) have no row.
--
-- Run this on every database the admin panel uses BEFORE opening Track Users. Safe to run again.
-- Until it has run, Track Users and the category filter answer with a clear "run the migration" error and
-- everything else in the admin panel keeps working.
CREATE TABLE IF NOT EXISTS tbl_user_activity_category (
  user_id INT NOT NULL,
  activity_level ENUM('SUPER_ACTIVE', 'ACTIVE', 'PASSIVE', 'INACTIVE') NOT NULL,
  bets_90d INT NOT NULL DEFAULT 0,
  bets_30d INT NOT NULL DEFAULT 0,
  full_weeks TINYINT NOT NULL DEFAULT 0,
  last_bet DATETIME NULL,
  computed_at DATETIME NOT NULL,
  PRIMARY KEY (user_id),
  KEY idx_uac_level (activity_level),
  KEY idx_uac_computed (computed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
