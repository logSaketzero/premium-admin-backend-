const Joi = require('joi');

// "W&D with Screenshot" (method 2) deposits (trans_type 2) carry the
// transaction ID the admin entered: exactly 5 digits. It becomes the deposit's
// Transaction ID (Deposit List, user Deposit History). Other combinations
// don't use it, so it is dropped rather than rejected.
const transactionId = Joi.when('method', {
  is: 2,
  then: Joi.when('trans_type', {
    is: 2,
    then: Joi.string()
      .pattern(/^\d{5}$/)
      .required()
      .messages({
        'any.required': 'Transaction ID is required',
        'string.empty': 'Transaction ID is required',
        'string.pattern.base': 'Transaction ID must be exactly 5 digits',
      }),
    otherwise: Joi.any().strip(),
  }),
  otherwise: Joi.any().strip(),
});

const saveBody = Joi.object({
  user_id:        Joi.number().integer().positive().required(),
  method:         Joi.number().valid(1, 2, 3).required(),
  trans_type:     Joi.number().valid(1, 2).required(),
  amount:         Joi.number().positive().required(),
  reasons:        Joi.string().allow('', null).optional(),
  transfer_id:    Joi.string().allow('', null).optional(),
  transaction_id: transactionId,
  // Set to 1 when the admin confirms the "Transaction ID already exists" popup
  confirm_duplicate: Joi.boolean().truthy('1').falsy('0').optional(),
}).unknown(true);

module.exports = { saveBody };
