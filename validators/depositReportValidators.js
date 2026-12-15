const Joi = require('joi');

const listQuery = Joi.object({
  page:       Joi.number().integer().min(1).optional(),
  limit:      Joi.number().integer().min(1).max(100).optional(),
  day_type:   Joi.string().valid('1', '2').optional(),
  ddate:      Joi.string().isoDate().optional(),
  from_date:  Joi.string().isoDate().optional(),
  to_date:    Joi.string().isoDate().optional(),
  min_amount: Joi.number().min(0).optional(),
  max_amount: Joi.number().min(0).optional(),
}).unknown(true);

module.exports = { listQuery };
