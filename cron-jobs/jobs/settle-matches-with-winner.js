require("dotenv").config();
const { runCronJob } = require("../lib/cronJobRunner");

// Node port of CI3's cronPastLiveMatches.php -- settles any unfinished
// (status != 2) match that already has a recorded winner in tbl_winner. No
// logic change. Likely a no-op whenever settle-cancelled-matches (job 12)
// has already run in the same window, since that job is broad enough to
// have already flipped the same rows to status = 2 -- harmless either way,
// execution order between the two doesn't affect correctness.
async function settleMatchesWithWinner(connection) {
  const [result] = await connection.execute(
    `UPDATE tbl_upcoming_match
        SET \`status\` = 2
      WHERE \`status\` != 2
        AND EXISTS (SELECT 1 FROM tbl_winner WHERE tbl_winner.match_id = tbl_upcoming_match.id)`
  );
  return result.affectedRows;
}

if (require.main === module) {
  runCronJob("settle_matches_with_winner", settleMatchesWithWinner).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { settleMatchesWithWinner };
