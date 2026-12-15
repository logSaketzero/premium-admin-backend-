const db = require('../config/database');

class DepositStatusModel {
  // Flips a deposit between approved / pending.
  //
  // `expectedVerified` (optional, 0 or 1) is the status the admin was looking
  // at when they clicked. The flip is only applied if the deposit still has
  // that status -- in one atomic UPDATE -- otherwise a click on an out-of-date
  // list would flip it back the wrong way (e.g. un-approve a deposit someone
  // else had just approved) and the caller gets a 409 instead.
  async changeStatus({ id, admin_id, expectedVerified }) {
    try {
      const hasExpected =
        expectedVerified !== undefined && expectedVerified !== null && expectedVerified !== '';

      const [rows] = await db.execute(
        `
        SELECT verified
        FROM tbl_deposit_list
        WHERE id = ?
        `,
        [Number(id)]
      );

      if (!rows.length) {
        throw new Error('Deposit not found');
      }

      const fromStatus = hasExpected ? Number(expectedVerified) : Number(rows[0].verified);
      const newStatus = fromStatus === 1 ? 0 : 1;

      const [result] = await db.execute(
        `
        UPDATE tbl_deposit_list
        SET
          verified = ?,
          admin_id = ?
        WHERE id = ?
          AND verified = ?
        `,
        [
          newStatus,
          admin_id,
          Number(id),
          fromStatus,
        ]
      );

      if (result.affectedRows === 0) {
        const error = new Error(
          'The status of this deposit has already changed. Please refresh the page to get the latest details.'
        );
        error.statusCode = 409;
        error.errorCode = 'STATUS_CHANGED';
        throw error;
      }

      return {
        id,
        verified: newStatus,
        affectedRows: result.affectedRows,
      };
    } catch (err) {
      throw err;
    }
  }
}

module.exports = new DepositStatusModel();
