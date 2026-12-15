const db = require("../config/database");

// Append-only log behind Ticket Statistics (table created by migrations/20261114-ticket-events.sql). Writing to it must
// never break a ticket reply: any failure (for example the table not created yet) is only logged, and not on every call.
let lastErrorLoggedAt = 0;

class TicketEventModel {
  // eventType: 'created' | 'user_reply' | 'admin_reply'. eventAt: the IST "YYYY-MM-DD HH:mm:ss" stored on the message.
  async record({ messageId, tokenNo, eventType, userId, adminId, eventAt }) {
    try {
      await db.query(
        `INSERT IGNORE INTO tbl_ticket_event (message_id, token_no, event_type, user_id, admin_id, event_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [messageId || null, tokenNo, eventType, userId || null, adminId || null, eventAt]
      );
    } catch (error) {
      if (Date.now() - lastErrorLoggedAt > 5 * 60 * 1000) {
        lastErrorLoggedAt = Date.now();
        console.error("TicketEvent record failed (ticket statistics miss this event):", error.message);
      }
    }
  }

  // [start, end) are IST "YYYY-MM-DD HH:mm:ss" strings.
  async getSummary(start, end) {
    const [[row]] = await db.query(
      `SELECT
         COALESCE(SUM(event_type = 'created'), 0) AS new_tickets,
         COUNT(DISTINCT token_no) AS active_tickets,
         COUNT(DISTINCT CASE WHEN event_type = 'admin_reply' THEN token_no END) AS replied_tickets,
         COALESCE(SUM(approx = 1), 0) AS approximate_events
       FROM tbl_ticket_event
       WHERE event_at >= ? AND event_at < ?`,
      [start, end]
    );
    return row;
  }

  // Tickets created in the range that no admin has replied to (so far, whenever the reply came).
  async getUnansweredNewTickets(start, end) {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM tbl_ticket_event c
       WHERE c.event_type = 'created' AND c.event_at >= ? AND c.event_at < ?
         AND NOT EXISTS (
           SELECT 1 FROM tbl_ticket_event r WHERE r.token_no = c.token_no AND r.event_type = 'admin_reply'
         )`,
      [start, end]
    );
    return Number(row.total) || 0;
  }

  async getDaily(start, end) {
    const [rows] = await db.query(
      `SELECT DATE_FORMAT(event_at, '%Y-%m-%d') AS day,
              SUM(event_type = 'created') AS new_tickets,
              COUNT(DISTINCT CASE WHEN event_type = 'admin_reply' THEN token_no END) AS replied_tickets
       FROM tbl_ticket_event
       WHERE event_at >= ? AND event_at < ?
       GROUP BY day
       ORDER BY day`,
      [start, end]
    );
    return rows;
  }

  // Per admin: the distinct tickets they replied to in the range, and how many replies that took.
  async getAdminReplyCounts(start, end) {
    const [rows] = await db.query(
      `SELECT admin_id,
              COUNT(DISTINCT token_no) AS tickets,
              COUNT(*) AS replies
       FROM tbl_ticket_event
       WHERE event_type = 'admin_reply' AND admin_id IS NOT NULL AND event_at >= ? AND event_at < ?
       GROUP BY admin_id`,
      [start, end]
    );
    return rows;
  }

  async getTokensWithAdminReply(start, end) {
    const [rows] = await db.query(
      `SELECT DISTINCT token_no
       FROM tbl_ticket_event
       WHERE event_type = 'admin_reply' AND event_at >= ? AND event_at < ?`,
      [start, end]
    );
    return rows.map((row) => row.token_no);
  }

  // Every event of the given tickets in the order they happened. The time comes back as text and is parsed by the caller
  // (a Date would be shifted by the server's time zone).
  async getEventsOfTickets(tokenNos) {
    if (!tokenNos.length) return [];
    const [rows] = await db.query(
      `SELECT id, token_no, event_type, admin_id, approx,
              DATE_FORMAT(event_at, '%Y-%m-%d %H:%i:%s') AS event_at
       FROM tbl_ticket_event
       WHERE token_no IN (?)
       ORDER BY token_no, event_at, id`,
      [tokenNos]
    );
    return rows;
  }

  async getAdminNames(adminIds) {
    if (!adminIds.length) return new Map();
    const [rows] = await db.query("SELECT id, TRIM(user_name) AS user_name FROM tbl_admin WHERE id IN (?)", [adminIds]);
    return new Map(rows.map((row) => [Number(row.id), row.user_name]));
  }
}

module.exports = new TicketEventModel();
