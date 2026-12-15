// helpers/notifyUser.js
//
// Fire-and-forget bridge from admin actions to the user backend's toast
// pipeline. Inserts a durable row into tbl_toast_event (so an offline user
// receives it via reconnect replay), then pings the user backend's
// /api/internal/notify webhook so an online user sees the toast now.
//
// Never throws. Admin actions must NOT fail because of a notification hiccup.

const db = require('../config/database');
const { getISTTime } = require('../utils/timeHelper');

// Default uses 127.0.0.1 (not "localhost") because Node 18+ fetch on
// Windows tries IPv6 ::1 first for "localhost" and fails when the target
// server is bound to IPv4 only.
const USER_BACKEND_URL = process.env.USER_BACKEND_URL || 'http://127.0.0.1:3000';
const INTERNAL_WEBHOOK_SECRET = process.env.INTERNAL_WEBHOOK_SECRET || '';

async function insertRow(userId, type, payload) {
    // Store `created` explicitly in IST to match the user backend's convention.
    const created = getISTTime();
    const [result] = await db.query(
        `INSERT INTO tbl_toast_event (user_id, type, payload, is_delivered, created) VALUES (?, ?, ?, 0, ?)`,
        [userId, type, payload ? JSON.stringify(payload) : null, created]
    );
    return result.insertId;
}

async function insertRowsBatch(rows) {
    if (!rows.length) return [];
    const created = getISTTime();
    const values = rows.flatMap((r) => [
        r.user_id,
        r.type,
        r.payload ? JSON.stringify(r.payload) : null,
        0,
        created,
    ]);
    const placeholders = rows.map(() => '(?, ?, ?, ?, ?)').join(', ');
    const [result] = await db.query(
        `INSERT INTO tbl_toast_event (user_id, type, payload, is_delivered, created) VALUES ${placeholders}`,
        values
    );
    // MySQL guarantees consecutive insertIds for a single multi-row INSERT
    // when innodb_autoinc_lock_mode is 0 or 1 (the default). This is the
    // documented behavior we rely on to derive per-row event ids.
    const firstId = result.insertId;
    return rows.map((r, i) => ({ user_id: r.user_id, event_id: firstId + i }));
}

async function fireWebhook(userId, eventId) {
    try {
        console.log(`[toast-debug] notifyUser firing webhook url=${USER_BACKEND_URL}/api/internal/notify user=${userId} event=${eventId}`);
        // Native fetch (Node 18+). No new dep required.
        const res = await fetch(`${USER_BACKEND_URL}/api/internal/notify`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-internal-secret': INTERNAL_WEBHOOK_SECRET,
            },
            body: JSON.stringify({ user_id: userId, event_id: eventId }),
        });
        console.log(`[toast-debug] notifyUser webhook response status=${res.status} user=${userId} event=${eventId}`);
        if (!res.ok) {
            console.warn(
                `notifyUser webhook non-2xx (user=${userId} event=${eventId}): ${res.status}`
            );
        }
    } catch (err) {
        // User offline / user backend restarting / network blip: fine. The
        // row stays is_delivered=0 and the socket-connect replay handles it.
        console.warn(
            `[toast-debug] notifyUser webhook failed (user=${userId} event=${eventId}): ${err.message}`
        );
    }
}

async function fireWebhooksInChunks(list, concurrency = 20) {
    for (let i = 0; i < list.length; i += concurrency) {
        const slice = list.slice(i, i + concurrency);
        await Promise.allSettled(
            slice.map((item) => fireWebhook(item.user_id, item.event_id))
        );
    }
}

// Notify one user. Fire-and-forget: returns after DB insert but does not
// await the webhook, so the caller's HTTP response is not delayed.
async function notifyUser(userId, type, payload = {}) {
    try {
        const uid = Number(userId);
        if (!Number.isInteger(uid) || uid <= 0 || !type) {
            console.warn(`[toast-debug] notifyUser SKIPPED: invalid uid=${userId} or type=${type}`);
            return;
        }
        console.log(`[toast-debug] notifyUser called user=${uid} type=${type} payload=${JSON.stringify(payload)}`);
        const eventId = await insertRow(uid, type, payload);
        console.log(`[toast-debug] notifyUser inserted row event=${eventId} user=${uid}`);
        setImmediate(() => fireWebhook(uid, eventId));
    } catch (err) {
        console.error(`notifyUser error: ${err.message}`);
    }
}

// Fanout to many users. Batches inserts (chunks of 500) then fires webhooks
// in bounded concurrency. Fully async and non-blocking for the caller.
async function notifyUsers(userIds, type, payload = {}) {
    try {
        if (!Array.isArray(userIds) || !userIds.length || !type) {
            console.warn(`[toast-debug] notifyUsers SKIPPED: empty ids or no type (type=${type} count=${userIds?.length})`);
            return;
        }
        const unique = [...new Set(userIds.filter(Boolean).map(Number))];
        if (!unique.length) return;

        console.log(`[toast-debug] notifyUsers called type=${type} unique count=${unique.length}`);

        const CHUNK = 500;
        const inserted = [];
        for (let i = 0; i < unique.length; i += CHUNK) {
            const slice = unique.slice(i, i + CHUNK);
            const rows = slice.map((id) => ({ user_id: id, type, payload }));
            const ids = await insertRowsBatch(rows);
            inserted.push(...ids);
        }
        console.log(`[toast-debug] notifyUsers inserted ${inserted.length} rows for type=${type}`);
        setImmediate(() => fireWebhooksInChunks(inserted, 20));
    } catch (err) {
        console.error(`notifyUsers error: ${err.message}`);
    }
}

module.exports = { notifyUser, notifyUsers };
