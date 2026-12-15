const fraudBankDetailsModel = require('../models/fraudBankDetailsModel');
const AppError = require('../errors/AppError');

class FraudBankDetailsService {
  list() {
    return fraudBankDetailsModel.getAll();
  }

  async add({ fraud_type: fraudType, value, note }, adminId) {
    const added = await fraudBankDetailsModel.add({ fraudType, value, note, adminId });
    if (!added) {
      throw new AppError(
        `This ${fraudType === 'upi' ? 'UPI ID' : 'account number'} is already in the fraud list.`,
        409
      );
    }
  }

  async remove(id) {
    const removed = await fraudBankDetailsModel.remove(id);
    if (!removed) throw new AppError('Fraud record not found.', 404);
  }

  // For the withdrawal Transfer popup. Never throws: if the table is not there yet (migration not run) or the
  // lookup fails, the transfer must still work, so the answer is simply "no match".
  async matchesForWithdrawal({ upiId, accountNumber }) {
    try {
      return await fraudBankDetailsModel.findMatches({ upiId, accountNumber });
    } catch (err) {
      console.log('Fraud bank details lookup failed =>', err.code || err.message);
      return [];
    }
  }
}

module.exports = new FraudBankDetailsService();
