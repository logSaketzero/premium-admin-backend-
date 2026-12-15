const Joi = require('joi');

const bodySchema = Joi.object({
  bank_name: Joi.string().required(),
  name:      Joi.string().allow('', null).optional(),
  ac_no:     Joi.string().allow('', null).optional(),
  ifsc_code: Joi.string().allow('', null).optional(),
  upi_id:    Joi.string().allow('', null).optional(),
  number:    Joi.string().allow('', null).optional(),
  min_value: Joi.alternatives().try(Joi.number().min(0), Joi.string().allow('')).optional(),
  max_value: Joi.alternatives().try(Joi.number().min(0), Joi.string().allow('')).optional(),
}).unknown(true);

const statusBody = Joi.object({
  status: Joi.number().valid(0, 1).required(),
}).unknown(true);

const blockBody = Joi.object({
  blocked: Joi.number().valid(0, 1).required(),
}).unknown(true);

module.exports = { bodySchema, statusBody, blockBody };
