const dashboardSummaryModel = require("../models/dashboardSummaryModel");
const permissionModel = require("../models/permissionModel");
const { SUPER_ADMINS } = require("../config/superAdmins");
const { getDashboardDateRange, getFixedSevenDayWindow } = require("../utils/timeHelper");

/*
| Percentage change vs the immediately preceding equivalent period.
| N/A (null) when the prior value is zero -- division by zero has no
| meaningful percentage, and "infinite growth from zero" is misleading.
*/
const percentChange = (current, previous) => {
  if (!previous) return null;
  return Number((((current - previous) / previous) * 100).toFixed(2));
};

const CARD_PERMISSIONS = {
  totalDeposit: "dashboard_total_deposit_access",
  withdrawalsProcessed: "dashboard_withdrawals_processed_access",
  pendingWithdrawals: "dashboard_pending_withdrawals_access",
  matches: "dashboard_matches_access",
  transfers: "dashboard_transfers_match_id_access",
  addWithdrawalDeposit: "dashboard_add_wd_access",
  coinFlip: "dashboard_coin_flip_access",
  liveMatches: "dashboard_live_matches_access",
  chartDepositWithdrawal: "dashboard_chart_deposit_withdrawal_access",
  chartMatchId: "dashboard_chart_match_id_access",
};

class DashboardSummaryService {

  async getPermittedCardSet(adminId) {
    if (SUPER_ADMINS.includes(Number(adminId))) {
      return new Set(Object.keys(CARD_PERMISSIONS));
    }
    const permissions = await permissionModel.getPermissionsByAdminId(adminId);
    const permSet = new Set(permissions);
    return new Set(
      Object.keys(CARD_PERMISSIONS).filter((card) => permSet.has(CARD_PERMISSIONS[card]))
    );
  }

