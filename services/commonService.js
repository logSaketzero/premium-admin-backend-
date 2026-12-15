const commonModel = require("../models/commonModel");

class CommonService {
  async getUsersDropdown(req) {
    try {
      const {
        search = "",
        page = 1,
        limit = 20,
        active_only: activeOnlyParam = "",
      } = req.query;

      const activeOnly = ["1", "true"].includes(
        String(activeOnlyParam).toLowerCase()
      );

      const currentPage = Number(page) > 0
        ? Number(page)
        : 1;

      const perPage = Number(limit) > 0
        ? Math.min(Number(limit), 100)
        : 20;

      const offset = (currentPage - 1) * perPage;

      const response = await commonModel.fetchUsersDropdown({
        search: String(search).trim(),
        limit: perPage,
        offset,
        activeOnly,
      });

      const totalPages = Math.ceil(response.total / perPage);

      return {
        data: response.rows,
        pagination: {
          currentPage,
          perPage,
          totalRecords: response.total,
          totalPages,
          hasMore: currentPage < totalPages,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  async getAdminsDropdown() {
    const rows = await commonModel.fetchAdminsDropdown();
    return { data: rows };
  }

  async getMatchesDropdown(req) {
    const query = String(req.query.query || "").trim();
    const rows = await commonModel.fetchMatchesDropdown({ query });
    return { data: rows };
  }

  async getActiveAdmins() {
    try {
      const data = await commonModel.getActiveAdmins();
      return {
        success: true,
        message: "Active admins fetched successfully",
        data
      };
    } catch (error) {
      throw error;
    }
  }

  async getDistinctBankNames() {
    try {
      const data = await commonModel.getDistinctBankNames();
      return {
        success: true,
        message: "Bank names fetched successfully",
        data
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new CommonService();
