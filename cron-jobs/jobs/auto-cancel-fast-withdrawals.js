require("dotenv").config();
const { runCronJob } = require("../lib/cronJobRunner");
const { istNow } = require("../../utils/timeHelper");

// Node port of CI3's Wallet::auto_fast_withdrawal_cancel (a controller method
// hit by URL, not one of the standalone cron*.php scripts) -- cancels every
// fast-withdrawal request that is still pending and not being processed 15
// minutes after it was last modified. Same selection, same values written, no
// logic change.
//
// Notes carried over from the original:
//  - 15 minutes is hard-coded there too; it does NOT read tbl_fast_withdrawal.duration.
//  - It only marks the request cancelled (status 2, "By Admin", "UNABLE TO
//    PROCESS"): it does not touch is_bet_allowed and sends the user no
//    notification, unlike a manual cancel from the admin panel.
//
// Unlike the nightly jobs this one has to run every minute or so: its whole
// point is cancelling a request soon after the 15 minutes are up.
//
// The original selected ids first and then updated each one by id alone; here
// the same conditions are applied in a single UPDATE, so a request transferred
// or cancelled in between can't be overwritten.
const CANCEL_AFTER_MINUTES = 15;

async function autoCancelFastWithdrawals(connection) {
  // Two separate istNow() calls: it returns a moment, and subtract() changes the moment it is called on.
  const cancelledAt = istNow().format("YYYY-MM-DD HH:mm:ss");
  const cutoff = istNow().subtract(CANCEL_AFTER_MINUTES, "minutes").format("YYYY-MM-DD HH:mm:ss");
  // modified = the time it is cancelled (the Cancelled Withdrawal Report shows that date); no admin is
  // involved, so userBy is left alone.
  const [result] = await connection.execute(
    `UPDATE tbl_withdrawal
        SET status = '2', cancelBy = 'By Admin', cancel_reason = 'UNABLE TO PROCESS', modified = ?
      WHERE modified <= ?
        AND status = '0'
        AND in_process = 0
        AND fast_withdrawal = 1`,
    [cancelledAt, cutoff]
  );
  return result.affectedRows;
}

if (require.main === module) {
  runCronJob("auto_cancel_fast_withdrawals", autoCancelFastWithdrawals).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { autoCancelFastWithdrawals };
