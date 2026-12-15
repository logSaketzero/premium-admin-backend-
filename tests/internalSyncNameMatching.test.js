// Playcode -> Gaming Helper sync, end to end through the real receiver (internalSyncService):
//   * a TEAM that already exists in Gaming Helper is found by its NAME and linked, not created again
//   * a MATCH an admin made by hand is found by its two teams + date + time and linked, not created again
//
// Run with:  node --test tests/internalSyncNameMatching.test.js
// With more than one DB test file use:  node --test --test-concurrency=1 <files>
// (two files writing tbl_upcoming_match at the same moment can deadlock in MariaDB; that is the test setup, not the sync).
//
// Needs the LOCAL gaming_rewamp database. It writes throwaway rows (names starting "ZZ-name-test", Playcode ids
// 97000000 and up) into tbl_team, tbl_upcoming_match and tbl_playcode_sync_map and removes them afterwards.
// Never point it at a live database.

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');

// The receiver clears a Redis cache after a match sync; no Redis is needed for this test.
require.cache[require.resolve('../utils/cacheHelper')] = {
  id: require.resolve('../utils/cacheHelper'),
  filename: require.resolve('../utils/cacheHelper'),
  loaded: true,
  exports: { clearUpcomingMatchesCache: async () => {} },
};

const db = require('../config/database');
const service = require('../services/internalSyncService');

const NAME = 'ZZ-name-test';
const FIRST_ID = 97000000;
let counter = 0;
const nextId = () => FIRST_ID + (counter += 1);
const TIME = '["15:47"]';
const DATE = '2026-12-07';

// Only this file's own range (97000000 to 97999999), so test files can run side by side without touching each other.
const LAST_ID = FIRST_ID + 999999;

const cleanup = async () => {
  await db.query('DELETE FROM tbl_playcode_sync_map WHERE playcode_id BETWEEN ? AND ?', [FIRST_ID, LAST_ID]);
  await db.query('DELETE FROM tbl_upcoming_match WHERE match_name LIKE ? OR playcode_match_id BETWEEN ? AND ?', [`${NAME}%`, FIRST_ID, LAST_ID]);
  await db.query('DELETE FROM tbl_team WHERE team_name LIKE ? OR playcode_team_id BETWEEN ? AND ?', [`%${NAME}%`, FIRST_ID, LAST_ID]);
};

// A team an admin already made in Gaming Helper (no Playcode link).
const manualTeam = async (suffix) => {
  const [result] = await db.execute(
    "INSERT INTO tbl_team (team_name, team_logo, status, userBy, modified, archive) VALUES (?, '', 1, 1, NOW(), '0')",
    [`${NAME} ${suffix}`]
  );
  return { id: result.insertId, name: `${NAME} ${suffix}` };
};

const manualMatch = async (teamOne, teamTwo, overrides = {}) => {
  const row = { date: DATE, time: TIME, status: 1, ...overrides };
  const [result] = await db.execute(
    `INSERT INTO tbl_upcoming_match (match_name, team_one_name, team_two_name, match_date, match_time, isHomePage, match_title, win_ratio, max_bet, status, isLive, cancel, userBy, modified, ext_time)
     VALUES (?, ?, ?, ?, ?, 0, ?, '["75"]', 100, ?, 0, 1, 1, NOW(), 0)`,
    [`${NAME} manual match`, teamOne.id, teamTwo.id, row.date, row.time, `${NAME} manual match`, row.status]
  );
  return result.insertId;
};

// What Playcode sends.
const teamPayload = (playcodeId, name, operation = 'create') => ({
  source: 'playcode-admin',
  operation,
  entity_id: playcodeId,
  team: { id: playcodeId, team_name: name, team_logo: '', status: 1, archive: 0, userBy: 1 },
});

