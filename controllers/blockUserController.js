const blockUserService = require("../services/blockUserService");

class BlockUserController {
  async getBlockUserList(req, res, next) {
    try {
      const { page = 1, limit = 50, orderBy = "id", search = "" } = req.query;

      const result = await blockUserService.getBlockUserList({ page, limit, orderBy, search });

      return res.status(200).json({
        success: true,
        message: "Blocked users list fetched successfully.",
        data: result.rows,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("BlockUser Controller getBlockUserList Error =>", error);
      return next(error);
    }
  }
}

module.exports = new BlockUserController();
