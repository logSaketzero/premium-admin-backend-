const AppError = require("../errors/AppError");
const loginBlockModel = require("../models/loginBlockModel");

const EVENT_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCOPES = ["both", "ip", "phone"];

class LoginBlockService {
  async list(params) {
    const status = params.status === "all" ? "all" : "active";
    return loginBlockModel.list({ ...params, status });
  }

  // An admin lets an event's IP and phones log in again before the hour is up.
  async unblock({ eventKey, scope = "both", adminId }) {
    if (!EVENT_KEY.test(String(eventKey || ""))) {
      throw new AppError("A valid block event is required.", 400);
    }
    if (!SCOPES.includes(scope)) {
      throw new AppError("scope must be both, ip or phone.", 400);
    }

    const adminName = (await loginBlockModel.getAdminName(adminId)) || `Admin ${adminId}`;
    const released = await loginBlockModel.unblock({ eventKey, scope, adminId: Number(adminId), adminName });
    if (!released) {
      throw new AppError("Nothing to unblock: it was already unblocked or has ended.", 404);
    }
    return { released, adminName };
  }
}

module.exports = new LoginBlockService();
