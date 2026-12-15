// Playcode -> Gaming Helper sync: a match that an admin already made by hand in Gaming Helper (during a sync
// outage, say) must be LINKED to the Playcode match when the sync arrives later, not created a second time.
//
// Run with:  node --test tests/internalSyncMatchLinking.test.js
// With more than one DB test file use:  node --test --test-concurrency=1 <files>
// (two files writing tbl_upcoming_match at the same moment can deadlock in MariaDB; that is the test setup, not the sync).
//
// Needs the LOCAL gaming_rewamp database. It writes throwaway rows (names starting "ZZ-link-test", Playcode ids
// 98000000 and up) into tbl_upcoming_match and tbl_playcode_sync_map and removes them afterwards.
// Never point it at a live database.

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../config/database');
const syncModel = require('../models/internalSyncModel');

const PREFIX = 'ZZ-link-test';
const FIRST_PLAYCODE_ID = 98000000;
let counter = 0;
const nextPlaycodeId = () => FIRST_PLAYCODE_ID + (counter += 1);

const TEAM_ONE = 91000001; // no real team is needed: the sync model works on ids
const TEAM_TWO = 91000002;
const TIME = '["15:47"]'; // the format both systems store: a JSON list of times

// Only this file's own range (98000000 to 98999999), so test files can run side by side without touching each other.
const LAST_PLAYCODE_ID = FIRST_PLAYCODE_ID + 999999;

const cleanup = async () => {
  await db.query("DELETE FROM tbl_playcode_sync_map WHERE entity_type = 'match' AND playcode_id BETWEEN ? AND ?", [FIRST_PLAYCODE_ID, LAST_PLAYCODE_ID]);
  await db.query('DELETE FROM tbl_upcoming_match WHERE match_name LIKE ?', [`${PREFIX}%`]);
  await db.query('DELETE FROM tbl_upcoming_match WHERE playcode_match_id BETWEEN ? AND ?', [FIRST_PLAYCODE_ID, LAST_PLAYCODE_ID]);
};

// A match an admin made by hand in Gaming Helper: no Playcode id.
const manualMatch = async (overrides = {}) => {
  const row = {
    match_name: `${PREFIX} manual ${Math.random().toString(36).slice(2, 8)}`,
    team_one_name: TEAM_ONE,
    team_two_name: TEAM_TWO,
    match_date: '2026-12-05',
    match_time: TIME,
    status: 1,
    isLive: 0,
    cancel: 1,
    win_ratio: '["75"]',
    ...overrides,
  };
  const [result] = await db.execute(
    `INSERT INTO tbl_upcoming_match (match_name, team_one_name, team_two_name, match_date, match_time, isHomePage, match_title, win_ratio, max_bet, status, isLive, cancel, userBy, modified, ext_time, playcode_match_id)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, 100, ?, ?, ?, 1, NOW(), 0, ?)`,
    [row.match_name, row.team_one_name, row.team_two_name, row.match_date, row.match_time, row.match_name, row.win_ratio, row.status, row.isLive, row.cancel, overrides.playcode_match_id ?? null]
  );
  return { id: result.insertId, ...row };
};

// What the receiver passes to the model: the Playcode match with Gaming Helper team ids already resolved.
const incoming = (overrides = {}) => ({
  id: nextPlaycodeId(),
  match_name: `${PREFIX} from playcode`,
  team_one_name: TEAM_ONE,
  team_two_name: TEAM_TWO,
  match_date: '2026-12-05',
  match_time: TIME,
  status: 0,
  isLive: 0,
  cancel: 1,
  max_bet: 500,
  userBy: 1,
  ...overrides,
});

const count = async (where, params) => (await db.query(`SELECT COUNT(*) AS n FROM tbl_upcoming_match WHERE ${where}`, params))[0][0].n;
const rowOf = async (id) => (await db.query('SELECT * FROM tbl_upcoming_match WHERE id = ?', [id]))[0][0];
const mapOf = async (playcodeId) =>
  (await db.query("SELECT gaming_helper_id FROM tbl_playcode_sync_map WHERE entity_type = 'match' AND playcode_id = ?", [playcodeId]))[0][0];

test.before(cleanup);
test.after(async () => {
  await cleanup();
  await db.end();
});
test.beforeEach(cleanup);

