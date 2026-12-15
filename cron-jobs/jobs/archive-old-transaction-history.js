require("dotenv").config();
const { runCronJob } = require("../lib/cronJobRunner");
const { istNow } = require("../../utils/timeHelper");

// Node port of CI3's archiveAllTransactionHistoryCron.php -- the one CI3
// cron script that already got this right: batched, transactional,
// verifies the archive copy before deleting the source, and takes its own
// lock. (cronArchiveTransactions.php, the competing duplicate of this job,
// is intentionally NOT ported -- dropped per the migration scope decision.)
//
// The lock here is handled by the shared runCronJob wrapper (fail-fast,
// keyed by job name) rather than a second, separate GET_LOCK call -- CI3's
// own lock and this wrapper's lock serve the identical purpose of refusing
// an overlapping run of this job, so only one is needed. Same batch size,
// same 6-month cutoff, same column-list introspection, same verify-before-
// delete sequence -- no logic change.
const SOURCE_TABLE = "tbl_transaction_history";
const ARCHIVE_TABLE = "tbl_archive_trans_his";
const BATCH_SIZE = 500;
const RETENTION_MONTHS = 6;

async function fetchColumns(connection, tableName) {
  const [rows] = await connection.query(`SHOW COLUMNS FROM \`${tableName}\``);
  return rows.map((row) => row.Field);
}

function validateArchiveSchema(sourceColumns, archiveColumns) {
  const archiveSet = new Set(archiveColumns);
  const missing = sourceColumns.filter((column) => !archiveSet.has(column));
  if (missing.length > 0) {
    throw new Error(`Archive table is missing columns: ${missing.join(", ")}`);
  }
  if (!sourceColumns.includes("trans_id")) {
    throw new Error("Source table must contain trans_id column.");
  }
  if (!sourceColumns.includes("transaction_date")) {
    throw new Error("Source table must contain transaction_date column.");
  }
}

// A user's wallet balance is not stored anywhere else: every balance read takes the total_amount of
// the user's newest row in tbl_transaction_history. So the newest row of each user must never be
// archived, however old it is, or that user's balance reads as 0 (a user inactive for 6 months with
// money on the wallet lost it from the app this way). The user_id, trans_id index
// (idx_user_trans) makes the NOT-newest check cheap.
const SELECT_ARCHIVABLE_IDS_SQL = `SELECT t.trans_id FROM \`${SOURCE_TABLE}\` t
        WHERE t.transaction_date < ?
          AND (t.user_id IS NULL
               OR EXISTS (SELECT 1 FROM \`${SOURCE_TABLE}\` n
                           WHERE n.user_id = t.user_id AND n.trans_id > t.trans_id))
        ORDER BY t.trans_id ASC
        LIMIT ?
        FOR UPDATE`;

async function archiveOneBatch(connection, cutoffDate, columnList) {
  await connection.beginTransaction();
  try {
    const [idRows] = await connection.query(SELECT_ARCHIVABLE_IDS_SQL, [cutoffDate, BATCH_SIZE]);
    const ids = idRows.map((row) => row.trans_id);

    if (ids.length === 0) {
      await connection.commit();
      return 0;
    }

    const columnSql = columnList.map((column) => `\`${column}\``).join(", ");
    const placeholders = ids.map(() => "?").join(",");

    const [insertResult] = await connection.query(
      `INSERT INTO \`${ARCHIVE_TABLE}\` (${columnSql})
       SELECT ${columnSql} FROM \`${SOURCE_TABLE}\` WHERE trans_id IN (${placeholders})`,
      ids
    );
    if (insertResult.affectedRows !== ids.length) {
      throw new Error(`Inserted row count mismatch. Expected ${ids.length}, got ${insertResult.affectedRows}`);
    }

    const [[{ copied_count: copiedCount }]] = await connection.query(
      `SELECT COUNT(*) AS copied_count FROM \`${ARCHIVE_TABLE}\` WHERE trans_id IN (${placeholders})`,
      ids
    );
    if (Number(copiedCount) !== ids.length) {
      throw new Error(`Archive verification failed. Expected ${ids.length}, got ${copiedCount}`);
    }

    const [deleteResult] = await connection.query(
      `DELETE FROM \`${SOURCE_TABLE}\` WHERE trans_id IN (${placeholders})`,
      ids
    );
    if (deleteResult.affectedRows !== ids.length) {
      throw new Error(`Delete row count mismatch. Expected ${ids.length}, got ${deleteResult.affectedRows}`);
    }

    await connection.commit();
    return ids.length;
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}

async function archiveOldTransactionHistory(connection) {
  const sourceColumns = await fetchColumns(connection, SOURCE_TABLE);
  const archiveColumns = await fetchColumns(connection, ARCHIVE_TABLE);
  validateArchiveSchema(sourceColumns, archiveColumns);

  const cutoffDate = istNow().subtract(RETENTION_MONTHS, "months").format("YYYY-MM-DD HH:mm:ss");
  let totalArchived = 0;
  let batchCount = 0;

  console.log(`[archive_old_transaction_history] cutoff date: ${cutoffDate}`);

  for (;;) {
    const moved = await archiveOneBatch(connection, cutoffDate, sourceColumns);
    if (moved === 0) break;
    batchCount += 1;
    totalArchived += moved;
    console.log(`[archive_old_transaction_history] batch ${batchCount}: moved ${moved} rows`);
  }

  return totalArchived;
}

if (require.main === module) {
  runCronJob("archive_old_transaction_history", archiveOldTransactionHistory).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { archiveOldTransactionHistory, archiveOneBatch, SELECT_ARCHIVABLE_IDS_SQL };
