// One-off helper for the "recent bank accounts removed" clean-up.
//
// The clean-up SQL inserts 'account_removed' rows into tbl_toast_event. A user who opens the site later
// gets the toast when the socket connects, but a user who is online right now is only told when the user
// backend is pinged. This script does that ping for every undelivered 'account_removed' row.
//
//   node scripts/ping-account-removed-toasts.js
//
// Safe to run twice: the client ignores an event it has already shown, and delivered rows are skipped.
require('dotenv').config();
const db = require('../config/database');

const USER_BACKEND_URL = process.env.USER_BACKEND_URL || 'http://127.0.0.1:3000';
const SECRET = process.env.INTERNAL_WEBHOOK_SECRET || '';

(async () => {
    const [rows] = await db.query(
        "SELECT id, user_id FROM tbl_toast_event WHERE type = 'account_removed' AND is_delivered = 0"
    );
    console.log(`${rows.length} undelivered account_removed events`);
    let ok = 0;
    for (let i = 0; i < rows.length; i += 20) {
        const results = await Promise.allSettled(rows.slice(i, i + 20).map(async (r) => {
            const res = await fetch(`${USER_BACKEND_URL}/api/internal/notify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-internal-secret': SECRET },
                body: JSON.stringify({ user_id: r.user_id, event_id: r.id }),
            });
            if (!res.ok) throw new Error(`status ${res.status}`);
        }));
        ok += results.filter((x) => x.status === 'fulfilled').length;
    }
    console.log(`pinged ${ok} of ${rows.length}`);
    process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
