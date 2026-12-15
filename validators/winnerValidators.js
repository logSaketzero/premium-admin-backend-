const Joi = require("joi");

/*
| Validators for Winner List
|
| CI3 source: superadmin/Winner::filter (listing) +
|             superadmin/Winner::wlist  (per-winner user list)
*/

const listQuery = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(200).default(10),
  limit: Joi.number().integer().min(1).max(200),
  search: Joi.string().allow("", null).max(150),
  match_id: Joi.number().integer().positive(),
  day_type: Joi.string().valid("1", "2", "").allow(null),
  ddate: Joi.date().iso().allow("", null),
  from_date: Joi.date().iso().allow("", null),
  to_date: Joi.date().iso().allow("", null),
})
  .unknown(true)
  .custom((value, helpers) => {
    if (value.day_type === "1" && !value.ddate) {
      return helpers.error("any.custom", {
        message: "ddate is required when day_type=1",
      });
    }
    if (value.day_type === "2" && (!value.from_date || !value.to_date)) {
      return helpers.error("any.custom", {
        message: "from_date and to_date are required when day_type=2",
      });
    }
    return value;
  });

const winIdParam = Joi.object({
  winId: Joi.number().integer().positive().required(),
});

const winnerUsersQuery = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(200).default(10),
  limit: Joi.number().integer().min(1).max(200),
}).unknown(true);

const matchIdParam = Joi.object({
  matchId: Joi.number().integer().positive().required(),
});

const addWinnerBody = Joi.object({
  match_id: Joi.number().integer().positive().required(),
  team_id:  Joi.number().integer().positive().required(),
});

const betStatusBody = Joi.object({
  on_off: Joi.string().valid("0", "1").required(),
});

const updateWinnerBody = Joi.object({
  team_id: Joi.number().integer().positive().required(),
});

module.exports = {
  listQuery,
  winIdParam,
  winnerUsersQuery,
  matchIdParam,
  addWinnerBody,
  betStatusBody,
  updateWinnerBody,
};
