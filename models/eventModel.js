const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class EventModel {

    async getAllEvents() {
        const query = `
      SELECT
        id,
        event_title,
        DATE_FORMAT(event_date,'%d-%m-%Y') AS event_date,
        images,
        CASE
          WHEN userBy = 1 THEN 'Admin'
          ELSE 'User'
        END AS addedBy
      FROM tbl_events
WHERE status = 1
ORDER BY id DESC
    `;

        const [rows] = await pool.execute(query);
        return rows;
    }

    async deleteEvent(id) {
        const query = `
      UPDATE tbl_events
      SET status = 0
      WHERE id = ? AND status = 1
    `;

          const [result] = await pool.execute(query, [id]);
          return result;
    }

    async addEvent(data) {
    const query = `
      INSERT INTO tbl_events (
        event_title,
        event_date,
        short_description,
        description,
        images,
        seo_keyword,
        seo_description,
        seo_title,
        userBy,
        modified,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `;

  const values = [
    data.event_title,
    data.event_date,
    data.short_description,
    data.description,
    data.images,
    data.seo_keywords,
    data.seo_description,
    data.seo_title,
    data.userBy,
    getISTTime()
  ];

  const [result] = await pool.execute(query, values);

  return result;
    }

     // UPDATE EVENT
    async updateEvent(id, data) {
      const query = `
        UPDATE tbl_events SET
          event_title = ?,
          event_date = ?,
          short_description = ?,
          description = ?,
          images = ?,
          seo_keyword = ?,
          seo_description = ?,
          seo_title = ?,
          userBy = ?,
          modified = ?
        WHERE id = ? AND status = 1
      `;

      const values = [
        data.event_title,
        data.event_date,
        data.short_description,
        data.description,
        data.images,
        data.seo_keywords,
        data.seo_description,
        data.seo_title,
        data.userBy,
        getISTTime(),
        id
      ];

      const [result] = await pool.execute(query, values);
      return result;
    }

    // GET SINGLE EVENT BY ID
    async getEventById(id) {
      const query = `
        SELECT * FROM tbl_events
        WHERE id = ? AND status = 1
      `;

      const [rows] = await pool.execute(query, [id]);
      return rows[0];
    }

}

module.exports = new EventModel();
