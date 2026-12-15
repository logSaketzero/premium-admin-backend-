const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");
const validate = require("../middleware/validate");

const coinFlipSelectedUsersController = require("../controllers/coinFlipSelectedUsersController");
const {
  idParam,
  listQuery,
  addUserSchema,
  switchModeSchema,
} = require("../validators/coinFlipSelectedUsersValidators");

router.use(protect);

// Active selected users (joined with tbl_registration). ?mode= filters to
// one list; omitted returns both modes together.
router.get(
  "/listing",
  requirePermission(["coin_flip_select_users_access", "coin_flip_select_users_listing"]),
  validate({ query: listQuery }),
  coinFlipSelectedUsersController.getListing
);

// Add a user to a trigger list (atomic, returns 409 if already active
// under either mode). Body: { user_id, mode? } -- mode defaults to
// 'lose_8_games' for backward compatibility with the original endpoint.
router.post(
  "/",
  requirePermission("coin_flip_select_users_add-users"),
  validate(addUserSchema),
  coinFlipSelectedUsersController.addUser
);

// Move a user already on one list onto the other, atomically (old row
// deactivated + new row inserted in one transaction, counter reset).
// Body: { user_id, mode } -- mode is the TARGET mode.
router.patch(
  "/switch-mode",
  requirePermission("coin_flip_select_users_add-users"),
  validate(switchModeSchema),
  coinFlipSelectedUsersController.switchMode
);

// Soft-remove (is_active = 0)
router.delete(
  "/:id",
  requirePermission("coin_flip_select_users_remove"),
  validate({ params: idParam }),
  coinFlipSelectedUsersController.removeUser
);

module.exports = router;
