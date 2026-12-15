const winnerService = require("../services/winnerService");

class WinnerController {
  async getWinners(req, res, next) {
    try {
      const result = await winnerService.getWinners(req.query);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getWinnerUsers(req, res, next) {
    try {
      const result = await winnerService.getWinnerUsers(
        Number(req.params.winId),
        req.query
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getBetStatus(req, res, next) {
    try {
      const result = await winnerService.getBetStatus();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateBetStatus(req, res, next) {
    try {
      const result = await winnerService.updateBetStatus(req.body.on_off);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getMatchesForWinner(req, res, next) {
    try {
      const result = await winnerService.getMatchesForWinner();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getMatchTeams(req, res, next) {
    try {
      const result = await winnerService.getMatchTeams(Number(req.params.matchId));
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async addWinner(req, res, next) {
    try {
      const result = await winnerService.addWinner(req.body, req.user?.id);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateWinner(req, res, next) {
    try {
      const result = await winnerService.updateWinner(
        Number(req.params.winId),
        req.body,
        req.user?.id
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async resetWinner(req, res, next) {
    try {
      const result = await winnerService.resetWinner(
        Number(req.params.winId),
        req.user?.id
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async archiveWinner(req, res, next) {
    try {
      const result = await winnerService.archiveWinner(Number(req.params.winId));
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new WinnerController();
