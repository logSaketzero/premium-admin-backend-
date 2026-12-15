require("dotenv").config();
const path = require("path");
const { runCronJob } = require("../lib/cronJobRunner");
const { deleteFilesOlderThan } = require("../lib/fileCleanup");

// Node port of CI3's cronJobDepositListFolder.php -- cleans this app's
// assets/uploads/deposit folder. Same 21-day retention, no logic change.
// Nothing in this app saves into that folder any more (the admin's Add
// Deposit / Add Withdrawal screenshots go to assets/uploads/add_wd_screenshots,
// which delete-old-add-wd-screenshots.js cleans), so this only clears files
// that are already in it, e.g. carried over from CI3; a missing folder is
// just skipped.
const RETENTION_DAYS = 21;
const UPLOAD_DIR = process.env.CRON_DEPOSIT_UPLOAD_DIR
  || path.join(__dirname, "../../assets/uploads/deposit");

async function deleteOldDepositFiles() {
  const cutoffMs = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return deleteFilesOlderThan(UPLOAD_DIR, cutoffMs);
}

if (require.main === module) {
  runCronJob("delete_old_deposit_files", deleteOldDepositFiles).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deleteOldDepositFiles };
