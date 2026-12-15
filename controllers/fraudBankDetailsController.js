const fraudBankDetailsService = require('../services/fraudBankDetailsService');

class FraudBankDetailsController {
  async list(req, res, next) {
    try {
      const data = await fraudBankDetailsService.list();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async add(req, res, next) {
    try {
      await fraudBankDetailsService.add(req.body, req.user.id);
      res.status(201).json({ success: true, message: 'Added to the fraud list.' });
    } catch (err) {
      next(err);
    }
  }

  async remove(req, res, next) {
    try {
      await fraudBankDetailsService.remove(req.params.id);
      res.json({ success: true, message: 'Removed from the fraud list.' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new FraudBankDetailsController();
