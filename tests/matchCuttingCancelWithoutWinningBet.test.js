// Match cutting: a user who bet only on the LOSING team and then cancelled it himself is cut too (before, only a user
// who ALSO had a winning-team bet was cut). The admin gives the real toss time as From Time, so only cancels after it
// are in the cut. Admin refunds and fake deposits are never cut by this rule.
//
// Run with:  node --test tests/matchCuttingCancelWithoutWinningBet.test.js
//
// Needs the LOCAL gaming_rewamp database. Every row it writes (matches, bets, ledger rows, winner) belongs to
// throwaway match and user ids and is deleted afterwards. Never point it at a live database.

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');

// The toast pipeline must not run here.
const notified = [];
const notifyPath = require.resolve('../helpers/notifyUser');
require.cache[notifyPath] = {
  id: notifyPath, filename: notifyPath, loaded: true,
  exports: { notifyUsers: async (userIds) => { notified.push(...userIds); } },
};

const db = require('../config/database');
const service = require('../services/matchCuttingService');

const DAY = '2026-12-03';
const WIN = 990000001; // winning team id
const LOSE = 990000002; // losing team id
let userBase = 99100000;
let betSeq = 990000000;
const matchIds = [];
const usedUsers = [];

async function makeMatch() {
  const [m] = await db.query(
    `INSERT INTO tbl_upcoming_match (match_name, team_one_name, team_two_name, match_date, match_time, win_ratio, modified, status)
     VALUES ('ZZ cut test', ?, ?, ?, '["12:30"]', '["98"]', NOW(), 1)`, [WIN, LOSE, DAY]);
  matchIds.push(m.insertId);
  await db.query(
    `INSERT INTO tbl_winner (match_id, team_id, win_ratio, userBy, win_date, archive) VALUES (?, ?, '["98"]', 1, ?, '0')`,
    [m.insertId, WIN, `${DAY} 12:23:24`]);
  return m.insertId;
}

// A user with an older balance row (previous day) so the running balance is known.
async function makeUser(balance) {
  userBase += 1;
  usedUsers.push(userBase);
  await db.query(
    `INSERT INTO tbl_transaction_history (user_id, credit_amount, debit_amount, total_amount, type, t_status, transaction_date, userBy)
     VALUES (?, ?, 0, ?, 'Credit', 'Deposit by Admin', '2026-12-02 10:00:00', 0)`, [userBase, balance, balance]);
  return userBase;
}

async function addBet(matchId, userId, teamId, amount, { cancelBy = null } = {}) {
  betSeq += 1;
  await db.query(
    `INSERT INTO tbl_bet (bet_id, user_id, match_id, team_id, toss_id, amount, bonus_amount, wallet_amount, status, cancel_by, bet_date, cancel_date)
     VALUES (?, ?, ?, ?, 1, ?, 0, ?, ?, ?, ?, ?)`,
    [betSeq, userId, matchId, teamId, amount, amount, cancelBy ? 0 : 1, cancelBy, `${DAY} 11:00:00`, cancelBy ? `${DAY} 12:10:00` : null]);
  return betSeq;
}

