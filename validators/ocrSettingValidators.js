const Joi = require("joi");

const updateBody = Joi.object({
  engine: Joi.string().lowercase().valid("python", "google").required(),
});

module.exports = { updateBody };
