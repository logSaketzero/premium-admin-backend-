const bankDetailsModel = require('../models/bankDetailsModel');
const AppError = require('../errors/AppError');

const BLOCKED_MESSAGE = 'This bank detail is blocked. Unblock it before making any change.';

// The model's edit / status / delete only touch a record that is NOT blocked. A write that matched
// no row is therefore either "no such record" (unchanged behaviour: nothing happens) or a blocked
// record, which must be refused loudly instead of being reported as done.
async function refuseIfBlocked(id, result) {
  if (result.affectedRows > 0) return result;
  if ((await bankDetailsModel.getBlockedFlag(id)) === 1) {
    const err = new AppError(BLOCKED_MESSAGE, 409);
    err.errorCode = 'BANK_DETAIL_BLOCKED';
    throw err;
  }
  return result;
}

class BankDetailsService {
  async list() {
    return bankDetailsModel.getAll();
  }

  async create(body, userId, qrCode) {
    return bankDetailsModel.create({
      userBy: userId,
      bank_name: body.bank_name,
      name: body.name,
      ac_no: body.ac_no,
      ifsc_code: body.ifsc_code,
      upi_id: body.upi_id,
      number: body.number,
      min_value: body.min_value,
      max_value: body.max_value,
      qr_code: qrCode,
    });
  }

  async update(id, body, userId, qrCode) {
    return refuseIfBlocked(id, await bankDetailsModel.update(id, {
      userBy: userId,
      bank_name: body.bank_name,
      name: body.name,
      ac_no: body.ac_no,
      ifsc_code: body.ifsc_code,
      upi_id: body.upi_id,
      number: body.number,
      min_value: body.min_value,
      max_value: body.max_value,
      qr_code: qrCode,
    }));
  }

  async updateStatus(id, status) {
    return refuseIfBlocked(id, await bankDetailsModel.updateStatus(id, status));
  }

  async remove(id) {
    return refuseIfBlocked(id, await bankDetailsModel.remove(id));
  }

  // Block / unblock one record. Allowed on a blocked record (that is how it gets unblocked).
  async setBlocked(id, blocked) {
    if (!(await bankDetailsModel.hasBlockColumn())) {
      throw new AppError(
        'Blocking is not available yet: the bank details block migration has not been run on this database.',
        503
      );
    }
    if ((await bankDetailsModel.getBlockedFlag(id)) === null) {
      throw new AppError('Bank detail not found.', 404);
    }
    return bankDetailsModel.setBlocked(id, blocked);
  }
}

module.exports = new BankDetailsService();
