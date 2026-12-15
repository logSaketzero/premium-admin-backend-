const loginBlockService = require("../services/loginBlockService");

class LoginBlockController {
  async list(req, res, next) {
    try {
      const { page, limit, status, search } = req.query;
      const result = await loginBlockService.list({ page, limit, status, search });

      return res.status(200).json({
        success: true,
        message: "Login blocks fetched successfully.",
        data: result.rows,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("LoginBlock Controller list Error =>", error);
      return next(error);
    }
  }

  async unblock(req, res, next) {
    try {
      const { event_key: eventKey, scope } = req.body || {};
      const result = await loginBlockService.unblock({ eventKey, scope, adminId: req.user.id });

      return res.status(200).json({
        success: true,
        message: "Unblocked. They can log in again.",
        data: { released: result.released, released_by: result.adminName },
      });
    } catch (error) {
      console.error("LoginBlock Controller unblock Error =>", error);
      return next(error);
    }
  }
}

module.exports = new LoginBlockController();
