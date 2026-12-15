const service = require("../services/premiumLevelService");

const ok = (res, data, message = "OK") => res.status(200).json({ success: true, message, data });

class PremiumLevelController {
  async list(req, res, next) {
    try {
      return ok(res, await service.listMembers(req.query));
    } catch (error) {
      return next(error);
    }
  }

  async log(req, res, next) {
    try {
      return ok(res, await service.listLog(req.query));
    } catch (error) {
      return next(error);
    }
  }

  async history(req, res, next) {
    try {
      return ok(res, await service.getHistory(req.params.userId));
    } catch (error) {
      return next(error);
    }
  }

  async change(req, res, next) {
    try {
      const { action } = req.params;
      const result = await service.change(req.params.userId, action, {
        adminId: Number(req.user?.id) || null,
        month: req.body?.month,
        note: req.body?.note,
      });
      const messages = {
        warn: "The user now sees the target for that month.",
        unwarn: "The warning was removed.",
        demote: `The user is now ${result.levelName}.`,
        promote: `The user is now ${result.levelName}.`,
      };
      return ok(res, result, messages[action]);
    } catch (error) {
      return next(error);
    }
  }

  async getSettings(req, res, next) {
    try {
      return ok(res, { settings: await service.getSettings(), benefits: await service.getBenefits() });
    } catch (error) {
      return next(error);
    }
  }

  async saveSettings(req, res, next) {
    try {
      return ok(res, await service.saveSettings(req.body, Number(req.user?.id) || null), "Saved.");
    } catch (error) {
      return next(error);
    }
  }

  async setBenefit(req, res, next) {
    try {
      const { code } = req.params;
      const { level, on } = req.body || {};
      return ok(res, await service.setBenefit(code, level, on), "Saved.");
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new PremiumLevelController();
