-- Durable per-admin toast event queue backing the admin-panel Socket.IO
-- push pipeline. Mirrors tbl_toast_event but keyed by admin_id.
-- Producers (user backend, admin backend itself) insert rows with
-- is_delivered = 0. The admin Socket.IO server replays undelivered rows
-- from the last 24h on (re)connect; the client ACKs each shown toast.
CREATE TABLE IF NOT EXISTS tbl_admin_toast_event (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    admin_id     INT NOT NULL,
    type         VARCHAR(64) NOT NULL,
    payload      JSON NULL,
    is_delivered TINYINT(1) NOT NULL DEFAULT 0,
    created      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivered_at DATETIME NULL,
    INDEX idx_admin_undelivered (admin_id, is_delivered),
    INDEX idx_created (created)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
