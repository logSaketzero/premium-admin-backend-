const pool = require("../config/database");

class DashboardModel {
  async getDashboardData() {
    const [
      [userRows],
      [betRows],
      [betAmountRows],
      [withdrawalRows],
      [teamRows],
      [matchRows]
    ] = await Promise.all([
      pool.execute(
        "SELECT COUNT(*) AS total FROM tbl_registration WHERE status = 1"
      ),
      pool.execute(
        "SELECT COUNT(*) AS total FROM tbl_bet WHERE DATE(bet_date) >= CURDATE()"
      ),
      pool.execute(
        "SELECT SUM(amount) AS total FROM tbl_bet WHERE DATE(bet_date) >= CURDATE()"
      ),
      pool.execute(
        "SELECT SUM(withdrawal_amount) AS total FROM tbl_withdrawal WHERE status = 0 AND DATE(modified) >= CURDATE()"
      ),
      pool.execute(
        "SELECT COUNT(*) AS total FROM tbl_team WHERE status = 1"
      ),
      pool.execute(
        "SELECT COUNT(*) AS total FROM tbl_upcoming_match WHERE status = 1"
      )
    ]);

    return {
      total_Active_Users: userRows[0]?.total || 0,
      todays_bets: betRows[0]?.total || 0,
      todays_bet_amount: betAmountRows[0]?.total || 0,
      pending_withdrawal: withdrawalRows[0]?.total || 0,
      tot_team: teamRows[0]?.total || 0,
      tot_livematch: matchRows[0]?.total || 0
    };
  }
}

module.exports = new DashboardModel();