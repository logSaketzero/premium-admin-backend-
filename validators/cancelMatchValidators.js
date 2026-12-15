const Joi = require("joi");

/*
| Validators for Cancel Matches (action endpoints)
|
| CI3 source: superadmin/Upcoming_match::parchive (Mark as Past)
|             superadmin/Upcoming_match::cancelMatchUndo (Undo Match Cancel)
*/

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

module.exports = {
  idParam,
};
