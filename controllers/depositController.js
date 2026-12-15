const depositService = require('../services/depositService');

class DepositController {

  async getDepositList(req, res) {

    try {

      const result = await depositService.getDeposits({
        ...req.query,
        // Always taken from the login, never from the query string.
        viewerAdminId: req.user && req.user.id
      });

      return res.status(200).json({
        success: true,
        message: 'Deposit list fetched successfully',
        ...result
      });

    } catch (error) {

      console.log('Deposit List Error =>', error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  async getDepositUsersDropdown(req, res) {

    try {

      const result = await depositService.getDepositUsersDropdown(
        req.query.search || ''
      );

      return res.status(200).json({
        success: true,
        data: result
      });

    } catch (error) {

      console.log('Dropdown Error =>', error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // --- Deposit Approval (migrated from PHP Wallet::getverifiedStatus) ---

  async verify(req, res) {
    try {
      const { id, expected } = req.body;
      const adminId = req.user?.id || null;

      const result = await depositService.verify(id, adminId, expected);

      return res.status(200).json(result);

    } catch (error) {

      console.log('Deposit Verify Error =>', error);

      return res.status(error.statusCode || 500).json({
        success: false,
        code: error.errorCode,
        message: error.message
      });
    }
  }

  // --- Bulk Approval (migrated from PHP Wallet::getVerifiedStatusAll) ---

  async verifyAll(req, res) {
    try {
      const { depositIds } = req.body;
      const adminId = req.user?.id || null;

      const result = await depositService.verifyAll(depositIds, adminId);

      return res.status(200).json(result);

    } catch (error) {

      console.log('Deposit Verify All Error =>', error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // --- Approvers (migrated from PHP Wallet::deposit_approvers) ---

  async getApprovers(req, res) {
    try {
      const { depositId } = req.params;

      const result = await depositService.getApprovers(depositId);

      return res.status(200).json(result);

    } catch (error) {

      console.log('Deposit Approvers Error =>', error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = new DepositController();
