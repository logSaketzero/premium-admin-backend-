require("dotenv").config();
const mysql = require("mysql2/promise");
const { getISTTime } = require("../../utils/timeHelper");

// Every ported cron job is invoked as its own one-shot `node` process by
// aaPanel's cron, deliberately kept OUTSIDE app.js's cluster of API workers
// (see architecture discussion) -- so locking here only has to protect a job
// against an overlapping run of ITSELF, never against the API.
//
// GET_LOCK/RELEASE_LOCK are scoped to the MySQL *connection* that calls them,
// so the one connection opened per run is held open for the run's entire
// lifetime (same pattern CI3's own archiveAllTransactionHistoryCron.php
// already uses correctly -- unlike cronArchiveTransactions.php, which used a
// different lock name and raced against it).
const LOCK_NAMESPACE = "cron_job:";
const LOCK_WAIT_SECONDS = 0; // fail fast: a job still running means skip this invocation, not queue behind it

function openConnection() {
  return mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "gaming_rewamp",
    dateStrings: true,
    connectTimeout: 10000,
  });
}

/*
| runCronJob(jobName, work)
|
| work: async (connection) => recordsProcessed (number, or undefined/null if
| not applicable to that job) -- receives the SAME connection the lock is
| held on, so the job body can reuse it instead of opening its own.
|
| Writes exactly one tbl_cron_job_run row per invocation (or none, if even
| acquiring the lock/opening the connection fails -- that failure goes to
| stderr and a nonzero exit code instead, since there's no connection left to
| log into at that point).
*/
async function runCronJob(jobName, work) {
  const connection = await openConnection();
  const lockName = `${LOCK_NAMESPACE}${jobName}`;

  try {
    const [[{ acquired }]] = await connection.query(
      "SELECT GET_LOCK(?, ?) AS acquired",
      [lockName, LOCK_WAIT_SECONDS]
    );

    if (Number(acquired) !== 1) {
      const now = getISTTime();
      console.warn(`[${jobName}] already running elsewhere -- skipping this invocation`);
      await connection.execute(
        `INSERT INTO tbl_cron_job_run
           (job_name, started_at, ended_at, duration_ms, status, source_system, created_at)
         VALUES (?, ?, ?, 0, 'skipped_locked', 'node', ?)`,
        [jobName, now, now, now]
      );
      return;
    }

    const startedAt = getISTTime();
    const startedAtMs = Date.now();
    const [inserted] = await connection.execute(
      `INSERT INTO tbl_cron_job_run
         (job_name, started_at, status, source_system, created_at)
       VALUES (?, ?, 'running', 'node', ?)`,
      [jobName, startedAt, startedAt]
    );
    const runId = inserted.insertId;

    try {
      const recordsProcessed = await work(connection);
      await connection.execute(
        `UPDATE tbl_cron_job_run
            SET ended_at = ?, duration_ms = ?, status = 'success', records_processed = ?
          WHERE id = ?`,
        [getISTTime(), Date.now() - startedAtMs, recordsProcessed ?? null, runId]
      );
      console.log(`[${jobName}] completed in ${Date.now() - startedAtMs}ms`);
    } catch (error) {
      await connection.execute(
        `UPDATE tbl_cron_job_run
            SET ended_at = ?, duration_ms = ?, status = 'failed', error_message = ?
          WHERE id = ?`,
        [getISTTime(), Date.now() - startedAtMs, String(error?.message || error).slice(0, 2000), runId]
      );
      throw error;
    }
  } finally {
    try {
      await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
    } finally {
      await connection.end();
    }
  }
}

module.exports = { runCronJob };
