const db = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const ticketEventModel = require("./ticketEventModel");

// tbl_support_ticket.closed_by ('user' | 'admin') says who closed a ticket and
// closed_by_admin_id which admin. Both come from migrations/20261021-support-ticket-closed-by.sql;
// until that has been run the ticket pages must keep working, so each column is only used once it
// exists (a "missing" answer is looked up again after a minute, so running the migration needs no
// restart).
let closedByColumns = { closedBy: false, closedByAdmin: false, checkedAt: 0 };

async function getClosedByColumns() {
    const known = closedByColumns.closedBy && closedByColumns.closedByAdmin;
    if (known || Date.now() - closedByColumns.checkedAt < 60000) {
        return closedByColumns;
    }
    const [rows] = await db.query(
        "SHOW COLUMNS FROM tbl_support_ticket WHERE Field IN ('closed_by', 'closed_by_admin_id')"
    );
    const fields = rows.map((row) => row.Field);
    closedByColumns = {
        closedBy: fields.includes('closed_by'),
        closedByAdmin: fields.includes('closed_by_admin_id'),
        checkedAt: Date.now()
    };
    return closedByColumns;
}

// The SET part of the UPDATEs that close a ticket on behalf of an admin. A ticket that is already
// closed keeps whoever closed it first. Listed before `status = 'Close'` so it still sees the old
// status.
async function closedByAdminAssignments(adminId) {
    const columns = await getClosedByColumns();
    let sql = '';
    const params = [];
    if (columns.closedBy) {
        sql += `closed_by = IF(status = 'Close', closed_by, 'admin'), `;
    }
    if (columns.closedByAdmin) {
        sql += `closed_by_admin_id = IF(status = 'Close', closed_by_admin_id, ?), `;
        params.push(adminId || null);
    }
    return { sql, params };
}

class SupportTicketModel {

    static async getListing({ filter, search = "", page, limit }) {
        const columns = await getClosedByColumns();
        const closedBySelect = columns.closedBy ? 's.closed_by,' : '';
        const closedByAdminSelect = columns.closedByAdmin ? 'TRIM(ca.user_name) AS closed_by_admin_name,' : '';
        const closedByAdminJoin = columns.closedByAdmin ? 'LEFT JOIN tbl_admin ca ON ca.id = s.closed_by_admin_id' : '';

        let whereCondition = `WHERE s.status != 'Deleted'`;
        const params = [];

        if (filter === "new") {
            whereCondition += ` AND s.read_msg = 1 AND s.status != 'Close'`;
        }

        if (search) {
            whereCondition += `
                AND (
                    r.first_name LIKE ?
                    OR r.last_name LIKE ?
                    OR CONCAT(r.first_name, ' ', r.last_name) LIKE ?
                    OR r.phone LIKE ?
                )
            `;

            const searchValue = `%${search}%`;
            params.push(searchValue, searchValue, searchValue, searchValue);
        }

        // Get total count for pagination by ticket thread, not individual messages.
        const countQuery = `
            SELECT COUNT(DISTINCT s.token_no) AS total
            FROM tbl_support_ticket s
            LEFT JOIN tbl_registration r
                ON r.id = s.userBy
            ${whereCondition}
        `;

        const [countRows] = await db.query(countQuery, params);
        const total = (countRows && countRows[0] && countRows[0].total) ? countRows[0].total : 0;
        const offset = (page - 1) * limit;

        const query = `
            SELECT
                s.id,
                s.token_no,
                s.issues,
                s.status,
                ${closedBySelect}
                ${closedByAdminSelect}
                s.modified,
                s.read_msg,
                s.read_by_user,
                s.userBy,
                s.admin_id,

                i.reason AS issue_name,

                r.first_name,
                r.last_name,
                r.phone,

                -- Premium: opened by a user who had Priority support then
                EXISTS (SELECT 1 FROM tbl_premium_priority_ticket pt WHERE pt.token_no = s.token_no) AS is_priority

            FROM tbl_support_ticket s

            INNER JOIN (
                SELECT
                    s.token_no,
                    MAX(s.id) AS latest_id
                FROM tbl_support_ticket s
                LEFT JOIN tbl_registration r
                    ON r.id = s.userBy
                ${whereCondition}
                GROUP BY s.token_no
                ORDER BY latest_id DESC
                LIMIT ? OFFSET ?
            ) latest
                ON latest.latest_id = s.id

            LEFT JOIN tbl_support_reason i
                ON i.tid = s.issues

            LEFT JOIN tbl_registration r
                ON r.id = s.userBy

            ${closedByAdminJoin}

            ORDER BY latest.latest_id DESC
        `;

        const [data] = await db.query(query, [
            ...params,
            Number(limit),
            Number(offset)
        ]);

        return {
            data,
            total
        };
    }

    // static async getDetails(token_no) {

    //     const query = `
    //         SELECT
    //             s.id,
    //             s.token_no,
    //             s.issues,
    //             s.remarks,
    //             s.status,
    //             s.modified,
    //             s.read_msg,
    //             s.read_by_user,
    //             s.userBy,
    //             s.admin_id,
    //             s.attachment,

    //             i.reason AS issue_name,

    //             r.first_name,
    //             r.last_name,
    //             r.phone

    //         FROM tbl_support_ticket s

