const Joi = require("joi");
const { RANGE_VALUES, MAX_CUSTOM_RANGE_DAYS } = require("../utils/timeHelper");

/*
| Validators for GET /api/dashboard/summary
|
| range=custom requires both from/to as plain 'YYYY-MM-DD' strings (NOT
| Joi.date() -- that coerces into a JS Date object which gets timezone-
| shifted by mysql2 on bind and silently breaks exact-day filters).
| Reversed or >7-calendar-day custom ranges are rejected here, before the
| model ever runs a query.
*/
const isoDate = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

const summaryQuerySchema = Joi.object({
  range: Joi.string().valid(...RANGE_VALUES).default("today"),
  from: Joi.when("range", {
    is: "custom",
    then: isoDate.required(),
    otherwise: isoDate.optional(),
  }),
  to: Joi.when("range", {
    is: "custom",
    then: isoDate.required(),
    otherwise: isoDate.optional(),
  }),
}).custom((value, helpers) => {
  if (value.range === "custom" && value.from && value.to) {
    const from = new Date(`${value.from}T00:00:00Z`);
    const to = new Date(`${value.to}T00:00:00Z`);
    if (to < from) {
      return helpers.message("to date must be on or after from date");
    }
    const inclusiveDays = Math.round((to - from) / 86400000) + 1;
    if (inclusiveDays > MAX_CUSTOM_RANGE_DAYS) {
      return helpers.message(`Custom range cannot exceed ${MAX_CUSTOM_RANGE_DAYS} calendar days`);
    }
  }
  return value;
});

module.exports = {
  summaryQuerySchema,
};
