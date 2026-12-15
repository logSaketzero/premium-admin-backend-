const userBankAccountFieldService = require("../services/userBankAccountFieldService");

class UserBankAccountFieldController {
  async getAccountFields(req, res, next) {
    try {
      const result = await userBankAccountFieldService.getAccountFields();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateAccountFields(req, res, next) {
    try {
      const result = await userBankAccountFieldService.updateAccountFields(req.body);
      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new UserBankAccountFieldController();
