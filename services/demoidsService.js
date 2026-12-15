const demoidsModel = require("../models/demoidsModel");

class DemoidsService {
  // Service handler to fetch active demo sites list
  async getDemoSites() {
    const data = await demoidsModel.getDemoSites();
    return {
      success: true,
      message: "Demo sites fetched successfully",
      data
    };
  }

  // Service handler to fetch demo site listings with optional filter
  async getDemoSiteListing(siteId = null) {
    const data = await demoidsModel.getDemoSiteListing(siteId);
    return {
      success: true,
      message: "Demo site listing fetched successfully",
      data
    };
  }

  // Toggle/update status of a demo site
  async toggleDemoidStatus(id, status) {
    const success = await demoidsModel.updateStatus(id, status);
    if (!success) {
      return {
        success: false,
        message: "Failed to update demo site status or site not found"
      };
    }
    return {
      success: true,
      message: "Status Updated Successfully!"
    };
  }

  // Delete a demo site
  async deleteDemoSite(id) {
    const success = await demoidsModel.deleteDemoSite(id);
    if (!success) {
      return {
        success: false,
        message: "Delete Failed or Record Already Deleted!"
      };
    }
    return {
      success: true,
      message: "Demo Site Deleted Successfully!"
    };
  }

  // Add a new demo site
  async addDemoSite(body, file, user) {
    const { site_name, site_link, site_info } = body;

    // Validate required fields
    if (
      !site_name || site_name.trim() === "" ||
      !site_link || site_link.trim() === "" ||
      !site_info || site_info.trim() === ""
    ) {
      return {
        success: false,
        message: "All fields are required!"
      };
    }

    // Validate logo
    if (!file) {
      return {
        success: false,
        message: "Site logo is required!"
      };
    }

    // Duplicate site check
    const existingSite = await demoidsModel.getSiteByName(site_name);
    if (existingSite) {
      return {
        success: false,
        message: "Site already exists!"
      };
    }

    // Insert new site
    const result = await demoidsModel.addDemoSite({
      site_name,
      site_link,
      site_logo: file.filename,
      site_info,
      admin_id: user.id
    });

    if (result && result.insertId) {
      return {
        success: true,
        message: "Demo Site Added Successfully!",
        data: {
          id: result.insertId,
          site_name,
          site_link,
          site_logo: file.filename,
          site_info
        }
      };
    }

    return {
      success: false,
      message: "Something went wrong!"
    };
  }

  // Update an existing demo site
  async updateDemoSite(id, body, file) {
    // 1. Fetch existing site
    const existingSite = await demoidsModel.getSiteById(id);
    if (!existingSite) {
      return {
        success: false,
        message: "Demo Site Not Found"
      };
    }

    const { site_name, site_link, site_info } = body;

    // 2. Validate duplicate name if it's changing
    const normalizedIncomingName = site_name?.trim().toLowerCase();
    const normalizedCurrentName = existingSite.site_name?.trim().toLowerCase();
    if (normalizedIncomingName && normalizedIncomingName !== normalizedCurrentName) {
      const duplicate = await demoidsModel.getSiteByName(site_name, id);
      if (duplicate) {
        return {
          success: false,
          message: "Site already exists with this name!"
        };
      }
    }

    // 3. Prepare updated data
    const updateData = {
      site_name: site_name !== undefined ? site_name.trim() : existingSite.site_name,
      site_link: site_link !== undefined ? site_link.trim() : existingSite.site_link,
      site_info: site_info !== undefined ? site_info.trim() : existingSite.site_info,
    };

    if (file) {
      updateData.site_logo = file.filename;
    }

    // 4. Update in database
    const success = await demoidsModel.updateDemoSite(id, updateData);
    if (!success) {
      return {
        success: false,
        message: "Something went wrong!"
      };
    }

    return {
      success: true,
      message: "Demo Site Updated Successfully!",
      data: {
        id,
        ...updateData,
        site_logo: file ? file.filename : existingSite.site_logo
      }
    };
  }
}

module.exports = new DemoidsService();