test('a match made by hand in Gaming Helper is linked, not created twice', async () => {
  const manual = await manualMatch();
  const sent = incoming();

  const result = await syncModel.upsertMatch(sent, 'create');

  assert.equal(result.id, manual.id);
  assert.equal(result.linked_existing, true);
  assert.equal(await count('team_one_name = ? AND team_two_name = ? AND match_date = ?', [TEAM_ONE, TEAM_TWO, '2026-12-05']), 1);
  assert.equal((await rowOf(manual.id)).playcode_match_id, sent.id);
  assert.equal((await mapOf(sent.id)).gaming_helper_id, manual.id);
});

test('linking changes nothing else on the match: it may already have bets', async () => {
  const manual = await manualMatch({ status: 1, isLive: 1, win_ratio: '["75"]' });
  await syncModel.upsertMatch(incoming({ status: 0, isLive: 0, max_bet: 999, match_name: `${PREFIX} renamed` }), 'create');

  const after = await rowOf(manual.id);
  assert.equal(after.status, 1);
  assert.equal(after.isLive, 1);
  assert.equal(after.win_ratio, '["75"]');
  assert.equal(after.max_bet, 100);
  assert.equal(after.match_name, manual.match_name);
});

test('sending the same create again is harmless: still one match, no second link', async () => {
  const manual = await manualMatch();
  const sent = incoming();
  await syncModel.upsertMatch(sent, 'create');
  const again = await syncModel.upsertMatch(sent, 'create');

  assert.equal(again.id, manual.id);
  assert.equal(again.linked_existing, undefined); // found by its link this time
  assert.equal(await count('team_one_name = ? AND team_two_name = ? AND match_date = ?', [TEAM_ONE, TEAM_TWO, '2026-12-05']), 1);
});

test('with no match made by hand, a new match is still created and linked as before', async () => {
  const sent = incoming();
  const result = await syncModel.upsertMatch(sent, 'create');

  assert.notEqual(result.linked_existing, true);
  const row = await rowOf(result.id);
  assert.equal(row.playcode_match_id, sent.id);
  assert.equal(row.match_name, sent.match_name);
  assert.equal((await mapOf(sent.id)).gaming_helper_id, result.id);
});

test('a different date, time or team is not mistaken for the match made by hand', async () => {
  const manual = await manualMatch();
  const otherDate = await syncModel.upsertMatch(incoming({ match_date: '2026-12-06' }), 'create');
  const otherTime = await syncModel.upsertMatch(incoming({ match_time: '["16:30"]' }), 'create');
  const otherTeam = await syncModel.upsertMatch(incoming({ team_two_name: TEAM_TWO + 1 }), 'create');

  for (const result of [otherDate, otherTime, otherTeam]) {
    assert.notEqual(result.id, manual.id);
    assert.notEqual(result.linked_existing, true);
  }
  assert.equal((await rowOf(manual.id)).playcode_match_id, null);
});

test('a match that already belongs to another Playcode match is never taken over', async () => {
  const owned = await manualMatch({ playcode_match_id: nextPlaycodeId() });
  const second = await syncModel.upsertMatch(incoming(), 'create');

  assert.notEqual(second.id, owned.id);
  assert.equal(await count('team_one_name = ? AND team_two_name = ? AND match_date = ?', [TEAM_ONE, TEAM_TWO, '2026-12-05']), 2);
});

test('with two matches made by hand, the older one is linked and the other is left alone', async () => {
  const older = await manualMatch();
  const newer = await manualMatch();
  const result = await syncModel.upsertMatch(incoming(), 'create');

  assert.equal(result.id, older.id);
  assert.equal((await rowOf(newer.id)).playcode_match_id, null);
});

test('an update for a match with no link links the one made by hand', async () => {
  const manual = await manualMatch();
  const sent = incoming();
  const result = await syncModel.upsertMatch(sent, 'update');

  assert.equal(result.id, manual.id);
  assert.equal(result.linked_existing, true);
});

test('an update for a match with no link and nothing to link to is still refused, as before', async () => {
  await assert.rejects(() => syncModel.upsertMatch(incoming(), 'update'), (error) => {
    assert.equal(error.statusCode ?? error.status, 404);
    assert.match(error.message, /mapping not found/);
    return true;
  });
});

test('nothing is linked when the match has no time or date to compare', async () => {
  await manualMatch();
  const noTime = await syncModel.upsertMatch(incoming({ match_time: null }), 'create');
  assert.notEqual(noTime.linked_existing, true);
});
