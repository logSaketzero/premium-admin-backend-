const service = require('../services/matchCuttingService');

class MatchCuttingController {
  async searchMatches(req, res, next) {
    try {
      const data = await service.searchMatches(req.query.q);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async getCutMatches(req, res, next) {
    try {
      const data = await service.getCutMatches();
      res.json({ success: true, data });
    } catch (err) { next(err); }
  }

  async performCut(req, res, next) {
    try {
      const { match_id, from_date, from_time } = req.body;
      const result = await service.performCut({ matchId: match_id, fromDate: from_date, fromTime: from_time });
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }

  async previewUndo(req, res, next) {
    try {
      const data = await service.previewUndo(req.params.matchId);
      res.json({ success: true, ...data });
    } catch (err) { next(err); }
  }

  async saveUndo(req, res, next) {
    try {
      const result = await service.saveUndo(req.body.match_id);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }
}

module.exports = new MatchCuttingController();
