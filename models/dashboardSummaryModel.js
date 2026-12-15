const moment = require("moment-timezone");
const pool = require("../config/database");
const { istNow } = require("../utils/timeHelper");

/*
| Dashboard summary model
|
| Every method takes a {start, end} half-open DATETIME window (or
| {startDate, endDate} inclusive DATE window for tbl_upcoming_match) and
| returns the raw aggregate for THAT window only -- the service calls each
| method twice (current + previous period) to build the percentage-change
| figures.
*/

/*
| `match_time` holds a JSON-array-shaped string of "HH:mm" values (e.g.
| '["17:30","17:35"]' for a start/close window, or a single value like
| '["12:16"]'). The LAST entry is the most conservative reading of "when the
| match is over" available from this column. Malformed/empty values fall
| back to "not passed" (pending) rather than risk falsely completing a row
| that can't actually be parsed.
|
| tbl_upcoming_match.status does NOT reliably track whether a match's time
| has passed -- it only flips to 2 via a separate admin/"mark as past"
| action, not automatically (confirmed live: matches dated weeks ago still
| sit at status 0/1). So completion is derived from match_date/match_time
| directly, same as the equivalent playcode dashboard logic.
*/
function hasMatchTimePassed(matchDate, matchTimeRaw, now) {
  try {
    const times = JSON.parse(matchTimeRaw);
    const lastTime = Array.isArray(times) ? times[times.length - 1] : times;
    if (!lastTime) return false;
    const scheduledAt = moment.tz(`${matchDate} ${lastTime}`, "YYYY-MM-DD HH:mm", "Asia/Kolkata");
    return scheduledAt.isValid() && now.isSameOrAfter(scheduledAt);
  } catch {
    return false;
  }
}

/*
| Admin-added deposits ("W&D with Screenshot" in Add Withdrawal & Deposit) are
| not real user deposits and are kept out of the dashboard. They used to be
| recognisable by their generated "--<row id>" Transaction ID; they now carry
| the 5-digit ID the admin entered, so they are identified by their
| 'Deposit by Admin' ledger entry instead (transaction_pk = the deposit row).
| The "--" check stays for rows created before that change.
|
| Takes the same {start, end} window as the surrounding query (padded by a
| day each side -- the two rows are written moments apart -- so the ledger
| scan stays on the date index). Placeholders: start, end.
*/
const NOT_ADMIN_ADDED_DEPOSIT = `
  deposit_id NOT LIKE '--%'
  AND id NOT IN (
    SELECT th.transaction_pk
    FROM tbl_transaction_history th
    WHERE th.t_status = 'Deposit by Admin'
      AND th.transaction_pk > 0
      AND th.transaction_date >= DATE_SUB(?, INTERVAL 1 DAY)
      AND th.transaction_date < DATE_ADD(?, INTERVAL 1 DAY)
  )`;

class DashboardSummaryModel {

  // Card 1: Total Deposit -- real deposits (approved + non-approved), excluding fake ones, admin-added ones and placeholder rows.
  // The amount is deposit_amount_step1 (what the user entered, and what is credited to their
  // wallet), the same column the Deposit Report totals; deposit_amount is the screenshot's value.
  async getTotalDeposit({ start, end }) {
    const [[row]] = await pool.query(
      `SELECT
         COUNT(*) AS count,
         COALESCE(SUM(deposit_amount_step1), 0) AS amount
       FROM tbl_deposit_list
       WHERE fake_deposit = 0
         AND ${NOT_ADMIN_ADDED_DEPOSIT}
         AND approved_date >= ?
         AND approved_date < ?`,
      [start, end, start, end]
    );
    return { count: Number(row?.count) || 0, amount: Number(row?.amount) || 0 };
  }

