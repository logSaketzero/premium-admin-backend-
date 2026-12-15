const Joi = require("joi");

const timePattern = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const updateBody = Joi.object({
  status: Joi.number().integer().valid(0, 1).required(),
  note: Joi.string().allow("", null).optional(),
}).unknown(true);

const autoTimeBody = Joi.object({
  from_time1: Joi.string().pattern(timePattern).allow("", null).optional(),
  to_time1:   Joi.string().pattern(timePattern).allow("", null).optional(),
  from_time2: Joi.string().pattern(timePattern).allow("", null).optional(),
  to_time2:   Joi.string().pattern(timePattern).allow("", null).optional(),
}).unknown(true);

module.exports = { idParam, updateBody, autoTimeBody };
