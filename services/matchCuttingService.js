const pool = require('../config/database');
const model = require('../models/matchCuttingModel');
const { clearUpcomingMatchesCache } = require('../utils/cacheHelper');
const { notifyUsers } = require('../helpers/notifyUser');

const badRequest = (msg) => { const e = new Error(msg); e.statusCode = 400; return e; };
const getLastCutTransaction = (transactions) => transactions.reduce(
  (latest, transaction) => (
    Number(transaction.trans_id) > Number(latest.trans_id) ? transaction : latest
  )
);

class MatchCuttingService {
  async searchMatches(q) {
    return model.searchMatches(q || '');
  }

  async getCutMatches() {
    return model.getCutMatches();
  }

  async performCut({ matchId, fromDate, fromTime }) {
    const match = await model.getMatchById(matchId);
    if (!match) throw badRequest('Match not found');
    if (Number(match.balance_cut) === 1) throw badRequest('This match has already been cut');

    const winningTeamId = await model.getWinningTeam(matchId);
    if (!winningTeamId) throw badRequest('No winning team found for this match');

    // Default to current Asia/Kolkata date when fromDate is empty (matches PHP behavior)
    let resolvedDate = fromDate;
    if (!resolvedDate) {
      resolvedDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    }

    const transactions = await model.getMatchTransactions(matchId, resolvedDate, fromTime);
    if (!transactions.length) throw badRequest('No transactions found for the given match/date/time');

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const toInsert = [];
      // Per-user wallet cache: first access fetches from DB, subsequent uses the running balance
      const walletCache = {};

      // Pre-scan: which users placed a bet on the winning team in this transaction set?
      // Used to distinguish Case 4 (losing cancel, no winning bet → skip) from Cases 5 & 7 (deduct).
      const betTxBetIds = transactions
        .filter(tx => tx.t_status === 'Bet')
        .map(tx => tx.bet_id || tx.ref_bet_id)
        .filter(Boolean);

      const usersWithWinningBet = new Set();
      if (betTxBetIds.length > 0) {
        const placeholders = betTxBetIds.map(() => '?').join(', ');
        const [winningRows] = await conn.query(
          `SELECT DISTINCT user_id FROM tbl_bet WHERE bet_id IN (${placeholders}) AND team_id = ?`,
          [...betTxBetIds, winningTeamId]
        );
        for (const r of winningRows) usersWithWinningBet.add(Number(r.user_id));
      }

      for (const tx of transactions) {
       const { t_status, user_id, bet_id, ref_bet_id } = tx;

        const betId = bet_id || ref_bet_id;

        // Initialize wallet cache for this user if not yet fetched
        if (walletCache[user_id] === undefined) {
          walletCache[user_id] = await model.getCurrentBalance(conn, user_id);
        }

        if (t_status === 'Cancel') {
          const onWinningTeam = await model.isCancelBetOnWinningTeam(conn, betId, user_id, winningTeamId);
          // Deduct if the cancelled bet was on the LOSING team and either:
          //   - the user also has a winning-team bet in this cut session (Cases 5 & 7), or
          //   - the user cancelled it himself (Case 4 used to skip this: a user who bet only on the losing team,
          //     saw the toss and cancelled kept the refund). The admin enters the real toss time in From Time, so
          //     only cancels after it are in this set. Admin refunds and fake deposits are never cut by this rule.
          if (
            !onWinningTeam &&
            (usersWithWinningBet.has(Number(user_id)) || await model.isCancelByUser(conn, tx, betId))
          ) {
            const debit = Number(tx.credit_amount);
            walletCache[user_id] = Number((walletCache[user_id] - debit).toFixed(2));
            toInsert.push({
              match_id: matchId,
              ref_bet_id: betId,
              user_id,
              debit_amount: debit,
              total_amount: walletCache[user_id]
            });
          }
        } else if (t_status === 'Bet') {
          const report = await model.getBetReportRow(
            conn,
            matchId,
            winningTeamId,
            user_id,
            betId
          );
          if (report && report.cancel_by !== 'By User') {
            const netProfit = Number(report.win_amount) - Number(report.bet_amount);
            if (netProfit > 0) {
              walletCache[user_id] = Number((walletCache[user_id] - netProfit).toFixed(2));
             toInsert.push({
                match_id: matchId,
                ref_bet_id: betId,
                user_id,
                debit_amount: netProfit,
                total_amount: walletCache[user_id]
            });
            }
          }
        }
      }

      if (toInsert.length > 0) {
        await model.insertCuttingTransactions(conn, toInsert);
      }
      await model.markMatchAsCut(conn, matchId);
      await conn.commit();

      await clearUpcomingMatchesCache();

      // Fanout "match cutting" toast to every affected user (deduped inside notifyUsers).
      // The client shows a short toast that opens the full Rule 1 explainer on click.
      if (toInsert.length > 0) {
        const affectedUserIds = toInsert.map((row) => row.user_id);
        notifyUsers(affectedUserIds, 'match_cutting', {
          match_id: matchId,
          match_name: match.match_name || '',
        });
      }

      const message = toInsert.length > 0
        ? `Match cutting completed. ${toInsert.length} user(s) processed.`
        : 'No users were affected, but undo is still available.';

      return { message, count: toInsert.length };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async previewUndo(matchId) {
    const conn = await pool.getConnection();
    try {
      const cuttingTxs = await model.getCuttingTransactions(conn, matchId);
      const allUserIds = [...new Set(cuttingTxs.map((r) => r.user_id))];

      const excludedIds = [];
      const txsByUser = new Map();
      for (const tx of cuttingTxs) {
        if (!txsByUser.has(tx.user_id)) {
          txsByUser.set(tx.user_id, []);
        }
        txsByUser.get(tx.user_id).push(tx);
      }

      for (const [userId, userTxs] of txsByUser.entries()) {
        // Multiple debit rows can be created for one user by the same cutting run.
        // Only transactions after the user's final cutting row are later wallet activity.
        const lastCutTx = getLastCutTransaction(userTxs);
        const hasLater = await model.hasLaterTransaction(conn, userId, lastCutTx.trans_id);
        if (hasLater && !excludedIds.includes(userId)) {
          excludedIds.push(Number(userId));
        }
      }

      const excludedUsers = await model.getUserDetails(excludedIds);

      return {
        total: allUserIds.length,
        excluded: excludedIds.length,
        excludedUsers,
      };
    } finally {
      conn.release();
    }
  }

  async saveUndo(matchId) {
    const match = await model.getMatchById(matchId);
    if (!match) throw badRequest('Match not found');
    if (Number(match.balance_cut) !== 1) {
      throw badRequest('This match is not marked as cut');
    }

    const winningTeamId = await model.getWinningTeam(matchId);
    if (!winningTeamId) throw badRequest('Winner not declared yet');

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const cuttingTxs = await model.getCuttingTransactions(conn, matchId);
      const allUserIds = [...new Set(cuttingTxs.map((r) => r.user_id))];

      const excludedIds = [];
      const deleteTransIds = [];

      const txsByUser = new Map();
      for (const tx of cuttingTxs) {
        if (!txsByUser.has(tx.user_id)) {
          txsByUser.set(tx.user_id, []);
        }
        txsByUser.get(tx.user_id).push(tx);
      }

      for (const [userId, userTxs] of txsByUser.entries()) {
        // Do not mistake another cutting row from this same run for later activity.
        const lastCutTx = getLastCutTransaction(userTxs);
        const hasLater = await model.hasLaterTransaction(conn, userId, lastCutTx.trans_id);
        if (hasLater) {
          if (!excludedIds.includes(userId)) excludedIds.push(userId);
          continue;
        }
        for (const tx of userTxs) {
          deleteTransIds.push(tx.trans_id);
        }
      }

      await model.deleteCuttingTransactions(conn, deleteTransIds);
      await model.logUndo(conn, matchId, allUserIds, excludedIds);
      await model.resetMatchCut(conn, matchId);
      await conn.commit();

      await clearUpcomingMatchesCache();

      const message = deleteTransIds.length > 0
        ? `Undo completed. ${deleteTransIds.length} transaction(s) deleted. ${excludedIds.length} user(s) excluded.`
        : 'Undo completed. No transactions were deleted.';

      return {
        message,
        deleted: deleteTransIds.length,
        excluded: excludedIds.length,
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
}

module.exports = new MatchCuttingService();
