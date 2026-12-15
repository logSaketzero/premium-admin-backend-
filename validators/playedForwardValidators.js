const Joi = require("joi");

const listQuery = Joi.object({
  match_id: Joi.number().integer().positive().required(),
});

module.exports = { listQuery };
