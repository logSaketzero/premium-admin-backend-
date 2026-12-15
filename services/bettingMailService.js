const bettingMailModel = require("../models/bettingMailModel");

class BettingMailService {
  async getCurrentThreshold() {
    const data = await bettingMailModel.getCurrentThreshold();

    if (!data) {
      return {
        success: false,
        message: "No active threshold amount found",
        data: {},
        statusCode: 404
      };
    }

    return {
      success: true,
      message: "Current threshold amount fetched successfully",
      data
    };
  }

  async createBettingMail(body, user) {
    const rawThresholdAmount = body.thresholdAmount;
    const thresholdAmount = Number(rawThresholdAmount);

    if (
      rawThresholdAmount === undefined ||
      rawThresholdAmount === null ||
      rawThresholdAmount === "" ||
      !Number.isInteger(thresholdAmount) ||
      thresholdAmount <= 0 ||
      thresholdAmount > 2147483647
    ) {
      return {
        success: false,
        message: "Threshold amount must be a valid amount",
        data: {},
        statusCode: 400
      };
    }

    const thresholdId = await bettingMailModel.updateThreshold({
      thresholdAmount,
      userBy: user.id
    });

    if (!thresholdId) {
      return {
        success: false,
        message: "Threshold setting not found",
        data: {},
        statusCode: 404
      };
    }

    const data = await bettingMailModel.getBettingMailById(thresholdId);

    return {
      success: true,
      message: "Threshold amount updated successfully",
      data,
      statusCode: 200
    };
  }
}

module.exports = new BettingMailService();