const matchPayload = (playcodeMatchId, playcodeTeamOne, playcodeTeamTwo, names, overrides = {}) => ({
  source: 'playcode-admin',
  operation: 'create',
  entity_id: playcodeMatchId,
  match: {
    id: playcodeMatchId,
    match_name: `${NAME} from playcode`,
    team_one_name: playcodeTeamOne,
    team_two_name: playcodeTeamTwo,
    team_one_name_text: names[0],
    team_two_name_text: names[1],
    match_date: DATE,
    match_time: TIME,
    status: 1,
    isLive: 0,
    cancel: 1,
    max_bet: 500,
    userBy: 1,
    ...overrides,
  },
});

const one = async (sql, params) => (await db.query(sql, params))[0][0];
const teamsNamed = async (name) => (await one('SELECT COUNT(*) AS n FROM tbl_team WHERE LOWER(TRIM(team_name)) = LOWER(TRIM(?))', [name])).n;
const matchesOn = async (teamOne, teamTwo) =>
  (await one('SELECT COUNT(*) AS n FROM tbl_upcoming_match WHERE team_one_name = ? AND team_two_name = ? AND match_date = ?', [teamOne, teamTwo, DATE])).n;

test.before(cleanup);
test.beforeEach(cleanup);
test.after(async () => {
  await cleanup();
  await db.end();
});

test('TEAM: a team made by hand is found by its name (any letter case, extra spaces) and linked, not created again', async () => {
  const lions = await manualTeam('Lions');
  const playcodeId = nextId();

  const result = await service.syncTeam(teamPayload(playcodeId, `  ${NAME.toUpperCase()} lions  `));

  assert.equal(result.id, lions.id);
  assert.equal(await teamsNamed(lions.name), 1);
  const linked = await one('SELECT playcode_team_id FROM tbl_team WHERE id = ?', [lions.id]);
  assert.equal(linked.playcode_team_id, playcodeId);
  const map = await one("SELECT gaming_helper_id FROM tbl_playcode_sync_map WHERE entity_type = 'team' AND playcode_id = ?", [playcodeId]);
  assert.equal(map.gaming_helper_id, lions.id);
});

test('TEAM: sending the same team again changes nothing and creates nothing', async () => {
  const lions = await manualTeam('Lions');
  const playcodeId = nextId();
  await service.syncTeam(teamPayload(playcodeId, lions.name));
  const again = await service.syncTeam(teamPayload(playcodeId, lions.name, 'update'));

  assert.equal(again.id, lions.id);
  assert.equal(await teamsNamed(lions.name), 1);
});

test('TEAM: with no team of that name in Gaming Helper, a new team is created and linked', async () => {
  const playcodeId = nextId();
  const result = await service.syncTeam(teamPayload(playcodeId, `${NAME} Brand New`));
  assert.equal(await teamsNamed(`${NAME} Brand New`), 1);
  const row = await one('SELECT playcode_team_id FROM tbl_team WHERE id = ?', [result.id]);
  assert.equal(row.playcode_team_id, playcodeId);
});

test('TEAM: a team that already belongs to another Playcode team is never taken over', async () => {
  const lions = await manualTeam('Lions');
  await service.syncTeam(teamPayload(nextId(), lions.name)); // links it to the first Playcode team
  const second = await service.syncTeam(teamPayload(nextId(), lions.name)); // a different Playcode team, same name

  assert.notEqual(second.id, lions.id);
  assert.equal(await teamsNamed(lions.name), 2);
});

test('MATCH: made by hand during an outage, then the sync arrives: teams linked by name, match linked by teams + date + time, nothing duplicated', async () => {
  const lions = await manualTeam('Lions');
  const tigers = await manualTeam('Tigers');
  const matchId = await manualMatch(lions, tigers);
  const [pcLions, pcTigers, pcMatch] = [nextId(), nextId(), nextId()];

  // The match arrives first, before any team was synced, exactly as after an outage.
  const result = await service.syncMatch(matchPayload(pcMatch, pcLions, pcTigers, [lions.name, tigers.name]));

  assert.equal(result.gaming_helper_match_id, matchId);
  assert.equal(result.linked_existing, true);
  assert.equal(await matchesOn(lions.id, tigers.id), 1);
  assert.equal(await teamsNamed(lions.name), 1);
  assert.equal(await teamsNamed(tigers.name), 1);
  const row = await one('SELECT playcode_match_id FROM tbl_upcoming_match WHERE id = ?', [matchId]);
  assert.equal(row.playcode_match_id, pcMatch);
});

