const cancelMatchService = require("../services/cancelMatchService");

class CancelMatchController {
  async getCancelMatches(req, res, next) {
    try {
      const result = await cancelMatchService.getCancelMatches(req.query);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getCancelUsers(req, res, next) {
    try {
      const result = await cancelMatchService.getCancelUsers(
        req.params.matchId,
        req.query
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async markAsPast(req, res, next) {
    try {
      const result = await cancelMatchService.markAsPast(req);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async undoCancel(req, res, next) {
    try {
      const result = await cancelMatchService.undoCancel(req);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new CancelMatchController();
