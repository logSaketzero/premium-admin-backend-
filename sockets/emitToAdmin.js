const adminToastEventModel = require('../models/adminToastEventModel');
const { getIo, formatEvent } = require('./socketServer');

// Persist first (durable), then emit if the admin is online. Returns the
// inserted event id. Never throws — callers should treat notification
// failures as non-fatal.
async function emitToAdmin(adminId, type, payload = {}) {
    try {
        const eventId = await adminToastEventModel.insert(adminId, type, payload);
        const io = getIo();
        if (io) {
            io.to(`admin:${adminId}`).emit('notify:toast', {
                id: eventId,
                type,
                payload,
                created: new Date().toISOString(),
            });
        }
        return eventId;
    } catch (err) {
        console.error(`emitToAdmin error: ${err.message}`);
        return null;
    }
}

// Fanout the same event to many admins. Batches inserts (chunks of 500)
// and emits per admin. Fire-and-forget from caller's perspective.
async function emitToAdmins(adminIds, type, payload = {}) {
    try {
        if (!Array.isArray(adminIds) || !adminIds.length) return;
        const unique = [...new Set(adminIds.filter(Boolean).map(Number))];
        if (!unique.length) return;

        const CHUNK = 500;
        const io = getIo();
        console.log(`[toast-debug] emitToAdmins io ready=${!!io} unique count=${unique.length}`);
        for (let i = 0; i < unique.length; i += CHUNK) {
            const slice = unique.slice(i, i + CHUNK);
            const rows = slice.map((id) => ({ admin_id: id, type, payload }));
            const inserted = await adminToastEventModel.insertBatch(rows);
            if (io) {
                for (const { admin_id, event_id } of inserted) {
                    const room = `admin:${admin_id}`;
                    try {
                        const roomSockets = await io.in(room).fetchSockets();
                        console.log(`[toast-debug] emit room=${room} event=${event_id} sockets in room=${roomSockets.length}`);
                    } catch (_) { /* fetchSockets may fail on some adapters; ignore */ }
                    io.to(room).emit('notify:toast', {
                        id: event_id,
                        type,
                        payload,
                        created: new Date().toISOString(),
                    });
                }
            }
        }
    } catch (err) {
        console.error(`emitToAdmins error: ${err.message}`);
    }
}

async function emitExistingEvent(eventId, adminId) {
    const io = getIo();
    if (!io) return false;
    const row = await adminToastEventModel.getById(eventId);
    if (!row || row.admin_id !== adminId) return false;
    io.to(`admin:${adminId}`).emit('notify:toast', formatEvent(row));
    return true;
}

module.exports = { emitToAdmin, emitToAdmins, emitExistingEvent };
