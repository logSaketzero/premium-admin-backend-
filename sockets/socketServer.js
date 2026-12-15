const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/cluster-adapter');
const jwt = require('jsonwebtoken');
const adminToastEventModel = require('../models/adminToastEventModel');

let io = null;

function formatEvent(row) {
    let payload = {};
    try {
        payload = row.payload
            ? (typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload)
            : {};
    } catch (_) {
        payload = {};
    }
    return { id: row.id, type: row.type, payload, created: row.created };
}

function setupSocketServer(httpServer) {
    io = new Server(httpServer, {
        cors: { origin: true, credentials: true },
        // WebSocket-only sidesteps the sticky-session requirement under cluster.
        transports: ['websocket'],
        // Cross-worker emit fan-out via Node IPC (no Redis needed).
        adapter: createAdapter(),
    });

    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth && socket.handshake.auth.token;
            if (!token) {
                console.warn('[toast-debug] admin handshake: no token');
                return next(new Error('unauthorized'));
            }
            if (!process.env.JWT_SECRET) return next(new Error('server_misconfigured'));

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            // Mirror protect.js: require type=access
            if (decoded.type !== 'access') {
                console.warn(`[toast-debug] admin handshake: not access token (type=${decoded.type})`);
                return next(new Error('invalid_access_token'));
            }

            socket.data.adminId = Number(decoded.id);
            if (!Number.isInteger(socket.data.adminId) || socket.data.adminId <= 0) {
                return next(new Error('invalid_admin'));
            }
            next();
        } catch (err) {
            console.warn(`[toast-debug] admin handshake FAILED: ${err.message}`);
            next(new Error('invalid_token'));
        }
    });

    io.on('connection', async (socket) => {
        const adminId = socket.data.adminId;
        socket.join(`admin:${adminId}`);
        console.log(`[toast-debug] admin ${adminId} connected socket=${socket.id} joined room admin:${adminId}`);
        socket.on('disconnect', (reason) => {
            console.log(`[toast-debug] admin ${adminId} disconnected socket=${socket.id} reason=${reason}`);
        });

        // Replay pending events from the last 24h. Client dedupes by event id
        // via sessionStorage so re-shown ids don't produce duplicate toasts.
        try {
            const pending = await adminToastEventModel.listPending(adminId, 24);
            for (const evt of pending) {
                socket.emit('notify:toast', formatEvent(evt));
            }
        } catch (err) {
            console.error(`[admin socket] replay failed for admin ${adminId}: ${err.message}`);
        }

        socket.on('notify:ack', async (eventId) => {
            const id = Number(eventId);
            if (!Number.isInteger(id) || id <= 0) return;
            try {
                await adminToastEventModel.markDelivered(id, adminId);
            } catch (err) {
                console.error(`[admin socket] ack mark-delivered failed for event ${id}: ${err.message}`);
            }
        });
    });

    return io;
}

function getIo() {
    return io;
}

module.exports = { setupSocketServer, getIo, formatEvent };
