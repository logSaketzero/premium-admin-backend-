const negativeBalanceModel = require("../models/negativeBalanceModel");
const AppError = require("../errors/AppError");

class NegativeBalanceService {
  async getList(query = {}) {
    const matchId = Number(query.match_id);
    if (!matchId) throw new AppError("match_id is required", 400);

    const rows = await negativeBalanceModel.list({ matchId });

    return {
      success: true,
      message: "Negative balance list fetched successfully",
      total: rows.length,
      data: rows.map((r) => ({
        user_id: r.user_id,
        name: [r.first_name, r.last_name].filter(Boolean).join(" ") || "—",
        phone: r.phone || "—",
        total_amount: Number(r.total_amount),
      })),
    };
  }
}

module.exports = new NegativeBalanceService();
