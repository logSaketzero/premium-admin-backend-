require("dotenv").config();
const path = require("path");
const { runCronJob } = require("../lib/cronJobRunner");
const { deleteFilesOlderThan } = require("../lib/fileCleanup");

// Node port of CI3's cronJobDepositLogFolder.php. CI3 kept a copy of every
// admin-added deposit screenshot in uploads/deposit_log; here the admin's
// Add Deposit / Add Withdrawal screenshots (both kinds) are saved into
// assets/uploads/add_wd_screenshots (routes/addWdRouter.js), so that is the
// folder this cleans. Retention is 30 days (CI3's script used 21).
const RETENTION_DAYS = 30;
const UPLOAD_DIR = process.env.CRON_DEPOSIT_LOG_UPLOAD_DIR
  || path.join(__dirname, "../../assets/uploads/add_wd_screenshots");

async function deleteOldAddWdScreenshots() {
  const cutoffMs = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return deleteFilesOlderThan(UPLOAD_DIR, cutoffMs);
}

if (require.main === module) {
  runCronJob("delete_old_add_wd_screenshots", deleteOldAddWdScreenshots).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deleteOldAddWdScreenshots };
