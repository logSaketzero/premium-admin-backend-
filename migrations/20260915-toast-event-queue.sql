-- Durable per-user toast event queue backing the Socket.IO push pipeline.
-- Producers (admin backend, user backend) insert rows with is_delivered = 0.
-- The user backend Socket.IO server replays undelivered rows from the last 24h
-- to a user on (re)connect; the client ACKs each shown toast, flipping
-- is_delivered to 1. Rows older than 24h that are still undelivered are
-- silently marked delivered on replay so long-offline users don't get spammed.
CREATE TABLE IF NOT EXISTS tbl_toast_event (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT NOT NULL,
    type         VARCHAR(64) NOT NULL,
    payload      JSON NULL,
    is_delivered TINYINT(1) NOT NULL DEFAULT 0,
    created      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivered_at DATETIME NULL,
    INDEX idx_user_undelivered (user_id, is_delivered),
    INDEX idx_created (created)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
