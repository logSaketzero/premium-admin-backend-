const fs = require('fs');
const addWdService = require('../services/addWdService');

class AddWdController {
  async list(req, res, next) {
    try {
      const result = await addWdService.list(req.query);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async getUserBalance(req, res, next) {
    try {
      const balance = await addWdService.getUserBalance(req.params.userId);
      res.json({ success: true, balance });
    } catch (err) {
      next(err);
    }
  }

  async save(req, res, next) {
    try {
      const screenshot = req.file?.filename || null;
      const result = await addWdService.save(req.body, req.user.id, screenshot);
      const savedAs = result && result.savedAs;
      // An exact repeat of an earlier Transaction ID is saved under a "-<n>" ID: say which.
      const renamed = savedAs && savedAs !== req.body.transaction_id;
      res.status(201).json({
        success: true,
        message: renamed
          ? `Transaction added successfully. It is saved in the Deposit List as ${savedAs}.`
          : 'Transaction added successfully.',
        data: { transaction_id: savedAs || null },
      });
    } catch (err) {
      // The upload middleware has already stored the screenshot; a rejected
      // submission (e.g. a Transaction ID that already exists) must not leave
      // it behind.
      if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});

      // The Transaction ID is already in the Deposit List: tell the admin panel
      // which one and whether the admin may carry on, so it can ask.
      if (err.errorCode === 'DUPLICATE_TRANSACTION_ID') {
        return res.status(err.statusCode || 409).json({
          success: false,
          code: err.errorCode,
          message: err.message,
          data: err.details || {},
        });
      }
      next(err);
    }
  }
}

module.exports = new AddWdController();
