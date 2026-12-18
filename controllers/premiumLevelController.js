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

  async warnMany(req, res, next) {
    try {
      const result = await service.warnMany(req.body?.userIds, Number(req.user?.id) || null);
      const msg =
        `Warned ${result.warned} member${result.warned === 1 ? "" : "s"}` +
        (result.skipped.length ? `, skipped ${result.skipped.length} (already warned or not eligible).` : ".");
      return ok(res, result, msg);
    } catch (error) {
      return next(error);
    }
  }

  async change(req, res, next) {
    try {
      const { action } = req.params;
      const result = await service.change(req.params.userId, action, {
        adminId: Number(req.user?.id) || null,
        note: req.body?.note,
        fromLevel: typeof req.body?.fromLevel === "string" ? req.body.fromLevel : undefined,
      });
      const messages = {
        warn: "The user now sees this month's target.",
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
