CREATE TABLE IF NOT EXISTS tbl_playcode_sync_map (
  entity_type ENUM('team', 'match') NOT NULL,
  playcode_id BIGINT UNSIGNED NOT NULL,
  gaming_helper_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (entity_type, playcode_id),
  UNIQUE KEY uq_playcode_sync_target (entity_type, gaming_helper_id)
) ENGINE=InnoDB;

INSERT INTO tbl_playcode_sync_map (entity_type, playcode_id, gaming_helper_id)
SELECT 'team', playcode_team_id, id
FROM tbl_team
WHERE playcode_team_id IS NOT NULL
ON DUPLICATE KEY UPDATE gaming_helper_id = VALUES(gaming_helper_id);

INSERT INTO tbl_playcode_sync_map (entity_type, playcode_id, gaming_helper_id)
SELECT 'match', m.playcode_match_id, m.id
FROM tbl_upcoming_match AS m
INNER JOIN (
  SELECT playcode_match_id
  FROM tbl_upcoming_match
  WHERE playcode_match_id IS NOT NULL
  GROUP BY playcode_match_id
  HAVING COUNT(*) = 1
) AS unique_matches ON unique_matches.playcode_match_id = m.playcode_match_id
ON DUPLICATE KEY UPDATE gaming_helper_id = VALUES(gaming_helper_id);
