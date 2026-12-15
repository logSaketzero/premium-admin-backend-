const pool = require("../config/database");

class BettingMailModel {
  async updateThreshold(data) {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [rows] = await connection.execute(`
        SELECT id
        FROM tbl_betting_mail
        ORDER BY id ASC
        LIMIT 1
        FOR UPDATE
      `);

      if (!rows[0]) {
        await connection.rollback();
        return null;
      }

      const thresholdId = rows[0].id;

      await connection.execute(
        `
          DELETE FROM tbl_betting_mail
          WHERE id <> ?
        `,
        [thresholdId]
      );

      await connection.execute(
        `
          UPDATE tbl_betting_mail
          SET
            threshold_amount = ?,
            status = 1,
            userBy = ?
          WHERE id = ?
        `,
        [data.thresholdAmount, data.userBy, thresholdId]
      );

      await connection.commit();
      return thresholdId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getBettingMailById(id) {
    const query = `
      SELECT
        id,
        threshold_amount,
        status,
        userBy,
        created
      FROM tbl_betting_mail
      WHERE id = ?
    `;

    const [rows] = await pool.execute(query, [id]);
    return rows[0] || null;
  }

  async getCurrentThreshold() {
    const query = `
      SELECT
        id,
        threshold_amount,
        status,
        userBy,
        created
      FROM tbl_betting_mail
      ORDER BY id ASC
      LIMIT 1
    `;

    const [rows] = await pool.execute(query);
    return rows[0] || null;
  }
}

module.exports = new BettingMailModel();
