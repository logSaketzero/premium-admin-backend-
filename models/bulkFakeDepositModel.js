const db = require('../config/database');
const { rejectPendingRequestsForFakeDeposit } = require('../utils/fakeDepositRequestRejection');

class BulkFakeDepositModel {
  async updateBulkFakeDeposit({ deposit_ids, fake_deposit, admin_id = null }) {

    const placeholders = deposit_ids.map(() => '?').join(',');
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Only users whose deposit is becoming fake need request rejection.
      const [users] = Number(fake_deposit) === 1
        ? await conn.query(
          `SELECT DISTINCT user_id
             FROM tbl_deposit_list
            WHERE id IN (${placeholders})
              AND IFNULL(fake_deposit, 0) = 0`,
          deposit_ids
        )
        : [[]];

      const [result] = await conn.query(
        `UPDATE tbl_deposit_list
            SET fake_deposit = ?
          WHERE id IN (${placeholders})`,
        [fake_deposit, ...deposit_ids]
      );

      for (const user of users) {
        // eslint-disable-next-line no-await-in-loop
        await rejectPendingRequestsForFakeDeposit(conn, user.user_id, admin_id);
      }

      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
}

module.exports = new BulkFakeDepositModel();
