const CoinFlipSelectedUsersModel = require("../models/coinFlipSelectedUsersModel");
const AppError = require("../errors/AppError");

const VALID_MODES = ["lose_8_games", "lose_until_zero"];

class CoinFlipSelectedUsersService {

  static async getActiveSelectedUsers(mode) {
    return CoinFlipSelectedUsersModel.getActiveSelectedUsers(mode);
  }

  static async addUser(req) {
    const { user_id, mode = "lose_8_games" } = req.body;

    if (!VALID_MODES.includes(mode)) {
      throw new AppError("Invalid mode.", 400);
    }

    let inserted, id;
    try {
      ({ inserted, id } = await CoinFlipSelectedUsersModel.addUser(user_id, mode));
    } catch (error) {
      // ER_DUP_ENTRY on the active_user_id unique index -- two concurrent
      // adds for the same user raced past the app-level NOT EXISTS check.
      if (error.code === "ER_DUP_ENTRY") {
        throw new AppError("User is already present in the list.", 409);
      }
      throw error;
    }

    if (!inserted) {
      throw new AppError("User is already present in the list.", 409);
    }

    return { id, user_id, mode };
  }

  static async removeUser(req) {
    const id = Number(req.params.id);
    const removed = await CoinFlipSelectedUsersModel.softRemoveUser(id);
    if (!removed) {
      throw new AppError("Selected user not found.", 404);
    }
    return { id };
  }

  /*
  | switchMode(req)
  |
  | Moves a user already on one list onto the other, atomically. If the
  | user has no active row at all, this is NOT a valid way to add them
  | fresh -- callers should use the regular add-user endpoint for that
  | (switchMode's whole purpose is a safe *transition*, not first entry).
  */
  static async switchMode(req) {
    const user_id = Number(req.body.user_id);
    const { mode } = req.body;

    if (!VALID_MODES.includes(mode)) {
      throw new AppError("Invalid mode.", 400);
    }

    const { switched, id } = await CoinFlipSelectedUsersModel.switchMode(user_id, mode);

    if (!switched && !id) {
      throw new AppError("User is not currently on either list.", 404);
    }

    if (!switched && id) {
      throw new AppError("User is already in that mode.", 409);
    }

    return { id, user_id, mode };
  }
}

module.exports = CoinFlipSelectedUsersService;
