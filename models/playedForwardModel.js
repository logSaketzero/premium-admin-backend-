const pool = require("../config/database");

/*
| Played Forward report model (read only)
| Tables: tbl_transaction_history, tbl_registration, tbl_upcoming_match,
|         tbl_upcoming_match_coinflip, tbl_coin_winner,
|         tbl_bet, tbl_winner, tbl_withdrawal, tbl_transfer_requests,
|         tbl_demo_sites, tbl_with_dep
|
| When a match winner is changed or reset, the payout a user received is
| taken back by a 'Withdrawal by Admin' debit on that match (match_cutting 0,
| no transfer_by). Between the payout and the take-back the user could spend
| that money: bet on other matches, ask for a withdrawal or move it to a
| Match ID. This model collects, per payout window, what the user did.
|
| Every lookup goes through an index: match_id, user_id + trans_id,
| user_id + t_status + trans_id, bet_id + t_status, or the request tables'
| user_id index.
*/

// A 'Withdrawal by Admin' debit is a winner take-back when it belongs to a
// match, is not a match cut and is not a Match ID transfer. Coin flip rows
// also carry their round in match_id (with coin_match_id set), so they are
// left out: this report is about cricket match winners.
const TAKE_BACK_WHERE = `t_status = 'Withdrawal by Admin' AND type = 'Debit'
  AND IFNULL(match_cutting, 0) = 0 AND IFNULL(transfer_by, '') = ''
  AND IFNULL(coin_match_id, 0) = 0`;

class PlayedForwardModel {
  // Matches that had at least one winner take-back (all time).
  async listMatches() {
    const [rows] = await pool.query(
      `SELECT tb.match_id, m.match_name, m.match_date, tb.take_backs, tb.users, tb.last_take_back
         FROM (
           SELECT match_id, COUNT(*) AS take_backs, COUNT(DISTINCT user_id) AS users,
                  MAX(transaction_date) AS last_take_back
             FROM tbl_transaction_history
            WHERE ${TAKE_BACK_WHERE}
              AND match_id > 0
            GROUP BY match_id
         ) tb
         LEFT JOIN tbl_upcoming_match m ON m.id = tb.match_id
        ORDER BY tb.last_take_back DESC`
    );
    return rows;
  }

  async getMatch(matchId) {
    const [rows] = await pool.query(
      "SELECT id, match_name, match_date FROM tbl_upcoming_match WHERE id = ? LIMIT 1",
      [matchId]
    );
    return rows[0] || null;
  }

  // Payouts ('Win' credits) and take-backs of one match.
  async getPayoutsAndTakeBacks(matchId) {
    const [payouts] = await pool.query(
      `SELECT trans_id, user_id, win_id, credit_amount AS amount, total_amount, transaction_date
         FROM tbl_transaction_history
        WHERE match_id = ? AND t_status = 'Win' AND type = 'Credit' AND IFNULL(coin_match_id, 0) = 0
        ORDER BY trans_id`,
      [matchId]
    );
    const [takeBacks] = await pool.query(
      `SELECT trans_id, user_id, debit_amount AS amount, total_amount, transaction_date
         FROM tbl_transaction_history
        WHERE match_id = ? AND ${TAKE_BACK_WHERE}
        ORDER BY trans_id`,
      [matchId]
    );
    return { payouts, takeBacks };
  }

  // Bets placed by these users between two ledger ids.
  async getBets(userIds, fromTransId, toTransId) {
    const [rows] = await pool.query(
      `SELECT th.trans_id, th.user_id, th.bet_id, th.match_id, th.coin_match_id, th.limbo_id,
              th.debit_amount AS amount, th.transaction_date, m.match_name
         FROM tbl_transaction_history th
         LEFT JOIN tbl_upcoming_match m ON m.id = th.match_id
        WHERE th.user_id IN (?) AND th.t_status = 'Bet'
          AND th.trans_id > ? AND th.trans_id < ?
        ORDER BY th.trans_id`,
      [userIds, fromTransId, toTransId]
    );
    return rows;
  }

  // What happened to these bets afterwards: total won and whether cancelled.
  // Cricket bets and coin flip bets are numbered from different tables, so
  // each kind is looked up only among its own rows.
  async getBetResults(betIds, { coinFlip = false } = {}) {
    if (betIds.length === 0) return [];
    const [rows] = await pool.query(
      `SELECT bet_id,
              SUM(CASE WHEN t_status = 'Win' THEN credit_amount ELSE 0 END) AS won,
              MAX(t_status IN ('Cancel', 'Refund')) AS cancelled
         FROM tbl_transaction_history
        WHERE bet_id IN (?) AND t_status IN ('Win', 'Cancel', 'Refund')
          AND ${coinFlip ? "coin_match_id > 0" : "IFNULL(coin_match_id, 0) = 0"}
        GROUP BY bet_id`,
      [betIds]
    );
    return rows;
  }

