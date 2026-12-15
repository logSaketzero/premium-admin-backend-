const Joi = require("joi");

const updateBody = Joi.object({
  status: Joi.number().integer().valid(0, 1).required(),
  title: Joi.string().allow("", null).optional(),
  date: Joi.string().isoDate().allow("", null).optional(),
  time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .allow("", null)
    .optional(),
}).unknown(true);

module.exports = { updateBody };
