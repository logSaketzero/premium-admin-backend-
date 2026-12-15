const lockUser = async (connection, userId) => {
  const [rows] = await connection.execute(
    `
      SELECT id
      FROM tbl_registration
      WHERE id = ?
      FOR UPDATE
    `,
    [userId]
  );

  if (!rows.length) {
    throw new Error("User not found");
  }
};

const lockUsers = async (connection, userIds) => {
  if (!userIds.length) {
    return;
  }

  const [rows] = await connection.query(
    `
      SELECT id
      FROM tbl_registration
      WHERE id IN (?)
      FOR UPDATE
    `,
    [userIds]
  );

  if (rows.length !== userIds.length) {
    throw new Error("One or more users were not found");
  }
};

const getLatestWalletBalance = async (connection, userId) => {
  const [rows] = await connection.execute(
    `
      SELECT total_amount
      FROM tbl_transaction_history
      WHERE user_id = ?
      ORDER BY trans_id DESC
      LIMIT 1
    `,
    [userId]
  );

  return Number(rows?.[0]?.total_amount || 0);
};

module.exports = {
  lockUser,
  lockUsers,
  getLatestWalletBalance,
};
