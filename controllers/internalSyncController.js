const syncService = require("../services/internalSyncService");

class InternalSyncController {
  async team(req, res, next) {
    try {
      const data = await syncService.syncTeam(req.body);
      return res.json({ status: true, message: `Team ${req.body.operation} synchronized successfully`, data });
    } catch (error) { return next(error); }
  }

  async match(req, res, next) {
    try {
      const data = await syncService.syncMatch(req.body);
      return res.json({ status: true, message: `Match ${req.body.operation} synchronized successfully`, data });
    } catch (error) { return next(error); }
  }
}

module.exports = new InternalSyncController();
