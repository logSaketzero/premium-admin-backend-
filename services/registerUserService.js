const registerUserModel = require("../models/registerUserModel");
const trackUsersService = require("./trackUsersService");
const AppError = require("../errors/AppError");

class RegisterUserService {
  async getBlockedIps() {
    try {
      return await registerUserModel.getBlockedIps();
    } catch (error) {
      throw error;
    }
  }

  async getDuplicateIps() {
    try {
      return await registerUserModel.getDuplicateIps();
    } catch (error) {
      throw error;
    }
  }

  async getRegisteredUsersList(filters) {
    // Track Users category filter: NEW, SUPER_ACTIVE, ACTIVE, PASSIVE or INACTIVE (see utils/trackUsersSql.js)
    const trackCategory = filters.track_category || filters.trackCategory;
    try {
      if (trackCategory) {
        if (!trackUsersService.isCategory(trackCategory)) {
          throw new AppError("Invalid Track Users category.", 400);
        }
        // the category filter reads the same activity snapshot as the dashboard: make sure it exists and is not stale
        await trackUsersService.ensureSnapshot();
      }
      return await registerUserModel.getRegisteredUsersList(filters);
    } catch (error) {
      throw trackCategory ? trackUsersService.translateError(error) : error;
    }
  }

  async getTrafficSources() {
    try {
      return await registerUserModel.getTrafficSources();
    } catch (error) {
      throw error;
    }
  }

  async suggestIpAddresses(searchQuery) {
    try {
      return await registerUserModel.suggestIpAddresses(searchQuery);
    } catch (error) {
      throw error;
    }
  }

  async toggleBlockIp(data) {
    try {
      return await registerUserModel.toggleBlockIp(data);
    } catch (error) {
      throw error;
    }
  }

  async updateUserStatus(data) {
    try {
      return await registerUserModel.updateUserStatus(data);
    } catch (error) {
      throw error;
    }
  }

  async changeUserPassword(data) {
    try {
      return await registerUserModel.changeUserPassword(data);
    } catch (error) {
      throw error;
    }
  }

  async changeUserEmail(data) {
    return registerUserModel.changeUserEmail(data);
  }

  async allowPrimaryAccount(data) {
    return registerUserModel.allowPrimaryAccount(data);
  }

  async getUserAccountData(uid) {
    try {
      return await registerUserModel.getUserAccountData(uid);
    } catch (error) {
      throw error;
    }
  }

  async getPrimaryAccountDetails(id) {
    try {
      return await registerUserModel.getPrimaryAccountDetails(id);
    } catch (error) {
      throw error;
    }
  }

  async getAccountHistory(userId) {
    try {
      return await registerUserModel.getAccountHistory(userId);
    } catch (error) {
      throw error;
    }
  }

  async getUserWalletHistory(params) {
    try {
      return await registerUserModel.getUserWalletHistory(params);
    } catch (error) {
      throw error;
    }
  }

  async getUserBonusHistory(params) {
    try {
      return await registerUserModel.getUserBonusHistory(params);
    } catch (error) {
      throw error;
    }
  }

  async getReferralHistory(uid) {
    try {
      return await registerUserModel.getReferralHistory(uid);
    } catch (error) {
      throw error;
    }
  }

  async getDuplicateUsers(userId) {
    try {
      return await registerUserModel.getDuplicateUsers(userId);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new RegisterUserService();
