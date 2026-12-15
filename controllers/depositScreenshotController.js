const depositScreenshotService = require('../services/depositScreenshotService');

class DepositScreenshotController {

  async getScreenshot(req, res) {
    try {

      const { id } = req.params;

      const data = await depositScreenshotService.getScreenshot(id);

      return res.json({
        success: true,
        data
      });

    } catch (err) {

      return res.status(404).json({
        success: false,
        message: err.message
      });

    }
  }
}

module.exports = new DepositScreenshotController();