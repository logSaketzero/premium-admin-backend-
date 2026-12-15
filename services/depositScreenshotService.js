const depositScreenshotModel = require('../models/depositScreenshotModel');

class DepositScreenshotService {
  async getScreenshot(id) {

    const data = await depositScreenshotModel.getScreenshot(id);

    if (!data) {
      throw new Error('Screenshot not found');
    }

    return data;
  }
}

module.exports = new DepositScreenshotService();