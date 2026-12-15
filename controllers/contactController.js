const contactService = require("../services/contactService");

class ContactController {
  async updateContactDetails(req, res, next) {
    try {
      const { email, phone, address, title } = req.body;

      if (!email || !phone || !address || !title) {
        return res.status(400).json({
          success: false,
          message: "Mandatory field missing",
        });
      }

      const result = await contactService.updateContactDetails(req.body);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
  async getContactDetails(req, res, next) {
    try {
      const result = await contactService.getContactDetails();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new ContactController();
