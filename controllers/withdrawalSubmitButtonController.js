const withdrawalSubmitButtonService = require("../services/withdrawalSubmitButtonService");

class WithdrawalSubmitButtonController {
  async getAll(req, res, next) {
    try {
      const result = await withdrawalSubmitButtonService.getAll();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = Number(req.params.id);
      const { note, status } = req.body;
      const result = await withdrawalSubmitButtonService.update(id, { note, status });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateAutoTime(req, res, next) {
    try {
      const id = Number(req.params.id);
      const { from_time1, to_time1, from_time2, to_time2 } = req.body;
      const result = await withdrawalSubmitButtonService.updateAutoTime(id, {
        from_time1, to_time1, from_time2, to_time2,
      });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new WithdrawalSubmitButtonController();
