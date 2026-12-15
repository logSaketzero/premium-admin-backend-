const Joi = require("joi");

/*
| Validators for Coin Flip — Current Matches
| Mirrors the zod schemas in
|   gamingAdminReact/src/features/coin-flip-current-matches/data/schema.ts
*/

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const updateMatchSchema = Joi.object({
  match_title: Joi.string().trim().min(1).max(255).required(),
  match_sub_title: Joi.string().trim().max(255).allow("", null).optional(),

  match_date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required(),
  match_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .required(),
  win_ratio: Joi.number().min(0).max(100).precision(2).required(),

  // CI3 radio: Head / Tail / Automatic
  result: Joi.string().valid("Head", "Tail", "Automatic").required(),
});

module.exports = {
  idParam,
  updateMatchSchema,
};
