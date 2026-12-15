const playedForwardModel = require("../models/playedForwardModel");
const AppError = require("../errors/AppError");
const round2 = (n) => Number(Number(n || 0).toFixed(2));

// Dates from mysql2 arrive as JS Dates (or strings when dateStrings is on).
// Keep everything as 'YYYY-MM-DD HH:mm:ss' text, the way the ledger stores IST.
function toSqlText(value) {
  if (!value) return null;
  if (typeof value === "string") return value.slice(0, 19).replace("T", " ");
  const p = (n) => String(n).padStart(2, "0");
  return `${value.getFullYear()}-${p(value.getMonth() + 1)}-${p(value.getDate())} ${p(value.getHours())}:${p(value.getMinutes())}:${p(value.getSeconds())}`;
}

const WITHDRAWAL_STATUS = { 0: "pending", 1: "approved", 2: "rejected" };

// Pair each take-back with the payout it reversed: the earliest payout of the
// same user before it that is not paired yet, preferring one of the same
// amount. A take-back with no payout left (the old double take-back) and a
// payout never taken back are not windows.
function pairWindows(payouts, takeBacks) {
  const openByUser = new Map();
  for (const p of payouts) {
    const key = String(p.user_id);
    if (!openByUser.has(key)) openByUser.set(key, []);
    openByUser.get(key).push(p);
  }
  const windows = [];
  for (const tb of takeBacks) {
    const open = openByUser.get(String(tb.user_id)) || [];
    const before = open.filter((p) => Number(p.trans_id) < Number(tb.trans_id));
    if (before.length === 0) continue;
    const payout =
      before.find((p) => Math.abs(Number(p.amount) - Number(tb.amount)) < 0.005) || before[0];
    open.splice(open.indexOf(payout), 1);
    windows.push({ user_id: Number(tb.user_id), payout, takeBack: tb });
  }
  return windows;
}

class PlayedForwardService {
  // Every match whose winner payout was ever taken back, newest first.
  async listMatches() {
    const rows = await playedForwardModel.listMatches();
    return {
      success: true,
      message: "Matches with taken-back payouts fetched successfully",
      data: rows.map((r) => ({
        id: Number(r.match_id),
        match_name: r.match_name || `Match #${r.match_id}`,
        match_date: r.match_date ? toSqlText(r.match_date).slice(0, 10) : null,
        take_backs: Number(r.take_backs),
        users: Number(r.users),
        last_take_back: toSqlText(r.last_take_back),
      })),
    };
  }