  // Coin flip rounds among these that already have a result: the round is
  // closed (status 2, as on Coin Flip Past Matches), has a coin winner
  // record, or has coin flip payouts in the ledger (coin rows repeat the round in
  // match_id, so the match_id index is used).
  async getCoinRoundsWithResult(roundIds) {
    if (roundIds.length === 0) return [];
    const [rows] = await pool.query(
      `SELECT id AS match_id FROM tbl_upcoming_match_coinflip WHERE id IN (?) AND status = 2
       UNION
       SELECT match_id FROM tbl_coin_winner WHERE match_id IN (?)
       UNION
       SELECT DISTINCT match_id FROM tbl_transaction_history
        WHERE match_id IN (?) AND coin_match_id > 0 AND t_status = 'Win'`,
      [roundIds, roundIds, roundIds]
    );
    return rows.map((r) => Number(r.match_id));
  }

  // Matches among these that already have a result (an unpaid bet there is
  // lost): a winner record, or winner payouts in the ledger when the winner
  // record was archived away.
  async getMatchesWithWinner(matchIds) {
    if (matchIds.length === 0) return [];
    const [rows] = await pool.query(
      `SELECT match_id FROM tbl_winner WHERE match_id IN (?)
       UNION
       SELECT DISTINCT match_id FROM tbl_transaction_history
        WHERE match_id IN (?) AND t_status = 'Win' AND IFNULL(coin_match_id, 0) = 0`,
      [matchIds, matchIds]
    );
    return rows.map((r) => Number(r.match_id));
  }

  // Withdrawal requests of these users in a time range.
  // status: '0' pending, '1' approved, '2' rejected / cancelled.
  async getWithdrawals(userIds, from, to) {
    const [rows] = await pool.query(
      `SELECT id, user_id, withdrawal_amount AS amount, status, modified AS requested_at, withdrawal_date
         FROM tbl_withdrawal
        WHERE user_id IN (?) AND modified >= ? AND modified <= ?
        ORDER BY id`,
      [userIds, from, to]
    );
    return rows;
  }

  // App to Match ID transfer requests of these users in a time range.
  async getTransfers(userIds, from, to) {
    const [rows] = await pool.query(
      `SELECT tr.id, tr.user_id, tr.amount, tr.status, tr.trans_id, tr.created_at AS requested_at, ds.site_name
         FROM tbl_transfer_requests tr
         LEFT JOIN tbl_demo_sites ds ON ds.id = tr.site_id
        WHERE tr.user_id IN (?) AND tr.transfer_mode = 'app_to_id'
          AND tr.created_at >= ? AND tr.created_at <= ?
        ORDER BY tr.id`,
      [userIds, from, to]
    );
    return rows;
  }

  // Money that actually left the wallet between two ledger ids: approved
  // withdrawals and approved transfers to a Match ID (a transfer is a
  // 'Withdrawal by Admin' debit with transfer_by set or a TRANSFER reason).
  async getLedgerMoneyOut(userIds, fromTransId, toTransId) {
    const [rows] = await pool.query(
      `SELECT th.trans_id, th.user_id, th.withdrawal_id, th.t_status, th.transfer_by,
              th.debit_amount AS amount, th.transaction_date, wd.reasons
         FROM tbl_transaction_history th
         LEFT JOIN tbl_with_dep wd ON wd.tid = th.d_w_id
        WHERE th.user_id IN (?) AND th.trans_id > ? AND th.trans_id < ?
          AND th.type = 'Debit'
          AND (th.t_status = 'Withdrawal'
               OR (th.t_status = 'Withdrawal by Admin'
                   AND (IFNULL(th.transfer_by, '') <> '' OR IFNULL(wd.reasons, '') LIKE 'TRANSFER FROM APP TO ID%')))
        ORDER BY th.trans_id`,
      [userIds, fromTransId, toTransId]
    );
    return rows;
  }

  // Latest wallet of each user.
  async getWalletsNow(userIds) {
    const [rows] = await pool.query(
      `SELECT th.user_id, th.total_amount
         FROM tbl_transaction_history th
         JOIN (
           SELECT user_id, MAX(trans_id) AS max_id
             FROM tbl_transaction_history
            WHERE user_id IN (?)
            GROUP BY user_id
         ) last ON last.max_id = th.trans_id`,
      [userIds]
    );
    return rows;
  }

  async getUsers(userIds) {
    const [rows] = await pool.query(
      "SELECT id, first_name, last_name, phone FROM tbl_registration WHERE id IN (?)",
      [userIds]
    );
    return rows;
  }
}

module.exports = new PlayedForwardModel();
