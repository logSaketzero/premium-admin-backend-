
const pool = require("../config/database");

class ContactModel {
  async updateContactDetails({email, phone, address, website, facebook, twitter, linkedin, instagram, telegram, whatsapp, title, footer_description}) {
    const query = `
      UPDATE tbl_contact_info
        SET email = ?, phone = ?, address = ?, website = ?, facebook = ?, twitter = ?, linkedin = ?, instagram = ?, telegram = ?, whatsapp = ?, title = ?, footer_description = ?
    `;

    const [rows] = await pool.execute(query, [email, phone, address, website, facebook, twitter, linkedin, instagram, telegram, whatsapp, title, footer_description]);
    return rows;
  }

   async getContactDetails() {
    const query = `
        SELECT email, phone, address, website, facebook, twitter, linkedin, instagram, telegram, whatsapp, title, footer_description
        FROM tbl_contact_info
    `;

    const [result] = await pool.execute(query);
    return result;
  }
  
}

module.exports = new ContactModel();