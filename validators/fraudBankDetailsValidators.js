const Joi = require('joi');

const addBody = Joi.object({
  fraud_type: Joi.string().valid('upi', 'account').required(),
  value: Joi.string().trim().min(3).max(100).required(),
  note: Joi.string().trim().max(255).allow('', null).optional(),
}).unknown(true);

module.exports = { addBody };
