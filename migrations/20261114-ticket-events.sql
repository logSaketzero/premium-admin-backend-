-- Ticket statistics (Manage Tickets > Ticket Statistics): an append-only log of what happened on tickets.
--
-- WHY A LOG: tbl_support_ticket keeps one row per message and cannot answer "how many tickets were created last week" on its
-- own. Users can delete their closed tickets for good (the rows are removed), and closing a ticket from the admin panel
-- rewrites `modified` on every message of the thread, so the old message times are lost. The log is written when a ticket is
-- created, when a user writes again and when an admin replies, and is never changed afterwards, so the numbers keep their
-- history whatever happens to the ticket rows later.
--
--   event_type  created     the first message of a ticket (a new ticket)
--               user_reply  a later message from the user
--               admin_reply a message from an admin (admin_id says which one)
--   event_at    IST wall-clock time of the message (the same clock every ticket column uses)
--   approx      1 = the time is only approximate. Set on events rebuilt from old rows where an admin close had overwritten
--               every message time of the ticket with the closing time. They count as tickets / replies but are left out of
--               the response-time figures.
--
-- Run order: 1. this file  2. deploy the admin API and the user API (they start filling the log).
-- Run it BEFORE the deploy: the back-fill below must be complete before live events are added, so the events stay in order.
-- Safe to run again: the table is created only once and every message is added only once (UNIQUE message_id).

CREATE TABLE IF NOT EXISTS tbl_ticket_event (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  message_id  INT NULL COMMENT 'tbl_support_ticket.id of the message (the row may be deleted later)',
  token_no    VARCHAR(50) NOT NULL,
  event_type  ENUM('created','user_reply','admin_reply') NOT NULL,
  user_id     BIGINT NULL,
  admin_id    INT NULL,
  event_at    DATETIME NOT NULL,
  approx      TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ticket_event_message (message_id),
  KEY idx_ticket_event_at (event_at),
  KEY idx_ticket_event_token (token_no, event_at),
  KEY idx_ticket_event_admin (admin_id, event_at),
  KEY idx_ticket_event_type (event_type, event_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Back-fill from the messages that exist today (oldest first, so the log order follows the message order).
INSERT IGNORE INTO tbl_ticket_event (message_id, token_no, event_type, user_id, admin_id, event_at, approx)
SELECT s.id,
       s.token_no,
       CASE
         WHEN s.id = t.first_id THEN 'created'
         WHEN s.admin_id IS NOT NULL THEN 'admin_reply'
         ELSE 'user_reply'
       END,
       s.userBy,
       s.admin_id,
       s.modified,
       CASE WHEN t.msgs > 1 AND t.distinct_times = 1 AND t.closed = 1 THEN 1 ELSE 0 END
FROM tbl_support_ticket s
JOIN (
  SELECT token_no,
         MIN(id) AS first_id,
         COUNT(*) AS msgs,
         COUNT(DISTINCT modified) AS distinct_times,
         MAX(status = 'Close') AS closed
  FROM tbl_support_ticket
  WHERE token_no IS NOT NULL AND token_no <> ''
  GROUP BY token_no
) t ON t.token_no = s.token_no
ORDER BY s.id;

-- Check: how many events were rebuilt, and how many of them have only an approximate time.
SELECT COUNT(*) AS events, SUM(event_type = 'created') AS tickets, SUM(approx) AS approximate_events FROM tbl_ticket_event;
