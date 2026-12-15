const Joi = require("joi");

/*
| Validators for the Withdrawal-Review tooling (Slice C).
|
| Endpoints:
|   PUT    /notes/:withdrawalId        -> saveNote
|   GET    /notes/:withdrawalId/last   -> getLastNote (params only)
|   PATCH  /:id/toggle-bet-status      -> toggleBetStatus (params only)
|   PATCH  /:id/toggle-archive         -> toggleArchive (params only)
|   PATCH  /:id/toggle-highlight       -> toggleHighlight (params only)
|   POST   /assign-admin               -> assignAdmin
|   POST   /bulk-assign                -> bulkAssign
|   POST   /auto-cancel-fast           -> autoCancelFast (no body)
|   GET    /archive                    -> listArchive (query)
*/

const idParam = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const withdrawalIdParam = Joi.object({
  withdrawalId: Joi.number().integer().positive().required(),
});

const saveNoteSchema = Joi.object({
  note: Joi.string().trim().allow("").max(2000).required(),
});

const assignAdminSchema = Joi.object({
  // null/0 = unassign
  withdrawal_admin: Joi.alternatives()
    .try(Joi.number().integer().min(0), Joi.valid(null))
    .required(),
  withdrawal_ids: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .required(),
});

const bulkAssignSchema = Joi.object({
  // amount range, inclusive
  min: Joi.number().min(0).required(),
  max: Joi.number().greater(Joi.ref("min")).required(),
  admins: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .required(),
});

const listArchiveSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(20),
  admin_id: Joi.number().integer().positive().optional(),
  search: Joi.string().trim().allow("").optional(),
});

module.exports = {
  idParam,
  withdrawalIdParam,
  saveNoteSchema,
  assignAdminSchema,
  bulkAssignSchema,
  listArchiveSchema,
};
