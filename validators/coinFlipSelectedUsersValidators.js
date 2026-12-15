const Joi = require("joi");

/*
| Validators for Coin Flip — Selected Users
|
| CI3 source: superadmin/coin_match/coin_flip_trigger_users +
|   save_coin_flip_trigger_users + rem_coin_flip_trigger_user
| Table: tbl_coin_selected_users
*/

const MODES = ["lose_8_games", "lose_until_zero"];

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const listQuery = Joi.object({
  mode: Joi.string().valid(...MODES),
});

const addUserSchema = Joi.object({
  user_id: Joi.number().integer().positive().required(),
  mode: Joi.string().valid(...MODES).default("lose_8_games"),
});

const switchModeSchema = Joi.object({
  user_id: Joi.number().integer().positive().required(),
  mode: Joi.string().valid(...MODES).required(),
});

module.exports = {
  idParam,
  listQuery,
  addUserSchema,
  switchModeSchema,
};
