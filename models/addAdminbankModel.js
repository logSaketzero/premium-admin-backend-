const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const AppError = require("../errors/AppError");

class AddAdminbankModel {

  // Insert one or more bank accounts for the selected admin
  async addAdminBanks(adminId, bankNames) {
    const query = `
      INSERT INTO tbl_admin_bank_accounts
        (admin_id, bank_name, status, created_at)
      VALUES ?
    `;

    const now = new Date();

    const values = bankNames.map((bankName) => [
      adminId,
      bankName.trim(),
      1,          // Active / Not Deleted
      now
    ]);

    const [result] = await pool.query(query, [values]);
    return result;
  }

  // Fetch bank accounts listing with optional filters (admin_id, bank_name)
  async getBankAccountsListing(filters = {}) {
    let query = `
      SELECT
        ab.id AS bank_id,
        ab.bank_name,
        ab.admin_id,
        a.name AS admin_name,
        a.user_name
      FROM tbl_admin_bank_accounts ab
      LEFT JOIN tbl_admin a ON ab.admin_id = a.id
      WHERE ab.status = 1
    `;
    const params = [];

    if (filters.admin_id !== undefined && filters.admin_id !== null && filters.admin_id !== "") {
      query += ` AND ab.admin_id = ?`;
      params.push(Number(filters.admin_id));
    }

    if (filters.bank_name !== undefined && filters.bank_name !== null && filters.bank_name !== "") {
      query += ` AND ab.bank_name LIKE ?`;
      params.push(`%${filters.bank_name}%`);
    }

    query += ` ORDER BY ab.id DESC`;

    const [rows] = await pool.query(query, params);
    return rows;
  }

  // Fetch all active bank accounts for a specific admin, joined with today's balance entry
  async getAdminBanksByAdminId(adminId) {
    const query = `
      SELECT
          b.id,
          b.bank_name,
          e.balance AS today_balance,
          e.image AS today_image
      FROM tbl_admin_bank_accounts b
      LEFT JOIN tbl_bank_balance_entries e
          ON e.bank_account_id = b.id
         AND DATE(e.created_at) = CURDATE()
      WHERE b.admin_id = ?
      AND b.status = 1
      ORDER BY b.bank_name ASC
    `;

    const [rows] = await pool.query(query, [adminId]);
    return rows;
  }

  // Transactional update of bank accounts and balance entries
  async updateBankAccountsTransaction(adminId, isSuperAdmin, data) {
    const { bankIds, bankNames, bankDeletes, bankBalances, bankImages } = data;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      for (let key = 0; key < bankNames.length; key++) {
        const name = (bankNames[key] || "").trim();
        const id = bankIds[key] ? Number(bankIds[key]) : null;
        const del = bankDeletes[key] ? Number(bankDeletes[key]) : 0;
        const bal = bankBalances[key] !== undefined && bankBalances[key] !== null && String(bankBalances[key]).trim() !== "" ? bankBalances[key] : null;
        const image_name = bankImages[key] || null;

        let bank_id = null;

        // 1. SOFT DELETE (Super Admin only)
        if (del === 1 && id) {
          if (isSuperAdmin) {
            await connection.query(
              "UPDATE tbl_admin_bank_accounts SET status = 0, updated_at = ? WHERE id = ?",
              [getISTTime(), id]
            );
          }
          continue;
        }

        // 2. UPDATE BANK ACCOUNT DETAILS (Super Admin only)
        if (id) {
          if (isSuperAdmin) {
            await connection.query(
              "UPDATE tbl_admin_bank_accounts SET bank_name = ?, updated_at = ? WHERE id = ?",
              [name, getISTTime(), id]
            );
          }
          bank_id = id;
        }
        // 3. INSERT NEW BANK ACCOUNT (Super Admin only)
        else if (name !== "" && isSuperAdmin) {
          const [insertResult] = await connection.query(
            "INSERT INTO tbl_admin_bank_accounts (admin_id, bank_name, status, created_at, updated_at) VALUES (?, ?, 1, ?, ?)",
            [adminId, name, getISTTime(), getISTTime()]
          );
          bank_id = insertResult.insertId;
        }

        if (!bank_id) continue;

        // 4. BANK BALANCE (TODAY ONLY) (Normal Admin + Super Admin)
        if (bal !== null) {
          // Check if balance entry exists for today
          const [existingRows] = await connection.query(
            "SELECT id, image FROM tbl_bank_balance_entries WHERE bank_account_id = ? AND DATE(created_at) = CURDATE() LIMIT 1",
            [bank_id]
          );
          const existing = existingRows[0] || null;

          // Block normal admin edit if balance already submitted today
          if (!isSuperAdmin && existing) {
            throw new AppError("Balance already submitted for today.", 400);
          }

          if (existing) {
            if (isSuperAdmin) {
              await connection.query(
                "UPDATE tbl_bank_balance_entries SET balance = ?, image = ?, updated_at = ? WHERE id = ?",
                [bal, image_name || existing.image, getISTTime(), existing.id]
              );
            }
          } else {
            // Insert balance entry
            await connection.query(
              "INSERT INTO tbl_bank_balance_entries (admin_id, bank_account_id, balance, image, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL)",
              [adminId, bank_id, bal, image_name, getISTTime()]
            );

            // Insert morning balance entry
            await connection.query(
              "INSERT INTO tbl_bank_balance_difference (admin_id, bank_account_id, morning_balance, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
              [adminId, bank_id, bal, getISTTime(), getISTTime()]
            );
          }
        }
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = new AddAdminbankModel();