    //         LEFT JOIN tbl_support_reason i
    //             ON i.tid = s.issues

    //         LEFT JOIN tbl_registration r
    //             ON r.id = s.userBy

    //         WHERE s.status != 'Deleted'
    //         AND s.token_no = ?

    //         ORDER BY s.modified ASC, s.id ASC
    //     `;

    //     const [messages] = await db.query(query, [token_no]);

    //     if (!messages.length) {
    //         return null;
    //     }

    //     const latestMessage = messages[messages.length - 1];
    //     const remarks = messages.map((message) => ({
    //         id: message.id,
    //         message: message.remarks,
    //         modified: message.modified
    //     }));

    //     return {
    //         token_no: latestMessage.token_no,
    //         issue_name: latestMessage.issue_name,
    //         userBy: latestMessage.userBy,
    //         first_name: latestMessage.first_name,
    //         last_name: latestMessage.last_name,
    //         phone: latestMessage.phone,
    //         status: latestMessage.status,
    //         read_msg: latestMessage.read_msg,
    //         read_by_user: latestMessage.read_by_user,
    //         modified: latestMessage.modified,
    //         remarks
    //     };
    // }

    // Single + Multiple Soft Delete
    static async deleteTickets(all_tokens, adminId) {

        const closedBy = await closedByAdminAssignments(adminId);
        const query = `
            UPDATE tbl_support_ticket
            SET ${closedBy.sql}status = 'Close'
            WHERE token_no IN (?)
            AND status != 'Deleted'
        `;

        const [result] = await db.query(query, [...closedBy.params, all_tokens]);

        return result.affectedRows > 0;
    }

    static async markAsNew(token_no) {

        const query = `
        UPDATE tbl_support_ticket
        SET read_msg = 1
        WHERE token_no = ?
        ORDER BY modified DESC
        LIMIT 1
    `;

        const [result] = await db.query(query, [token_no]);

        return result.affectedRows > 0;
    }

    static async markAsRead(token_no) {

        const query = `
        UPDATE tbl_support_ticket
        SET read_msg = 0
        WHERE token_no = ?
        AND status != 'Deleted'
    `;

        const [result] = await db.query(query, [token_no]);

        return result.affectedRows > 0;
    }

    // Reply Ticket
    static async replyTicket(data) {

        const repliedAt = getISTTime();
        const query = `
        INSERT INTO tbl_support_ticket
        (
            token_no,
            issues,
            remarks,
            attachment,
            status,
            userBy,
            admin_id,
            modified,
            read_msg,
            read_by_user
        )
        VALUES
        (
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            0,
            1
        )
    `;

        const values = [
            data.token_no,
            data.issues,
            data.remarks,
            data.attachment,
            data.status,
            data.userBy,
            data.admin_id,
            repliedAt
        ];

        const [result] = await db.query(query, values);

        // Ticket Statistics log (never throws)
        await ticketEventModel.record({
            messageId: result.insertId,
            tokenNo: data.token_no,
            eventType: data.admin_id ? 'admin_reply' : 'user_reply',
            userId: data.userBy,
            adminId: data.admin_id,
            eventAt: repliedAt
        });

        // A reply means the admin has seen the thread -- clear "New" for
        // every row of this ticket (same condition getListing/getNewCount
        // check), so the reply alone is sufficient regardless of whether
        // the frontend also calls markAsRead separately.
        await db.query(
            `
            UPDATE tbl_support_ticket
            SET read_msg = 0
            WHERE token_no = ?
            AND status != 'Deleted'
        `,
            [data.token_no]
        );

        return result.insertId;
    }

    // Get Ticket Messages
static async getMessages(token_no) {

    const query = `
        SELECT
            s.id,
            s.token_no,
            s.remarks,
            s.attachment,
            s.status,
            s.modified,
            s.userBy,
            s.admin_id,
            a.user_name AS admin_name
        FROM tbl_support_ticket s
        LEFT JOIN tbl_admin a ON a.id = s.admin_id
        WHERE s.token_no = ?
        AND s.status != 'Deleted'
        ORDER BY s.id ASC
    `;

    const [result] = await db.query(query, [token_no]);

    return result;
}

    static async getNewCount() {
        const query = `
            SELECT COUNT(DISTINCT s.token_no) AS total
            FROM tbl_support_ticket s
            WHERE s.status != 'Deleted' AND s.status != 'Close' AND s.read_msg = 1
        `;
        const [rows] = await db.query(query);
        return (rows && rows[0] && rows[0].total) ? rows[0].total : 0;
    }

    static async closeTicket(token_no, adminId) {
        const closedBy = await closedByAdminAssignments(adminId);
        const query = `
            UPDATE tbl_support_ticket
            SET ${closedBy.sql}status = 'Close', modified = ?, read_msg = 0
            WHERE token_no = ?
            AND status != 'Deleted'
        `;
        const [result] = await db.query(query, [...closedBy.params, getISTTime(), token_no]);
        return result.affectedRows > 0;
    }

    // Name shown for an admin in the ticket pages (the same user_name the thread shows).
    static async getAdminName(adminId) {
        const [rows] = await db.query('SELECT TRIM(user_name) AS user_name FROM tbl_admin WHERE id = ?', [adminId]);
        return rows.length ? rows[0].user_name : null;
    }

}

module.exports = SupportTicketModel;
