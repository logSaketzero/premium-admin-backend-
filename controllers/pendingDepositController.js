const pendingDepositService = require('../services/pendingDepositService');

class PendingDepositController {

  async pendingDepositsWithdrawal(req, res) {
    try {

      const {
        page = 1,
        limit = 10
      } = req.query;

      const response =
        await pendingDepositService.getPendingDepositsWithdrawal({
          page,
          limit
        });

      return res.status(200).json({
        success: true,
        message: 'Pending deposits fetched successfully',
        ...response
      });

    } catch (error) {

      console.error('Pending Deposit Withdrawal Error =>', error);

      return res.status(500).json({
        success: false,
        message: error.message || 'Internal server error'
      });
    }
  }
}

module.exports = new PendingDepositController();