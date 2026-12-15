const Joi = require('joi');

const listQuery = Joi.object({
  page:      Joi.number().integer().min(1).optional(),
  limit:     Joi.number().integer().min(1).max(100).optional(),
  admin_by:  Joi.number().integer().positive().optional(),
  user_id:   Joi.number().integer().positive().optional(),
  status:    Joi.string().valid('1', '2').optional(),
  day_type:  Joi.string().valid('1', '2').optional(),
  ddate:     Joi.string().isoDate().optional(),
  from_date: Joi.string().isoDate().optional(),
  to_date:   Joi.string().isoDate().optional(),
  q:         Joi.string().trim().max(100).allow('').optional(),
  sort:      Joi.string().valid('amount_asc', 'amount_desc').optional(),
}).unknown(true);

module.exports = { listQuery };
