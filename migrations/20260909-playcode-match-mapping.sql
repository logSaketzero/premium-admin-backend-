SELECT playcode_match_id, COUNT(*) AS mapping_count
FROM tbl_upcoming_match
WHERE playcode_match_id IS NOT NULL
GROUP BY playcode_match_id
HAVING COUNT(*) > 1;

CREATE UNIQUE INDEX uq_upcoming_match_playcode_match_id
ON tbl_upcoming_match (playcode_match_id);
