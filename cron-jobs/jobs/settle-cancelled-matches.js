require("dotenv").config();
const { runCronJob } = require("../lib/cronJobRunner");

// Node port of CI3's cronPastCanceledMatches.php. Despite the original
// filename, this does NOT check match date/time at all -- it force-settles
// every unfinished (status != 2), cancelled (cancel = 0) match. Ported
// exactly as-is, no time guard added: confirmed with the project owner to
// keep behavior unchanged during this migration rather than fix it as part
// of the port.
async function settleCancelledMatches(connection) {
  const [result] = await connection.execute(
    "UPDATE tbl_upcoming_match SET `status` = 2 WHERE `status` != 2 AND `cancel` = 0"
  );
  return result.affectedRows;
}

if (require.main === module) {
  runCronJob("settle_cancelled_matches", settleCancelledMatches).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { settleCancelledMatches };
