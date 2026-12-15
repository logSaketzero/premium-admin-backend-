const pool = require("../config/database");

class AdminModel {

//This function finds a user in the database using username and returns the user data
  async findByUsername(username) {
    const query = `
      SELECT id, name, user_name, user_password, email, status
      FROM tbl_admin
      WHERE TRIM(user_name) = ?
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [username]);

    return rows[0] || null;
  }

//tbl_admin table me se user find karo jiska id match kare"
  async findById(userId) {
    const query = `
      SELECT id, name, user_name, user_password, email, status
      FROM tbl_admin
      WHERE id = ?
      LIMIT 1
    `;

    const [rows] = await pool.execute(query, [userId]);

    return rows[0] || null;
  }

//This function updates the user’s password in the database using hashed password
  async updatePassword(userId, hashedPassword) {
    const query = `
      UPDATE tbl_admin
      SET user_password = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [hashedPassword, userId]);

    return result;
  }
}

module.exports = new AdminModel();
