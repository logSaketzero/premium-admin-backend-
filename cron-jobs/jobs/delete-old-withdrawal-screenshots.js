require("dotenv").config();
const path = require("path");
const { runCronJob } = require("../lib/cronJobRunner");
const { deleteFilesOlderThan } = require("../lib/fileCleanup");

// Node port of CI3's croneJobTransaction_ss.php, which cleaned CI3's
// uploads/transaction folder -- where CI3 saved a withdrawal's transfer
// screenshot. Here the transfer screenshot is saved by the Withdrawal Request
// transfer (routes/withdrawalReqRouter.js) into assets/uploads/withdrawal, so
// that is the folder this cleans. Same ~1-month retention (calendar month,
// matching PHP's strtotime('-1 month')), no logic change.
const UPLOAD_DIR = process.env.CRON_TRANSACTION_UPLOAD_DIR
  || path.join(__dirname, "../../assets/uploads/withdrawal");

function oneMonthAgoMs() {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - 1);
  return cutoff.getTime();
}

async function deleteOldWithdrawalScreenshots() {
  return deleteFilesOlderThan(UPLOAD_DIR, oneMonthAgoMs());
}

if (require.main === module) {
  runCronJob("delete_old_withdrawal_screenshots", deleteOldWithdrawalScreenshots).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deleteOldWithdrawalScreenshots };