test('MATCH: the same, with the two teams synced first (the order the retry job uses)', async () => {
  const lions = await manualTeam('Lions');
  const tigers = await manualTeam('Tigers');
  const matchId = await manualMatch(lions, tigers);
  const [pcLions, pcTigers, pcMatch] = [nextId(), nextId(), nextId()];

  await service.syncTeam(teamPayload(pcLions, lions.name, 'update'));
  await service.syncTeam(teamPayload(pcTigers, tigers.name, 'update'));
  const result = await service.syncMatch(matchPayload(pcMatch, pcLions, pcTigers, [lions.name, tigers.name]));

  assert.equal(result.gaming_helper_match_id, matchId);
  assert.equal(await matchesOn(lions.id, tigers.id), 1);
});

test('MATCH: retrying the create over and over still leaves one match', async () => {
  const lions = await manualTeam('Lions');
  const tigers = await manualTeam('Tigers');
  const matchId = await manualMatch(lions, tigers);
  const [pcLions, pcTigers, pcMatch] = [nextId(), nextId(), nextId()];
  const payload = matchPayload(pcMatch, pcLions, pcTigers, [lions.name, tigers.name]);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await service.syncMatch(payload);
    assert.equal(result.gaming_helper_match_id, matchId);
  }
  assert.equal(await matchesOn(lions.id, tigers.id), 1);
});

test('MATCH: the match made by hand is not changed when it is linked (it may already have bets)', async () => {
  const lions = await manualTeam('Lions');
  const tigers = await manualTeam('Tigers');
  const matchId = await manualMatch(lions, tigers, { status: 1 });
  await service.syncMatch(matchPayload(nextId(), nextId(), nextId(), [lions.name, tigers.name], { status: 0, max_bet: 999 }));

  const row = await one('SELECT status, max_bet, win_ratio, match_name FROM tbl_upcoming_match WHERE id = ?', [matchId]);
  assert.equal(row.status, 1);
  assert.equal(row.max_bet, 100);
  assert.equal(row.win_ratio, '["75"]');
  assert.equal(row.match_name, `${NAME} manual match`);
});

test('MATCH: a different time is a different match: a new one is created, the hand-made one is left alone', async () => {
  const lions = await manualTeam('Lions');
  const tigers = await manualTeam('Tigers');
  const matchId = await manualMatch(lions, tigers);
  const result = await service.syncMatch(matchPayload(nextId(), nextId(), nextId(), [lions.name, tigers.name], { match_time: '["18:30"]' }));

  assert.notEqual(result.gaming_helper_match_id, matchId);
  assert.notEqual(result.linked_existing, true);
  assert.equal(await matchesOn(lions.id, tigers.id), 2);
  assert.equal((await one('SELECT playcode_match_id FROM tbl_upcoming_match WHERE id = ?', [matchId])).playcode_match_id, null);
});

test('MATCH: if the team names do not exist in Gaming Helper, it is refused as before and nothing is created', async () => {
  // Only this file's own rows are counted: other test files may be writing to the same table at the same time.
  const mine = async () => (await one('SELECT COUNT(*) AS n FROM tbl_upcoming_match WHERE match_name LIKE ? OR playcode_match_id BETWEEN ? AND ?', [`${NAME}%`, FIRST_ID, LAST_ID])).n;
  const before = await mine();
  await assert.rejects(
    () => service.syncMatch(matchPayload(nextId(), nextId(), nextId(), [`${NAME} Nobody`, `${NAME} Nowhere`])),
    (error) => {
      assert.equal(error.statusCode, 400);
      assert.match(error.message, /teams must be synchronized first/);
      return true;
    }
  );
  assert.equal(await mine(), before);
});