// ledger row of the match; balance is whatever the user's newest row says, we only need the type and the time
async function addLedger(matchId, userId, betId, tStatus, amount, time, { userBy = 0 } = {}) {
  const credit = tStatus === 'Cancel' ? amount : 0;
  const debit = tStatus === 'Bet' ? amount : 0;
  await db.query(
    `INSERT INTO tbl_transaction_history (bet_id, match_id, user_id, credit_amount, debit_amount, total_amount, type, t_status, transaction_date, userBy)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
    [betId, matchId, userId, credit, debit, credit ? 'Credit' : 'Debit', tStatus, `${DAY} ${time}`, userBy]);
}

// a winning bet with a report row, so the Bet branch (net profit) cuts it
async function addWinningBet(matchId, userId, betAmount, winAmount, time) {
  const betId = await addBet(matchId, userId, WIN, betAmount);
  await addLedger(matchId, userId, betId, 'Bet', betAmount, time);
  await db.query(
    `INSERT INTO tbl_report (bet_id, user_id, match_id, team_id, bet_amount, bet_from_wallet, win_amount, status, inserted_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`, [betId, userId, matchId, WIN, betAmount, betAmount, winAmount, `${DAY} ${time}`]);
  return betId;
}

const cutRows = async (matchId) => (await db.query(
  `SELECT user_id, ref_bet_id, debit_amount, total_amount, t_status, match_cutting FROM tbl_transaction_history
   WHERE match_id = ? AND match_cutting = 1 ORDER BY trans_id`, [matchId]))[0];
const byUser = (rows, userId) => rows.filter((r) => Number(r.user_id) === userId);

test.after(async () => {
  for (const id of matchIds) {
    await db.query('DELETE FROM tbl_transaction_history WHERE match_id = ?', [id]);
    await db.query('DELETE FROM tbl_bet WHERE match_id = ?', [id]);
    await db.query('DELETE FROM tbl_report WHERE match_id = ?', [id]);
    await db.query('DELETE FROM tbl_winner WHERE match_id = ?', [id]);
    await db.query('DELETE FROM tbl_upcoming_match WHERE id = ?', [id]);
  }
  for (const u of usedUsers) await db.query('DELETE FROM tbl_transaction_history WHERE user_id = ?', [u]);
  await db.end();
});

test('a user who only bet on the losing team and cancelled it himself after From Time is cut', async () => {
  const matchId = await makeMatch();
  const u = await makeUser(1000);
  const bet = await addBet(matchId, u, LOSE, 500, { cancelBy: 'By User' });
  await addLedger(matchId, u, bet, 'Cancel', 500, '12:10:40');

  const res = await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  const rows = byUser(await cutRows(matchId), u);
  assert.equal(rows.length, 1);
  assert.equal(Number(rows[0].debit_amount), 500, 'the refund is taken back');
  assert.equal(Number(rows[0].ref_bet_id), bet);
  assert.equal(rows[0].t_status, 'Withdrawal by Admin');
  assert.equal(res.count, 1);
  assert.ok(notified.includes(u), 'the user is notified like every cut user');
  const [[m]] = await db.query('SELECT balance_cut FROM tbl_upcoming_match WHERE id = ?', [matchId]);
  assert.equal(Number(m.balance_cut), 1);
});

test('a cancel BEFORE From Time (before the toss) is not cut', async () => {
  const matchId = await makeMatch();
  const early = await makeUser(1000);
  const late = await makeUser(1000);
  const b1 = await addBet(matchId, early, LOSE, 2000, { cancelBy: 'By User' });
  await addLedger(matchId, early, b1, 'Cancel', 2000, '11:07:43');
  const b2 = await addBet(matchId, late, LOSE, 300, { cancelBy: 'By User' });
  await addLedger(matchId, late, b2, 'Cancel', 300, '12:10:00');

  await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  const rows = await cutRows(matchId);
  assert.equal(byUser(rows, early).length, 0, 'cancelled before the toss: untouched');
  assert.equal(byUser(rows, late).length, 1);
});

test('without From Time every losing-team user cancel of that date is in the cut (why From Time must be the toss time)', async () => {
  const matchId = await makeMatch();
  const early = await makeUser(1000);
  const b1 = await addBet(matchId, early, LOSE, 2000, { cancelBy: 'By User' });
  await addLedger(matchId, early, b1, 'Cancel', 2000, '11:07:43');

  await service.performCut({ matchId, fromDate: DAY, fromTime: '' });
  assert.equal(byUser(await cutRows(matchId), early).length, 1);
});

test('the old rule is unchanged: a user with a winning bet is cut for the winning profit AND the losing cancel', async () => {
  const matchId = await makeMatch();
  const u = await makeUser(1000);
  await addWinningBet(matchId, u, 200, 300, '12:05:00'); // net profit 100
  const lose = await addBet(matchId, u, LOSE, 400, { cancelBy: 'By User' });
  await addLedger(matchId, u, lose, 'Cancel', 400, '12:15:00');

  await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  const rows = byUser(await cutRows(matchId), u);
  assert.deepEqual(rows.map((r) => Number(r.debit_amount)).sort((a, b) => a - b), [100, 400]);
});

test('cancels of a winning-team bet, and a losing bet that was not cancelled, are not cut', async () => {
  const matchId = await makeMatch();
  const winCancel = await makeUser(1000);
  const lostOnly = await makeUser(1000);
  const wb = await addBet(matchId, winCancel, WIN, 250, { cancelBy: 'By User' });
  await addLedger(matchId, winCancel, wb, 'Cancel', 250, '12:11:00');
  const lb = await addBet(matchId, lostOnly, LOSE, 150);
  await addLedger(matchId, lostOnly, lb, 'Bet', 150, '12:12:00');

  await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  const rows = await cutRows(matchId);
  assert.equal(byUser(rows, winCancel).length, 0);
  assert.equal(byUser(rows, lostOnly).length, 0);
});

test('admin refunds are never cut by the new rule: a cancel row written by an admin, or a bet marked cancelled by admin', async () => {
  const matchId = await makeMatch();
  const adminRow = await makeUser(1000);
  const relabelled = await makeUser(1000);
  const b1 = await addBet(matchId, adminRow, LOSE, 600, { cancelBy: 'By Admin' });
  await addLedger(matchId, adminRow, b1, 'Cancel', 600, '12:12:00', { userBy: 7 });
  const b2 = await addBet(matchId, relabelled, LOSE, 700, { cancelBy: 'By Admin' });
  await addLedger(matchId, relabelled, b2, 'Cancel', 700, '12:13:00'); // userBy 0 but the bet says By Admin

  const res = await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  const rows = await cutRows(matchId);
  assert.equal(byUser(rows, adminRow).length, 0);
  assert.equal(byUser(rows, relabelled).length, 0);
  assert.equal(res.count, 0);
});

test('two user cancels of one user are both cut and the balance chain adds up', async () => {
  const matchId = await makeMatch();
  const u = await makeUser(2000);
  const b1 = await addBet(matchId, u, LOSE, 300, { cancelBy: 'By User' });
  await addLedger(matchId, u, b1, 'Cancel', 300, '12:20:00');
  const b2 = await addBet(matchId, u, LOSE, 200, { cancelBy: 'By User' });
  await addLedger(matchId, u, b2, 'Cancel', 200, '12:25:00');

  await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  const rows = byUser(await cutRows(matchId), u);
  assert.equal(rows.length, 2);
  // the running balance starts from the user's newest ledger row at the time of the cut (the 2nd cancel row, total 0 in this test)
  const first = Number(rows[0].total_amount);
  assert.equal(Number(rows[1].total_amount), Number((first - Number(rows[1].debit_amount)).toFixed(2)), 'each row continues from the one before');
});

test('the cut is still one-shot and Undo removes the new rows', async () => {
  const matchId = await makeMatch();
  const u = await makeUser(1000);
  const bet = await addBet(matchId, u, LOSE, 500, { cancelBy: 'By User' });
  await addLedger(matchId, u, bet, 'Cancel', 500, '12:10:00');

  await service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' });
  await assert.rejects(service.performCut({ matchId, fromDate: DAY, fromTime: '12:00' }), /already been cut/);

  const preview = await service.previewUndo(matchId);
  assert.equal(preview.total, 1);
  assert.equal(preview.excluded, 0);
  await service.saveUndo(matchId);
  assert.equal((await cutRows(matchId)).length, 0, 'the cut rows are gone after Undo');
  const [[m]] = await db.query('SELECT balance_cut FROM tbl_upcoming_match WHERE id = ?', [matchId]);
  assert.equal(Number(m.balance_cut), 0);
  await db.query('DELETE FROM tbl_match_cutting_log WHERE match_id = ?', [matchId]).catch(() => {});
});
