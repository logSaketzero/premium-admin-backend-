const Joi = require("joi");

/*
| Validators for Coin Report
|
| CI3 source: superadmin/coin_report + Report_model::{getWalletReportCoin,
| getTotalWalletCoin, getTotalCreditWalletCoin, getTotalDebitWalletCoin}
|
| Filter modes (same shape as Past Matches):
|   day_type = '1' -> single date           (date)
|   day_type = '2' -> date range            (from_date, to_date)
| Optional narrow filters: by_user, short_by (transaction status).
*/

const listingQuerySchema = Joi.object({
  // Required when day_type='1'
  day_type: Joi.string().valid("1", "2").optional(),

  // day_type='1' field
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),

  // day_type='2' fields
  from_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),

  // Optional narrow filters
  by_user: Joi.number().integer().positive().optional(),
  short_by: Joi.string().trim().max(64).allow("").optional(),

  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = {
  listingQuerySchema,
};
