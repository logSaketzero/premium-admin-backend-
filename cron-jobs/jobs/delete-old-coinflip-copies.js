require("dotenv").config();
const { runCronJob } = require("../lib/cronJobRunner");
const { istNow } = require("../../utils/timeHelper");

// Node port of CI3's croneJobCurrentmatches.php -- despite the original
// filename, this deletes finished (status = 2) coinflip match COPIES
// (copyof <> 0) older than 5 days, leaving the repeat-template row (copyof
// = 0) untouched. Same conditions, no logic change.
const RETENTION_DAYS = 5;

async function deleteOldCoinflipCopies(connection) {
  const cutoff = istNow().subtract(RETENTION_DAYS, "days").format("YYYY-MM-DD HH:mm:ss");
  const [result] = await connection.execute(
    "DELETE FROM tbl_upcoming_match_coinflip WHERE created < ? AND status = 2 AND copyof <> 0",
    [cutoff]
  );
  return result.affectedRows;
}

if (require.main === module) {
  runCronJob("delete_old_coinflip_copies", deleteOldCoinflipCopies).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deleteOldCoinflipCopies };