  /*
  | Card 2: Withdrawals Processed -- status='1', dated by `withdrawal_date`.
  | withdrawalReqModel.js's approve action sets `withdrawal_date` (not
  | `modified`) at the moment an admin processes a withdrawal; `modified` is
  | set once at request creation and effectively acts as created_at.
  |
  | is_add_wd excludes withdrawals created via the "Add Withdrawal &
  | Deposit" admin flow (addWdModel.js) -- that same money is already
  | counted by Card 6 (Add W&D), so counting it here too would double-count
  | it. Denormalized onto this row rather than joined from
  | tbl_transaction_history on every request.
  */
  async getWithdrawalsProcessed({ start, end }) {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(withdrawal_amount), 0) AS amount
       FROM tbl_withdrawal
       WHERE status = '1'
         AND is_add_wd = 0
         AND withdrawal_date >= ?
         AND withdrawal_date < ?`,
      [start, end]
    );
    return { count: Number(row?.count) || 0, amount: Number(row?.amount) || 0 };
  }

  // Card 3: Pending Withdrawals -- status='0', dated by `modified` (created_at); same is_add_wd exclusion as Card 2.
  async getPendingWithdrawals({ start, end }) {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(withdrawal_amount), 0) AS amount
       FROM tbl_withdrawal
       WHERE status = '0'
         AND is_add_wd = 0
         AND modified >= ?
         AND modified < ?`,
      [start, end]
    );
    return { count: Number(row?.count) || 0, amount: Number(row?.amount) || 0 };
  }

  /*
  | Card 4: Matches -- no percentage requested for this card.
  | cancel = 0 means CANCELLED (inverted column); that takes priority over
  | everything else so the three buckets stay mutually exclusive and sum to
  | `total`. "Completed" is determined by whether the match's own scheduled
  | date+time has already passed (see hasMatchTimePassed above), not the
  | `status` column.
  */
  async getMatchesBreakdown({ startDate, endDate }) {
    const [rows] = await pool.query(
      `SELECT match_date, match_time, cancel
       FROM tbl_upcoming_match
       WHERE match_date >= ? AND match_date <= ?`,
      [startDate, endDate]
    );

    const now = istNow();
    let completed = 0;
    let pending = 0;
    let cancelled = 0;

    for (const row of rows) {
      if (Number(row.cancel) === 0) {
        cancelled += 1;
      } else if (hasMatchTimePassed(row.match_date, row.match_time, now)) {
        completed += 1;
      } else {
        pending += 1;
      }
    }

    return { completed, pending, cancelled, total: rows.length };
  }

  // Card 5: Transfers in Match IDs -- pending vs approved ("completed"), dated by created_at (request made).
  async getTransfers({ start, end }) {
    const [[row]] = await pool.query(
      `SELECT
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingCount,
         SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS completedCount
       FROM tbl_transfer_requests
       WHERE created_at >= ? AND created_at < ?`,
      [start, end]
    );
    return {
      pendingCount: Number(row?.pendingCount) || 0,
      completedCount: Number(row?.completedCount) || 0,
    };
  }

  /*
  | Card 6: Add W&D (method=1) / W&D with screenshot (method=2), each split
  | by direction (trans_type: 1=Withdrawal, 2=Deposit). method=3 (plain
  | wallet-to-wallet transfer) is intentionally excluded.
  */
  async getAddWithdrawalDeposit({ start, end }) {
    const [rows] = await pool.query(
      `SELECT method, trans_type, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount
       FROM tbl_with_dep
       WHERE method IN (1, 2)
         AND created_date >= ?
         AND created_date < ?
       GROUP BY method, trans_type`,
      [start, end]
    );

    const bucket = (method, transType) => {
      const found = rows.find((r) => Number(r.method) === method && Number(r.trans_type) === transType);
      return { count: Number(found?.count) || 0, amount: Number(found?.amount) || 0 };
    };

    return {
      addWd: {
        deposit: bucket(1, 2),
        withdrawal: bucket(1, 1),
      },
      withScreenshot: {
        deposit: bucket(2, 2),
        withdrawal: bucket(2, 1),
      },
    };
  }

  /*
  | Card 7: Coin Flip -- total bet count/amount. Unlike playcode's Egg Game
  | (no cancel concept), tbl_coin_bet has a real status/cancel concept
  | (status, cancel_by, cancel_date columns), so status = 1 (valid/counted
  | bet) is applied here, matching the existing convention already used in
  | coinReportModel.js.
  */
  async getCoinFlip({ start, end }) {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount
       FROM tbl_coin_bet
       WHERE status = 1
         AND bet_date >= ? AND bet_date < ?`,
      [start, end]
    );
    return { count: Number(row?.count) || 0, amount: Number(row?.amount) || 0 };
  }

  // Card 8: Live Matches -- successful (status=1) bets on matches flagged isLive=1.
  async getLiveMatches({ start, end }) {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(b.amount), 0) AS amount
       FROM tbl_bet b
       INNER JOIN tbl_upcoming_match m ON m.id = b.match_id AND m.isLive = 1
       WHERE b.status = 1
         AND b.bet_date >= ?
         AND b.bet_date < ?`,
      [start, end]
    );
    return { count: Number(row?.count) || 0, amount: Number(row?.amount) || 0 };
  }

  // Chart 1: Deposit & Withdrawal, fixed last 7 calendar days, unaffected by the top filter.
  // Deposits are summed on deposit_amount_step1, same as Card 1.
  async getDepositWithdrawalChart({ start, end }) {
    const [depositRows] = await pool.query(
      `SELECT DATE(approved_date) AS day, COALESCE(SUM(deposit_amount_step1), 0) AS amount
       FROM tbl_deposit_list
       WHERE fake_deposit = 0 AND ${NOT_ADMIN_ADDED_DEPOSIT} AND approved_date >= ? AND approved_date < ?
       GROUP BY DATE(approved_date)`,
      [start, end, start, end]
    );
    const [withdrawalRows] = await pool.query(
      `SELECT DATE(withdrawal_date) AS day, COALESCE(SUM(withdrawal_amount), 0) AS amount
       FROM tbl_withdrawal
       WHERE status = '1' AND is_add_wd = 0 AND withdrawal_date >= ? AND withdrawal_date < ?
       GROUP BY DATE(withdrawal_date)`,
      [start, end]
    );
    return { depositRows, withdrawalRows };
  }

  // Chart 2: Match ID grouped bar -- per active site, credited/debited split derived from transfer_mode.
  async getMatchIdChart({ start, end }) {
    const [rows] = await pool.query(
      `SELECT
         s.id AS siteId,
         s.site_name AS siteName,
         COALESCE(SUM(CASE WHEN tr.transfer_mode = 'app_to_id' THEN tr.amount ELSE 0 END), 0) AS debited,
         COALESCE(SUM(CASE WHEN tr.transfer_mode = 'id_to_app' THEN tr.amount ELSE 0 END), 0) AS credited,
         COUNT(tr.id) AS requestCount
       FROM tbl_demo_sites s
       LEFT JOIN tbl_transfer_requests tr
         ON tr.site_id = s.id
         AND tr.status = 'approved'
         AND tr.created_at >= ? AND tr.created_at < ?
       WHERE s.is_deleted = 0 AND s.status = 1
       GROUP BY s.id, s.site_name
       ORDER BY s.site_name ASC`,
      [start, end]
    );
    return rows.map((r) => ({
      siteId: r.siteId,
      siteName: r.siteName,
      debited: Number(r.debited) || 0,
      credited: Number(r.credited) || 0,
      requestCount: Number(r.requestCount) || 0,
    }));
  }
}

module.exports = new DashboardSummaryModel();