  async getList(query = {}) {
    const matchId = Number(query.match_id);
    if (!matchId) throw new AppError("match_id is required", 400);

    const match = await playedForwardModel.getMatch(matchId);
    const { payouts, takeBacks } = await playedForwardModel.getPayoutsAndTakeBacks(matchId);
    const windows = pairWindows(payouts, takeBacks);

    const empty = {
      success: true,
      message: "Played forward list fetched successfully",
      match: match ? { id: Number(match.id), match_name: match.match_name } : { id: matchId, match_name: `Match #${matchId}` },
      summary: summarize([]),
      data: [],
    };
    if (windows.length === 0) return empty;

    const userIds = [...new Set(windows.map((w) => w.user_id))];
    const firstPayoutId = Math.min(...windows.map((w) => Number(w.payout.trans_id)));
    const lastTakeBackId = Math.max(...windows.map((w) => Number(w.takeBack.trans_id)));
    const fromDate = toSqlText(windows.reduce((a, w) => (toSqlText(w.payout.transaction_date) < a ? toSqlText(w.payout.transaction_date) : a), "9999"));
    const toDate = toSqlText(windows.reduce((a, w) => (toSqlText(w.takeBack.transaction_date) > a ? toSqlText(w.takeBack.transaction_date) : a), "0000"));

    const [bets, withdrawals, transfers, ledgerOut] = await Promise.all([
      playedForwardModel.getBets(userIds, firstPayoutId, lastTakeBackId),
      playedForwardModel.getWithdrawals(userIds, fromDate, toDate),
      playedForwardModel.getTransfers(userIds, fromDate, toDate),
      playedForwardModel.getLedgerMoneyOut(userIds, firstPayoutId, lastTakeBackId),
    ]);

    // Keep only what falls inside each user's own window.
    const inWindow = (w, row, byTime) => {
      if (Number(row.user_id) !== w.user_id) return false;
      if (!byTime) return Number(row.trans_id) > Number(w.payout.trans_id) && Number(row.trans_id) < Number(w.takeBack.trans_id);
      const t = toSqlText(row.requested_at);
      return t >= toSqlText(w.payout.transaction_date) && t <= toSqlText(w.takeBack.transaction_date);
    };
    for (const w of windows) {
      w.bets = bets.filter((b) => inWindow(w, b, false));
      w.withdrawals = withdrawals.filter((x) => inWindow(w, x, true));
      w.transfers = transfers.filter((x) => inWindow(w, x, true));

      // Approvals paid out inside the window whose request is not listed above
      // (asked for earlier, or a transfer made by an admin directly).
      const listedWithdrawals = new Set(w.withdrawals.map((x) => Number(x.id)));
      const listedTransfers = new Set(w.transfers.map((x) => Number(x.trans_id)).filter(Boolean));
      for (const row of ledgerOut.filter((x) => inWindow(w, x, false))) {
        if (row.t_status === "Withdrawal") {
          if (listedWithdrawals.has(Number(row.withdrawal_id))) continue;
          w.withdrawals.push({ id: Number(row.withdrawal_id) || null, user_id: row.user_id, amount: row.amount, status: "1", requested_at: null, paid_at: row.transaction_date });
        } else {
          if (listedTransfers.has(Number(row.trans_id))) continue;
          const site = /^\d*$/.test(String(row.transfer_by || "")) ? (String(row.reasons || "").match(/\(([^)]+)\)/) || [])[1] : row.transfer_by;
          w.transfers.push({ id: null, user_id: row.user_id, amount: row.amount, status: "approved", site_name: site || null, requested_at: null, paid_at: row.transaction_date });
        }
      }
    }
    const listed = windows.filter((w) => w.bets.length || w.withdrawals.length || w.transfers.length);
    if (listed.length === 0) return empty;

    const listedUserIds = [...new Set(listed.map((w) => w.user_id))];
    // Coin flip bets carry their round in coin_match_id (and in match_id too),
    // and their bet ids come from the coin flip table: keep the two kinds apart.
    const isCoin = (b) => Number(b.coin_match_id) > 0;
    const allBets = listed.flatMap((w) => w.bets);
    const ids = (list, pick) => [...new Set(list.map(pick).filter(Boolean))];
    const matchBets = allBets.filter((b) => !isCoin(b));
    const coinBets = allBets.filter(isCoin);

    const [matchResults, coinResults, decidedMatches, decidedRounds, walletsNow, users] = await Promise.all([
      playedForwardModel.getBetResults(ids(matchBets, (b) => Number(b.bet_id))),
      playedForwardModel.getBetResults(ids(coinBets, (b) => Number(b.bet_id)), { coinFlip: true }),
      playedForwardModel.getMatchesWithWinner(ids(matchBets, (b) => Number(b.match_id))),
      playedForwardModel.getCoinRoundsWithResult(ids(coinBets, (b) => Number(b.coin_match_id))),
      playedForwardModel.getWalletsNow(listedUserIds),
      playedForwardModel.getUsers(listedUserIds),
    ]);
    const resultByBet = new Map([
      ...matchResults.map((r) => [`m${r.bet_id}`, r]),
      ...coinResults.map((r) => [`c${r.bet_id}`, r]),
    ]);
    const decided = new Set(decidedMatches);
    const decidedRound = new Set(decidedRounds);
    const walletByUser = new Map(walletsNow.map((r) => [Number(r.user_id), round2(r.total_amount)]));
    const userById = new Map(users.map((u) => [Number(u.id), u]));

