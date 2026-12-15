const Joi = require("joi");

// The list is not paginated: every record is returned. Old clients that still
// send page / pageSize / limit are tolerated (unknown keys are allowed) and
// those values are simply ignored.
const listQuery = Joi.object({
  match_id: Joi.number().integer().positive().required(),
}).unknown(true);

module.exports = { listQuery };
