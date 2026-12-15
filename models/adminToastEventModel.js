const pool = require('../config/database');
const moment = require('moment-timezone');
const { getISTTime } = require('../utils/timeHelper');

// Wall-clock times stored in tbl_admin_toast_event are IST-formatted, matching
// the rest of this backend's convention (getISTTime is used everywhere else).
// Cutoffs computed in IST too so comparisons don't cross timezones.
const istSubtract = (amount, unit) =>
    moment().tz('Asia/Kolkata').subtract(amount, unit).format('YYYY-MM-DD HH:mm:ss');

class AdminToastEventModel {
    async insert(admin_id, type, payload) {
        const created = getISTTime();
        const [result] = await pool.query(
            `INSERT INTO tbl_admin_toast_event (admin_id, type, payload, is_delivered, created) VALUES (?, ?, ?, 0, ?)`,
            [admin_id, type, payload ? JSON.stringify(payload) : null, created]
        );
        return result.insertId;
    }

    // Batched insert for fanouts (e.g. many admins receiving the same event).
    // Returns [{admin_id, event_id}] using MySQL's contiguous-insertId guarantee.
    async insertBatch(rows) {
        if (!rows.length) return [];
        const created = getISTTime();
        const values = rows.flatMap((r) => [
            r.admin_id,
            r.type,
            r.payload ? JSON.stringify(r.payload) : null,
            0,
            created,
        ]);
        const placeholders = rows.map(() => '(?, ?, ?, ?, ?)').join(', ');
        const [result] = await pool.query(
            `INSERT INTO tbl_admin_toast_event (admin_id, type, payload, is_delivered, created) VALUES ${placeholders}`,
            values
        );
        const firstId = result.insertId;
        return rows.map((r, i) => ({ admin_id: r.admin_id, event_id: firstId + i }));
    }

    async getById(id) {
        const [rows] = await pool.query(
            `SELECT id, admin_id, type, payload, is_delivered, created FROM tbl_admin_toast_event WHERE id = ?`,
            [id]
        );
        return rows[0] || null;
    }

    async listPending(admin_id, withinHours = 24) {
        const hours = Math.max(1, Math.min(720, Math.floor(withinHours)));
        const cutoff = istSubtract(hours, 'hours');
        const nowIst = getISTTime();
        const [rows] = await pool.query(
            `SELECT id, admin_id, type, payload, created
               FROM tbl_admin_toast_event
              WHERE admin_id = ?
                AND is_delivered = 0
                AND created >= ?
              ORDER BY id ASC`,
            [admin_id, cutoff]
        );
        await pool.query(
            `UPDATE tbl_admin_toast_event
                SET is_delivered = 1, delivered_at = ?
              WHERE admin_id = ?
                AND is_delivered = 0
                AND created < ?`,
            [nowIst, admin_id, cutoff]
        );
        return rows;
    }

    async markDelivered(id, admin_id) {
        const nowIst = getISTTime();
        await pool.query(
            `UPDATE tbl_admin_toast_event
                SET is_delivered = 1, delivered_at = ?
              WHERE id = ? AND admin_id = ? AND is_delivered = 0`,
            [nowIst, id, admin_id]
        );
    }
}

module.exports = new AdminToastEventModel();
