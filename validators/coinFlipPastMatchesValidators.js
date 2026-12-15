const Joi = require("joi");

/*
| Validators for Coin Flip — Past Matches
| Mirrors gamingAdminReact zod schemas in
|   src/features/coin-flip-past-matches/data/schema.ts
|
| CI3 has two filter modes:
|   day_type = '1'  -> single date + time range  (date, from_time, to_time)
|   day_type = '2'  -> date range                 (from_date, to_date)
*/

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const listingQuerySchema = Joi.object({
  day_type: Joi.string().valid("1", "2").optional(),

  // day_type = 1 fields
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  from_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  to_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).optional(),

  // day_type = 2 fields
  from_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),

  page: Joi.number().integer().min(1).default(1),
  // Default = 10 latest past matches when no filter is applied.
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = {
  idParam,
  listingQuerySchema,
};
