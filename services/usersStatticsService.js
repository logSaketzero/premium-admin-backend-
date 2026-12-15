const usersStatticsModel = require("../models/usersStatticsModel");

class UsersStatticsService {
  async userStatisticsFilter(req) {
    try {
      const {
        userId,
        by_user,
        dayType,
        day_type,
        ddate,
        fromDate,
        from_date,
        toDate,
        to_date,
      } = req.query;

      const filterUserId = userId || by_user;
      const filterDayType = dayType || day_type;
      const filterDdate = ddate;
      const filterFromDate = fromDate || from_date;
      const filterToDate = toDate || to_date;

      return await usersStatticsModel.getUserStatistics({
        userId: filterUserId,
        dayType: filterDayType,
        ddate: filterDdate,
        fromDate: filterFromDate,
        toDate: filterToDate,
      });
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new UsersStatticsService();