  async getSummary(req) {
    const { range = "today", from, to } = req.query;
    const adminId = req.user?.id;

    const allowed = await this.getPermittedCardSet(adminId);
    const window = getDashboardDateRange(range, from, to);
    const current = { start: window.startDateTime, end: window.endDateTime };
    const previous = { start: window.prevStartDateTime, end: window.prevEndDateTime };
    const currentDateOnly = { startDate: window.startDate, endDate: window.endDate };

    const jobs = {};

    if (allowed.has("totalDeposit")) {
      jobs.totalDeposit = Promise.all([
        dashboardSummaryModel.getTotalDeposit(current),
        dashboardSummaryModel.getTotalDeposit(previous),
      ]).then(([cur, prev]) => ({
        count: cur.count,
        amount: cur.amount,
        amountPercentage: percentChange(cur.amount, prev.amount),
        countPercentage: percentChange(cur.count, prev.count),
      }));
    }

    if (allowed.has("withdrawalsProcessed")) {
      jobs.withdrawalsProcessed = Promise.all([
        dashboardSummaryModel.getWithdrawalsProcessed(current),
        dashboardSummaryModel.getWithdrawalsProcessed(previous),
      ]).then(([cur, prev]) => ({
        count: cur.count,
        amount: cur.amount,
        amountPercentage: percentChange(cur.amount, prev.amount),
        countPercentage: percentChange(cur.count, prev.count),
      }));
    }

    if (allowed.has("pendingWithdrawals")) {
      jobs.pendingWithdrawals = Promise.all([
        dashboardSummaryModel.getPendingWithdrawals(current),
        dashboardSummaryModel.getPendingWithdrawals(previous),
      ]).then(([cur, prev]) => ({
        count: cur.count,
        amount: cur.amount,
        amountPercentage: percentChange(cur.amount, prev.amount),
        countPercentage: percentChange(cur.count, prev.count),
      }));
    }

    if (allowed.has("matches")) {
      // No percentage for this card per the agreed spec.
      jobs.matches = dashboardSummaryModel.getMatchesBreakdown(currentDateOnly);
    }

    if (allowed.has("transfers")) {
      jobs.transfers = Promise.all([
        dashboardSummaryModel.getTransfers(current),
        dashboardSummaryModel.getTransfers(previous),
      ]).then(([cur, prev]) => ({
        completedCount: cur.completedCount,
        pendingCount: cur.pendingCount,
        completedPercentage: percentChange(cur.completedCount, prev.completedCount),
        pendingPercentage: percentChange(cur.pendingCount, prev.pendingCount),
      }));
    }

    if (allowed.has("addWithdrawalDeposit")) {
      jobs.addWithdrawalDeposit = Promise.all([
        dashboardSummaryModel.getAddWithdrawalDeposit(current),
        dashboardSummaryModel.getAddWithdrawalDeposit(previous),
      ]).then(([cur, prev]) => {
        const withPct = (curBucket, prevBucket) => ({
          count: curBucket.count,
          amount: curBucket.amount,
          amountPercentage: percentChange(curBucket.amount, prevBucket.amount),
          countPercentage: percentChange(curBucket.count, prevBucket.count),
        });
        return {
          addWd: {
            deposit: withPct(cur.addWd.deposit, prev.addWd.deposit),
            withdrawal: withPct(cur.addWd.withdrawal, prev.addWd.withdrawal),
          },
          withScreenshot: {
            deposit: withPct(cur.withScreenshot.deposit, prev.withScreenshot.deposit),
            withdrawal: withPct(cur.withScreenshot.withdrawal, prev.withScreenshot.withdrawal),
          },
        };
      });
    }

    if (allowed.has("coinFlip")) {
      jobs.coinFlip = Promise.all([
        dashboardSummaryModel.getCoinFlip(current),
        dashboardSummaryModel.getCoinFlip(previous),
      ]).then(([cur, prev]) => ({
        count: cur.count,
        amount: cur.amount,
        countPercentage: percentChange(cur.count, prev.count),
        amountPercentage: percentChange(cur.amount, prev.amount),
      }));
    }

    if (allowed.has("liveMatches")) {
      jobs.liveMatches = Promise.all([
        dashboardSummaryModel.getLiveMatches(current),
        dashboardSummaryModel.getLiveMatches(previous),
      ]).then(([cur, prev]) => ({
        count: cur.count,
        amount: cur.amount,
        countPercentage: percentChange(cur.count, prev.count),
        amountPercentage: percentChange(cur.amount, prev.amount),
      }));
    }

    if (allowed.has("chartDepositWithdrawal")) {
      const fixedWindow = getFixedSevenDayWindow();
      jobs.chartDepositWithdrawal = dashboardSummaryModel
        .getDepositWithdrawalChart({ start: fixedWindow.startDateTime, end: fixedWindow.endDateTime })
        .then(({ depositRows, withdrawalRows }) => {
          const days = fixedWindow.dates;
          const depositMap = new Map(depositRows.map((r) => [String(r.day), Number(r.amount)]));
          const withdrawalMap = new Map(withdrawalRows.map((r) => [String(r.day), Number(r.amount)]));
          const series = days.map((day) => ({
            date: day,
            deposit: depositMap.get(day) || 0,
            withdrawal: withdrawalMap.get(day) || 0,
          }));
          const totalDeposit = series.reduce((sum, d) => sum + d.deposit, 0);
          const totalWithdrawal = series.reduce((sum, d) => sum + d.withdrawal, 0);
          return { series, totalDeposit, totalWithdrawal };
        });
    }

    if (allowed.has("chartMatchId")) {
      jobs.chartMatchId = dashboardSummaryModel.getMatchIdChart(current);
    }

    const keys = Object.keys(jobs);
    const results = await Promise.all(keys.map((k) => jobs[k]));
    const data = {};
    keys.forEach((k, i) => { data[k] = results[i]; });

    return {
      success: true,
      message: "Dashboard summary fetched successfully",
      range,
      from: window.startDate,
      to: window.endDate,
      permittedCards: [...allowed],
      data,
    };
  }
}

module.exports = new DashboardSummaryService();
module.exports.CARD_PERMISSIONS = CARD_PERMISSIONS;
