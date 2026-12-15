const authService = require("../services/authService");

class AuthController {
  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);

      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async refreshToken(req, res, next) {
    try {
      const result = await authService.refreshToken(req.body);

      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async logout(req, res, next) {
    try {
      const result = await authService.logout(req.body);

      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async changePassword(req, res, next) {
    try {
      const result = await authService.changePassword(req.user.id, req.body);

      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getMe(req, res, next) {
    try {
      const result = await authService.getMe(req.user.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}
module.exports = new AuthController();