    const data = listed.map((w) => {
      const payoutAmount = round2(w.payout.amount);
      const takeBackAmount = round2(w.takeBack.amount);
      const walletAfterTakeBack = round2(w.takeBack.total_amount);
      const walletBeforeTakeBack = round2(walletAfterTakeBack + takeBackAmount);
      const walletBeforePayout = round2(Number(w.payout.total_amount) - payoutAmount);
      // Money that left the wallet in the window (bets, approved withdrawals, ...),
      // net of anything that came in. The payout is assumed to be spent first.
      const spent = Math.max(0, round2(walletBeforePayout + payoutAmount - walletBeforeTakeBack));
      const payoutUsed = round2(Math.min(payoutAmount, spent));

      const betRows = w.bets.map((b) => {
        const coin = isCoin(b);
        const r = resultByBet.get(`${coin ? "c" : "m"}${b.bet_id}`);
        const won = round2(r ? r.won : 0);
        let result = "pending";
        if (won > 0) result = "won";
        else if (r && Number(r.cancelled)) result = "cancelled";
        else if (coin ? decidedRound.has(Number(b.coin_match_id)) : Number(b.match_id) && decided.has(Number(b.match_id))) result = "lost";
        const game = coin ? "coin_flip" : Number(b.match_id) ? "match" : Number(b.limbo_id) ? "limbo" : "other";
        const label = coin
          ? `Coin Flip #${b.coin_match_id}`
          : Number(b.match_id) ? b.match_name || `Match #${b.match_id}` : Number(b.limbo_id) ? "Limbo" : "Other game";
        return {
          bet_id: Number(b.bet_id) || null,
          game,
          match_id: coin ? null : Number(b.match_id) || null,
          match_name: label,
          amount: round2(b.amount),
          placed_at: toSqlText(b.transaction_date),
          result,
          won,
        };
      });

      const u = userById.get(w.user_id) || {};
      return {
        key: `${w.user_id}-${w.takeBack.trans_id}`,
        user_id: w.user_id,
        name: [u.first_name, u.last_name].filter(Boolean).join(" ") || "—",
        phone: u.phone || "—",
        payout: payoutAmount,
        payout_at: toSqlText(w.payout.transaction_date),
        taken_back: takeBackAmount,
        taken_back_at: toSqlText(w.takeBack.transaction_date),
        bets: betRows,
        // Cricket and other bets; coin flip plays are counted on their own.
        bets_total: round2(betRows.filter((b) => b.game !== "coin_flip").reduce((s, b) => s + b.amount, 0)),
        coin_flip_count: betRows.filter((b) => b.game === "coin_flip").length,
        coin_flip_total: round2(betRows.filter((b) => b.game === "coin_flip").reduce((s, b) => s + b.amount, 0)),
        coin_flip_won: round2(betRows.filter((b) => b.game === "coin_flip").reduce((s, b) => s + b.won, 0)),
        withdrawals: w.withdrawals.map((x) => ({
          id: Number(x.id) || null,
          amount: round2(x.amount),
          status: WITHDRAWAL_STATUS[Number(x.status)] || String(x.status),
          requested_at: toSqlText(x.requested_at),
          paid_at: toSqlText(x.paid_at),
        })),
        transfers: w.transfers.map((x) => ({
          id: Number(x.id) || null,
          amount: round2(x.amount),
          status: x.status,
          site_name: x.site_name || null,
          requested_at: toSqlText(x.requested_at),
          paid_at: toSqlText(x.paid_at),
        })),
        payout_used: payoutUsed,
        wallet_before_payout: walletBeforePayout,
        wallet_after_take_back: walletAfterTakeBack,
        won_total: round2(betRows.reduce((s, b) => s + b.won, 0)),
        wallet_now: walletByUser.has(w.user_id) ? walletByUser.get(w.user_id) : null,
      };
    });

    data.sort((a, b) => a.wallet_after_take_back - b.wallet_after_take_back);
    return { ...empty, summary: summarize(data), data };
  }
}

function summarize(rows) {
  const users = new Set(rows.map((r) => r.user_id));
  const tookOut = (r) =>
    r.withdrawals.some((x) => x.status !== "rejected") ||
    r.transfers.some((x) => x.status !== "rejected" && x.status !== "cancel");
  return {
    rows: rows.length,
    users: users.size,
    went_negative: rows.filter((r) => r.wallet_after_take_back < 0).length,
    negative_total: round2(rows.reduce((s, r) => s + Math.min(0, r.wallet_after_take_back), 0)),
    won: rows.filter((r) => r.won_total > 0).length,
    won_total: round2(rows.reduce((s, r) => s + r.won_total, 0)),
    took_money_out: rows.filter(tookOut).length,
    played_coin_flip: rows.filter((r) => r.coin_flip_count > 0).length,
    coin_flip_total: round2(rows.reduce((s, r) => s + r.coin_flip_total, 0)),
  };
}

module.exports = new PlayedForwardService();
module.exports.pairWindows = pairWindows;
