const CoinFlipSelectedUsersService = require("../services/coinFlipSelectedUsersService");

class CoinFlipSelectedUsersController {

  static async getListing(req, res, next) {
    try {
      const { mode } = req.query;
      const rows = await CoinFlipSelectedUsersService.getActiveSelectedUsers(mode);
      return res.status(200).json({
        success: true,
        message: "Selected users fetched successfully.",
        count: rows.length,
        data: rows,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async addUser(req, res, next) {
    try {
      const data = await CoinFlipSelectedUsersService.addUser(req);
      return res.status(201).json({
        success: true,
        message: "User added to Coin Flip trigger list.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async removeUser(req, res, next) {
    try {
      const data = await CoinFlipSelectedUsersService.removeUser(req);
      return res.status(200).json({
        success: true,
        message: "User removed from Coin Flip trigger list.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async switchMode(req, res, next) {
    try {
      const data = await CoinFlipSelectedUsersService.switchMode(req);
      return res.status(200).json({
        success: true,
        message: "User switched to the new mode.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = CoinFlipSelectedUsersController;
