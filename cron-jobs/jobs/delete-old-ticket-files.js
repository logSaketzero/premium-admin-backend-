require("dotenv").config();
const path = require("path");
const { runCronJob } = require("../lib/cronJobRunner");
const { deleteFilesOlderThan } = require("../lib/fileCleanup");

// Node port of CI3's cronDelTicketFolder.php. CI3 cleaned its own admin
// webroot's uploads/tickets folder; the Node equivalent is this app's own
// assets/uploads/tickets, which is where ticket attachments are already
// stored and served from (see helpers/uploads.js). Same 7-day retention, no
// logic change.
const RETENTION_DAYS = 7;
const UPLOAD_DIR = process.env.CRON_TICKETS_UPLOAD_DIR
  || path.join(__dirname, "../../assets/uploads/tickets");

async function deleteOldTicketFiles() {
  const cutoffMs = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return deleteFilesOlderThan(UPLOAD_DIR, cutoffMs);
}

if (require.main === module) {
  runCronJob("delete_old_ticket_files", deleteOldTicketFiles).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deleteOldTicketFiles };
