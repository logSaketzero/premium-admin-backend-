const { getISTTime } = require('./timeHelper');

const FAKE_DEPOSIT_REJECTION_REASON = 'Deposit marked fake';

/**
 * Reject only requests which are still pending. This is called from the same
 * transaction that marks a deposit fake, so neither action can persist alone.
 */
async function rejectPendingRequestsForFakeDeposit(conn, userId, adminId) {
  const updatedAt = getISTTime();

  const [transferResult] = await conn.query(
    `UPDATE tbl_transfer_requests
       SET status = 'rejected',
           rejection_reason = ?,
           admin_id = ?,
           updated_at = ?,
           in_process = 0
     WHERE user_id = ?
       AND status = 'pending'`,
    [FAKE_DEPOSIT_REJECTION_REASON, adminId || null, updatedAt, Number(userId)]
  );

  const [matchIdResult] = await conn.query(
    `UPDATE tbl_match_id_reqs
       SET status = 'rejected',
           rejection_reason = ?,
           admin_id = ?,
           updated_at = ?,
           in_process = 0
     WHERE user_id = ?
       AND status = 'pending'`,
    [FAKE_DEPOSIT_REJECTION_REASON, adminId || null, updatedAt, Number(userId)]
  );

  return {
    rejectedTransferRequests: Number(transferResult.affectedRows || 0),
    rejectedMatchIdRequests: Number(matchIdResult.affectedRows || 0),
  };
}

module.exports = {
  FAKE_DEPOSIT_REJECTION_REASON,
  rejectPendingRequestsForFakeDeposit,
};
