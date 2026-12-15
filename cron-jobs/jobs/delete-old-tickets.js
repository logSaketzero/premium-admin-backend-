require("dotenv").config();
const { runCronJob } = require("../lib/cronJobRunner");
const { istNow } = require("../../utils/timeHelper");

// Node port of CI3's cronDeleteTicket.php -- same 7-day retention, same
// column, no logic change.
const RETENTION_DAYS = 7;

async function deleteOldTickets(connection) {
  const cutoff = istNow().subtract(RETENTION_DAYS, "days").format("YYYY-MM-DD HH:mm:ss");
  const [result] = await connection.execute(
    "DELETE FROM tbl_support_ticket WHERE modified < ?",
    [cutoff]
  );
  return result.affectedRows;
}

if (require.main === module) {
  runCronJob("delete_old_tickets", deleteOldTickets).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deleteOldTickets };
