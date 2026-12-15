const bulkFakeDepositService = require('../services/bulkFakeDepositService');

class BulkFakeDepositController {

  async updateBulkFakeDeposit(req, res) {

    try {

      const result = await bulkFakeDepositService.updateBulkFakeDeposit({
        ...req.body,
        admin_id: req.user?.id || null,
      });

      return res.json({
        success: true,
        message: 'Bulk fake deposit updated successfully',
        data: result
      });

    } catch (err) {

      return res.status(500).json({
        success: false,
        message: err.message
      });
    }
  }
}

module.exports = new BulkFakeDepositController();
