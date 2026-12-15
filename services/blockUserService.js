const blockUserModel = require("../models/blockUserModel");

class BlockUserService {
  async getBlockUserList(params) {
    try {
      return await blockUserModel.getBlockUserList(params);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new BlockUserService();
