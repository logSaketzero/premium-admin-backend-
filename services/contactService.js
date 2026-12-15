const contactModel = require("../models/contactModel");

class ContactService {
  async updateContactDetails({email, phone, address, website, facebook, twitter, linkedin, instagram, telegram, whatsapp, title, footer_description}) {

 
    
    const data = await contactModel.updateContactDetails({email, phone, address, website, facebook, twitter, linkedin, instagram, telegram, whatsapp, title, footer_description});

    return {
      success: true,
      message: "Contact details updated successfully",
      data
    };
  }
  async getContactDetails() {
    const data = await contactModel.getContactDetails();

    return {
      success: true,
      message: "Contact details fetched successfully",
      data
    };
  }
}

module.exports = new ContactService();
