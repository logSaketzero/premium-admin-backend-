const Joi = require("joi");

// Joi trims and lowercases first (convert: true in middleware/validate.js), then checks format and length.
const changeEmailBody = Joi.object({
  user_id: Joi.number().integer().positive().required(),
  email: Joi.string().trim().lowercase().max(50).email({ tlds: { allow: false } }).required()
    .messages({ "string.email": "Enter a valid email address", "string.empty": "Email is required" }),
});

module.exports = { changeEmailBody };
