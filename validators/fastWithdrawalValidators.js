const Joi = require("joi");

const updateBody = Joi.object({
  status: Joi.number().integer().valid(1, 2).required(),
  amount: Joi.number().min(0).allow(null).optional(),
  charge: Joi.number().min(0).allow(null).optional(),
  duration: Joi.number().integer().min(0).allow(null).optional(),
}).unknown(true);

module.exports = { updateBody };
