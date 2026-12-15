const mysql = require("mysql2/promise");

const {
  DB_HOST,
  DB_PORT,
  DB_USERNAME,
  DB_PASSWORD,
  DB_NAME,
  DB_CONNECTION_LIMIT
} = process.env;

const pool = mysql.createPool({
  host: DB_HOST || "localhost",
  port: Number(DB_PORT) || 3306,
  user: DB_USERNAME,
  password: DB_PASSWORD,
  database: DB_NAME || "gaming_rewamp",
  waitForConnections: true,
  connectionLimit: Number(DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  dateStrings: ["DATE", "DATETIME", "TIMESTAMP"]

});


(async () => {
  try {
    await pool.query("SELECT 1");
    console.log("✅ DB CONNECTED");

    // Warn if the win_id index is missing — run the statement below manually
    // during a low-traffic window to fix slow winner-users queries:
    //   ALTER TABLE tbl_transaction_history ADD INDEX idx_th_win_id (win_id);
    const [[{ cnt }]] = await pool.query(
      `SELECT COUNT(*) AS cnt
         FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name   = 'tbl_transaction_history'
          AND index_name   = 'idx_th_win_id'`
    );
    if (cnt === 0) {
      console.warn("⚠️  Missing index on tbl_transaction_history(win_id). Run manually:");
      console.warn("    ALTER TABLE tbl_transaction_history ADD INDEX idx_th_win_id (win_id);");
    }
  } catch (error) {
    console.error("❌ DB NOT CONNECTED", error);
  }
})();

module.exports = pool;
