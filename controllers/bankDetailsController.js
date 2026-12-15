const fs = require('fs');
const bankDetailsService = require('../services/bankDetailsService');

class BankDetailsController {
  async list(req, res, next) {
    try {
      const data = await bankDetailsService.list();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const qrCode = req.file?.filename || null;
      await bankDetailsService.create(req.body, req.user.id, qrCode);
      res.status(201).json({ success: true, message: 'Bank detail added successfully.' });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const qrCode = req.file?.filename || null;
      await bankDetailsService.update(req.params.id, req.body, req.user.id, qrCode);
      res.json({ success: true, message: 'Bank detail updated successfully.' });
    } catch (err) {
      // The upload middleware already stored the new QR image; an edit refused because the record
      // is blocked must not leave that file behind.
      if (err.errorCode === 'BANK_DETAIL_BLOCKED' && req.file?.path) {
        fs.unlink(req.file.path, () => {});
      }
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      await bankDetailsService.updateStatus(req.params.id, req.body.status);
      res.json({ success: true, message: 'Status updated successfully.' });
    } catch (err) {
      next(err);
    }
  }

  async setBlocked(req, res, next) {
    try {
      const blocked = Number(req.body.blocked) === 1;
      await bankDetailsService.setBlocked(req.params.id, blocked);
      res.json({
        success: true,
        message: blocked ? 'Bank detail blocked successfully.' : 'Bank detail unblocked successfully.',
      });
    } catch (err) {
      next(err);
    }
  }

  async remove(req, res, next) {
    try {
      await bankDetailsService.remove(req.params.id);
      res.json({ success: true, message: 'Bank detail deleted successfully.' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new BankDetailsController();
