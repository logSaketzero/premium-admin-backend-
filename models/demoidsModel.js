const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class DemoidsModel {
  // Fetch active demo sites (where is_deleted = 0) ordered by id DESC
  async getDemoSites() {
    try {
      const query = `
        SELECT site_name, id
        FROM tbl_demo_sites
        WHERE is_deleted = 0
        ORDER BY id DESC
      `;
      const [rows] = await pool.query(query);
      return rows;
    } catch (error) {
      console.error("DemoidsModel.getDemoSites Error =>", error);
      throw error;
    }
  }

  // Fetch full details of demo sites with optional siteId filtering
  async getDemoSiteListing(siteId = null) {
    try {
      let query = `
        SELECT
          id,
          site_name,
          site_link,
          site_logo,
          site_info,
          status
        FROM tbl_demo_sites
        WHERE is_deleted = 0
      `;

      const params = [];

      if (siteId) {
        query += " AND id = ?";
        params.push(Number(siteId));
      }

      query += " ORDER BY id DESC";

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error("DemoidsModel.getDemoSiteListing Error =>", error);
      throw error;
    }
  }

  // Update status of a demo site
  async updateStatus(id, status) {
    try {
      const query = `
        UPDATE tbl_demo_sites
        SET status = ?
        WHERE id = ?
      `;

      const [result] = await pool.query(query, [status, id]);

      return result.affectedRows > 0;
    } catch (error) {
      console.error("DemoidsModel.updateStatus Error =>", error);
      throw error;
    }
  }

  // Soft delete a demo site
  async deleteDemoSite(id) {
    try {
      const query = `
        UPDATE tbl_demo_sites
        SET is_deleted = 1, updated_at = ?
        WHERE id = ? AND is_deleted = 0
      `;
      const [result] = await pool.query(query, [getISTTime(), Number(id)]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error("DemoidsModel.deleteDemoSite Error =>", error);
      throw error;
    }
  }

  // Get a demo site by its name (to check duplicates)
  async getSiteByName(siteName, excludeSiteId = null) {
    try {
      let query = `
        SELECT id FROM tbl_demo_sites
        WHERE LOWER(TRIM(site_name)) = LOWER(TRIM(?))
          AND is_deleted = 0
      `;
      const params = [siteName.trim()];

      if (excludeSiteId !== null) {
        query += ' AND id <> ?';
        params.push(Number(excludeSiteId));
      }

      query += ' LIMIT 1';
      const [rows] = await pool.query(query, params);
      return rows[0] || null;
    } catch (error) {
      console.error("DemoidsModel.getSiteByName Error =>", error);
      throw error;
    }
  }

  // Insert a new demo site
  async addDemoSite(data) {
    try {
      const { site_name, site_link, site_logo, site_info, admin_id } = data;
      const query = `
        INSERT INTO tbl_demo_sites
        (site_name, site_link, site_logo, site_info, status, admin_id, created_at)
        VALUES (?, ?, ?, ?, 1, ?, ?)
      `;
      const [result] = await pool.query(query, [
        site_name.trim(),
        site_link.trim(),
        site_logo,
        site_info.trim(),
        admin_id,
        getISTTime()
      ]);
      return result;
    } catch (error) {
      console.error("DemoidsModel.addDemoSite Error =>", error);
      throw error;
    }
  }

  // Get a demo site by its ID
  async getSiteById(id) {
    try {
      const query = `
        SELECT id, site_name, site_link, site_logo, site_info, status
        FROM tbl_demo_sites
        WHERE id = ? AND is_deleted = 0
        LIMIT 1
      `;
      const [rows] = await pool.query(query, [Number(id)]);
      return rows[0] || null;
    } catch (error) {
      console.error("DemoidsModel.getSiteById Error =>", error);
      throw error;
    }
  }

  // Update a demo site record
  async updateDemoSite(id, data) {
    try {
      const { site_name, site_link, site_logo, site_info } = data;

      let query = "UPDATE tbl_demo_sites SET ";
      const updateFields = [];
      const params = [];

      if (site_name !== undefined) {
        updateFields.push("site_name = ?");
        params.push(site_name.trim());
      }
      if (site_link !== undefined) {
        updateFields.push("site_link = ?");
        params.push(site_link.trim());
      }
      if (site_logo !== undefined) {
        updateFields.push("site_logo = ?");
        params.push(site_logo);
      }
      if (site_info !== undefined) {
        updateFields.push("site_info = ?");
        params.push(site_info.trim());
      }

      updateFields.push("updated_at = ?");
      params.push(getISTTime());

      query += updateFields.join(", ") + " WHERE id = ? AND is_deleted = 0";
      params.push(Number(id));

      const [result] = await pool.query(query, params);
      return result.affectedRows > 0;
    } catch (error) {
      console.error("DemoidsModel.updateDemoSite Error =>", error);
      throw error;
    }
  }
}

module.exports = new DemoidsModel();
