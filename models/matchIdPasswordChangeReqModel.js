// Admin backend model for tbl_match_id_password_change_req.
//
// Read path: list with (user, site, date, status) filters — mirrors the
//            deposit-list buildWhereClause style.
// Write path: approve — atomic transaction that:
//   1. re-selects the pending request FOR UPDATE (prevents concurrent
//      admins from double-processing)
//   2. UPDATE tbl_user_match_ids SET match_password = ?,
//        password_updated_at = getISTTime(), password_seen_at = NULL
//   3. UPDATE tbl_match_id_password_change_req SET status = 'completed',
//        processed_at = getISTTime(), processed_by_admin_id = ?

const pool = require('../config/database');
const { getISTTime } = require('../utils/timeHelper');

class MatchIdPasswordChangeReqModel {
    buildWhereClause(params) {
        let where = ' WHERE 1 = 1 ';
        const values = [];

        if (params.status) {
            where += ' AND pcr.status = ? ';
            values.push(String(params.status));
        }

        if (params.user_id) {
            where += ' AND pcr.user_id = ? ';
            values.push(Number(params.user_id));
        }

        if (params.site_id) {
            where += ' AND pcr.site_id = ? ';
            values.push(Number(params.site_id));
        }

        if (params.today == '1') {
            where += ' AND DATE(pcr.requested_at) = CURDATE() ';
        }

        if (params.date) {
            where += ' AND DATE(pcr.requested_at) = ? ';
            values.push(String(params.date));
        }

        if (params.startDate) {
            where += ' AND DATE(pcr.requested_at) >= ? ';
            values.push(String(params.startDate));
        }

        if (params.endDate) {
            where += ' AND DATE(pcr.requested_at) <= ? ';
            values.push(String(params.endDate));
        }

        if (params.search) {
            where += `
                AND (
                    r.first_name LIKE ?
                    OR r.last_name LIKE ?
                    OR r.phone LIKE ?
                    OR CONCAT(r.first_name, ' ', r.last_name) LIKE ?
                    OR umi.match_username LIKE ?
                    OR s.site_name LIKE ?
                )
            `;
            const q = `%${params.search}%`;
            values.push(q, q, q, q, q, q);
        }

        return { where, values };
    }

    async list(params) {
        const { where, values } = this.buildWhereClause(params);
        const limit = Number(params.limit) > 0 ? Number(params.limit) : 10;
        const offset = Number(params.offset) || 0;

        const sql = `
            SELECT
                pcr.id,
                pcr.user_id,
                pcr.site_id,
                pcr.status,
                DATE_FORMAT(pcr.requested_at, '%Y-%m-%d %H:%i:%s') AS requested_at,
                DATE_FORMAT(pcr.processed_at, '%Y-%m-%d %H:%i:%s') AS processed_at,
                pcr.processed_by_admin_id,
                r.first_name, r.last_name, r.phone,
                s.site_name, s.site_link,
                umi.match_username,
                a.name AS processed_by_admin_name
            FROM tbl_match_id_password_change_req pcr
            LEFT JOIN tbl_registration r ON r.id = pcr.user_id
            LEFT JOIN tbl_demo_sites s   ON s.id = pcr.site_id
            LEFT JOIN tbl_user_match_ids umi
                   ON umi.user_id = pcr.user_id AND umi.site_id = pcr.site_id
            LEFT JOIN tbl_admin a ON a.id = pcr.processed_by_admin_id
            ${where}
            ORDER BY pcr.requested_at DESC, pcr.id DESC
            LIMIT ? OFFSET ?
        `;
        const [rows] = await pool.query(sql, [...values, limit, offset]);
        return rows;
    }

    async count(params) {
        const { where, values } = this.buildWhereClause(params);
        const sql = `
            SELECT COUNT(*) AS total
            FROM tbl_match_id_password_change_req pcr
            LEFT JOIN tbl_registration r ON r.id = pcr.user_id
            LEFT JOIN tbl_demo_sites s   ON s.id = pcr.site_id
            LEFT JOIN tbl_user_match_ids umi
                   ON umi.user_id = pcr.user_id AND umi.site_id = pcr.site_id
            ${where}
        `;
        const [rows] = await pool.query(sql, values);
        return rows[0]?.total || 0;
    }

    async getById(id) {
        const [rows] = await pool.query(
            `SELECT id, user_id, site_id, status, requested_at, processed_at, processed_by_admin_id
               FROM tbl_match_id_password_change_req
              WHERE id = ?
              LIMIT 1`,
            [Number(id)]
        );
        return rows[0] || null;
    }

    // Atomic approve — inside a single transaction:
    //   1. SELECT the request FOR UPDATE (locks the row so concurrent
    //      approvals serialize)
    //   2. Verify status is still 'pending' — a second admin who beats us
    //      to it gets { success: false, code: 'already_processed' }
    //   3. UPDATE the Match ID password + set password_updated_at =
    //      getISTTime() and clear password_seen_at (so the badge shows on
    //      the user's next visit)
    //   4. Mark the request completed
    // Returns { success, code?, message?, user_id?, site_id?, site_name? }.
    // Callers use user_id/site_id/site_name to fire the user-facing toast
    // AFTER commit — never before.
    async approve({ requestId, adminId, newPassword }) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();

            const [reqRows] = await conn.query(
                `SELECT id, user_id, site_id, status
                   FROM tbl_match_id_password_change_req
                  WHERE id = ?
                  FOR UPDATE`,
                [Number(requestId)]
            );
            const req = reqRows[0];
            if (!req) {
                await conn.rollback();
                return { success: false, code: 'not_found', message: 'Request not found' };
            }
            if (req.status !== 'pending') {
                await conn.rollback();
                return {
                    success: false,
                    code: 'already_processed',
                    message: 'This request has already been processed',
                };
            }

            const now = getISTTime();

            const [updateResult] = await conn.query(
                `UPDATE tbl_user_match_ids
                    SET match_password       = ?,
                        password_updated_at  = ?,
                        password_seen_at     = NULL
                  WHERE user_id = ? AND site_id = ?`,
                [String(newPassword), now, req.user_id, req.site_id]
            );

            if (!updateResult.affectedRows) {
                // The user has no Match ID row for this site any more (deleted?).
                // Abort — nothing to update.
                await conn.rollback();
                return {
                    success: false,
                    code: 'match_id_missing',
                    message: 'Match ID row for this user + site no longer exists',
                };
            }

            await conn.query(
                `UPDATE tbl_match_id_password_change_req
                    SET status                = 'completed',
                        processed_at          = ?,
                        processed_by_admin_id = ?
                  WHERE id = ? AND status = 'pending'`,
                [now, Number(adminId), Number(requestId)]
            );

            // Fetch site_name inside the txn so the caller can fire the
            // user toast with the human-readable site name.
            const [[siteRow]] = await conn.query(
                'SELECT site_name FROM tbl_demo_sites WHERE id = ? LIMIT 1',
                [req.site_id]
            );

            await conn.commit();
            return {
                success: true,
                user_id: req.user_id,
                site_id: req.site_id,
                site_name: siteRow?.site_name || '',
            };
        } catch (err) {
            await conn.rollback();
            console.error('MatchIdPasswordChangeReqModel.approve error:', err.message);
            throw err;
        } finally {
            conn.release();
        }
    }
}

module.exports = new MatchIdPasswordChangeReqModel();
