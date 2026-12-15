-- Phase 1 of the CI3-to-Node cron migration (see architecture discussion):
-- a shared history table every ported cron job writes to, so job runs are
-- observable without grepping server logs. One row per invocation.
--
-- status:
--   running         -- row inserted at start, not yet finished (a row stuck
--                       in this state past its usual duration means the
--                       process died mid-run without reaching the finally
--                       block, e.g. killed -9)
--   success / failed
--   skipped_locked  -- GET_LOCK found the job already running elsewhere and
--                       this invocation exited immediately without doing
--                       any work (the duplicate-execution guard firing)
--
-- "Last successful/failed execution" is intentionally NOT a stored column --
-- it's MAX(started_at) WHERE job_name = ? AND status = 'success' (or
-- 'failed'), computed on read so there's no denormalized state to keep in
-- sync.
--
-- source_system exists only for the migration window itself, to tell a
-- Node-side shadow/dry-run row apart from a real cutover run while both
-- systems' schedules briefly coexist for a given job.
CREATE TABLE tbl_cron_job_run (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  job_name VARCHAR(100) NOT NULL,
  started_at DATETIME NOT NULL,
  ended_at DATETIME NULL,
  duration_ms INT UNSIGNED NULL,
  status ENUM('running', 'success', 'failed', 'skipped_locked') NOT NULL DEFAULT 'running',
  records_processed INT UNSIGNED NULL,
  error_message TEXT NULL,
  retry_count INT UNSIGNED NOT NULL DEFAULT 0,
  source_system ENUM('ci3', 'node') NOT NULL DEFAULT 'node',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  INDEX idx_job_name_started (job_name, started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
