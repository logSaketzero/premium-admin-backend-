const depositStatusService = require('../services/depositStatusService');

class DepositStatusController {
  async changeStatus(req, res) {
    try {
      const { id, expected_verified } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Deposit id is required',
        });
      }
      const result = await depositStatusService.changeStatus({
        id,
        admin_id: req.user?.id || null,
        expectedVerified: expected_verified,
      });

      return res.status(200).json({
        success: true,
        message: 'Deposit status updated successfully',
        data: result,
      });
    } catch (err) {
      console.error('Deposit Status Error =>', err);

      return res.status(err.statusCode || 500).json({
        success: false,
        code: err.errorCode,
        message: err.message || 'Internal Server Error',
      });
    }
  }
}

module.exports = new DepositStatusController();