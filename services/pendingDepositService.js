const pendingDepositModel =
  require('../models/pendingDepositModel');
const depositModel = require('../models/depositModel');

class PendingDepositService {

  async getPendingDepositsWithdrawal({
    page,
    limit
  }) {

    page = parseInt(page) || 1;
    limit = parseInt(limit) || 10;

    const offset = (page - 1) * limit;

    const result = await pendingDepositModel
      .getPendingDepositsWithdrawalModel({
        limit,
        offset
      });

    // Same approval state as the Deposit List: a deposit stays on this list until it is fully
    // approved (a super admin, or two admins), so a partly approved one shows yellow "Approved (1/2)".
    const data = await Promise.all(
      result.data.map(async (row) => {
        const state = await depositModel.getDepositApprovalState(row.id);
        const label = await depositModel.getDepositApproversLabel(row.id);
        return {
          ...row,
          color: state.color,
          admin_count: state.admin_count,
          has_super: state.has_super ? 1 : 0,
          approvers_label: label,
        };
      })
    );

    return { ...result, data };
  }
}

module.exports = new PendingDepositService();