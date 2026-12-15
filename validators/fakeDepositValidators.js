const Joi = require('joi');

const listQuery = Joi.object({
  page:      Joi.number().integer().min(1).optional(),
  limit:     Joi.number().integer().min(1).max(100).optional(),
  by_user:   Joi.number().integer().positive().optional(),
  day_type:  Joi.string().valid('1', '2').optional(),
  ddate:     Joi.string().isoDate().optional(),
  from_time: Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
  to_time:   Joi.string().pattern(/^\d{2}:\d{2}$/).optional(),
  from_date: Joi.string().isoDate().optional(),
  to_date:   Joi.string().isoDate().optional(),
}).unknown(true);

module.exports = { listQuery };
