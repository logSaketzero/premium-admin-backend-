const fakeDepositService = require('../services/fakeDepositService');

class FakeDepositController {

  async updateFakeDeposit(req, res, next) {

    try {

      const result = await fakeDepositService.updateFakeDeposit({
        ...req.body,
        admin_id: req.admin?.id || null
      });

      return res.json({
        success: true,
        message: 'Fake deposit updated successfully',
        data: result
      });

    } catch (err) {

      return res.status(500).json({
        success: false,
        message: err.message
      });
    }
  }

  async markFakeDeposit(req, res, next) {
    try {
      const { depositId, userId } = req.body;
      const userBy = req.user?.id || null;

      const result = await fakeDepositService.markFakeDeposit({ depositId, userId, userBy });

      if (result && result.success) {
        return res.json({ success: true, message: 'success', data: result });
      }

      if (result && result.reason === 'already_marked') {
        return res.json({ success: false, message: 'already marked as fake' });
      }

      if (result && result.reason === 'deposit_not_found') {
        return res.json({ success: false, message: 'deposit not found' });
      }

      return res.status(500).json({ success: false, message: 'internal server error' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  async walletZeroChkbox(req, res, next) {
    try {
      const { depositIds, userId } = req.body;
      const userBy = req.user?.id || null;

      const result = await fakeDepositService.walletZeroChkbox({ depositIds, userId, userBy });

      if (result && result.status === 'success') {
        return res.json({ success: true, message: 'success', data: result });
      }

      return res.status(500).json({ success: false, message: 'internal server error' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  async fakeDepositAction(req, res, next) {
    try {
      const { depositId, userId, action } = req.body;
      const userBy = req.user?.id || null;

      const result = await fakeDepositService.fakeDepositAction({ depositId, userId, action, userBy });

      if (result && result.status === 'success') {
        return res.json({ success: true, message: 'success', data: result });
      }

      if (result && result.status === 'already_marked') {
        return res.json({ success: false, message: 'already marked as fake' });
      }

      if (result && result.status === 'deposit_not_found') {
        return res.json({ success: false, message: 'deposit not found' });
      }

      return res.status(500).json({ success: false, message: 'internal server error' });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
  }

  async walletZero(req, res, next) {
    try {
      const { depositId, userId } = req.body;
      const userBy = req.user?.id || null;

      const result = await fakeDepositService.walletZero({ depositId, userId, userBy });

      if (result && result.status === 'success') {
        return res.json({ success: true, message: 'success', data: result });
      }

      if (result && result.status === 'already_marked') {
        return res.json({ success: false, message: 'already marked as fake' });
      }

      if (result && result.status === 'deposit_not_found') {
        return res.json({ success: false, message: 'deposit not found' });
      }

      return res.status(500).json({ success: false, message: 'internal server error' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  async walletZeroBlock(req, res, next) {
    try {
      const { depositId, userId } = req.body;
      const userBy = req.user?.id || null;

      const result = await fakeDepositService.walletZeroBlock({ depositId, userId, userBy });

      if (result && result.status === 'success') {
        return res.json({ success: true, message: 'success', data: result });
      }

      if (result && result.status === 'already_marked') {
        return res.json({ success: false, message: 'already marked as fake' });
      }

      if (result && result.status === 'deposit_not_found') {
        return res.json({ success: false, message: 'deposit not found' });
      }

      if (result && result.status === 'internal_server_error') {
        return res.status(500).json({ success: false, message: result.message || 'internal server error' });
      }

      return res.status(500).json({ success: false, message: 'internal server error' });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  async getList(req, res, next) {
    try {
      const result = await fakeDepositService.getList(req.query);
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  }
}

module.exports = new FakeDepositController();