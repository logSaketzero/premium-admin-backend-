// The 6-month archive job must never move a user's newest wallet row: the balance is the total_amount of
// that row, so archiving it makes the user's balance read as 0 (user 16065 lost 10.80 this way).
//
// Run with:  node --test tests/archiveKeepsLatestBalanceRow.test.js
//
// Runs the real job against an in-memory SQLite database through a small adapter that looks like a
// mysql2 connection (SQLite understands the same SELECT / INSERT ... SELECT / DELETE ... IN statements).
// No MySQL, no network and no live data is touched.

const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { archiveOldTransactionHistory } = require('../cron-jobs/jobs/archive-old-transaction-history');

const COLUMNS = `trans_id INTEGER PRIMARY KEY, user_id INTEGER, debit_amount REAL, total_amount REAL, transaction_date TEXT`;

function makeConnection() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`CREATE TABLE tbl_transaction_history (${COLUMNS}); CREATE TABLE tbl_archive_trans_his (${COLUMNS});`);
  const connection = {
    sqlite,
    async beginTransaction() { sqlite.exec('BEGIN'); },
    async commit() { sqlite.exec('COMMIT'); },
    async rollback() { sqlite.exec('ROLLBACK'); },
    async query(sql, params = []) {
      const show = /^SHOW COLUMNS FROM `(\w+)`/.exec(sql);
      if (show) return [sqlite.prepare(`PRAGMA table_info(${show[1]})`).all().map((c) => ({ Field: c.name }))];
      const statement = sql.replace(/\s+FOR UPDATE\s*$/i, ''); // SQLite has no row locks
      const prepared = sqlite.prepare(statement);
      if (/^\s*SELECT/i.test(statement)) return [prepared.all(...params)];
      return [{ affectedRows: Number(prepared.run(...params).changes) }];
    },
  };
  return connection;
}

const insert = (connection, rows) => {
  const prepared = connection.sqlite.prepare('INSERT INTO tbl_transaction_history VALUES (?, ?, ?, ?, ?)');
  for (const row of rows) prepared.run(...row);
};
const ids = (connection, table) =>
  connection.sqlite.prepare(`SELECT trans_id FROM ${table} ORDER BY trans_id`).all().map((r) => Number(r.trans_id));

test('a user whose rows are all old keeps the newest one, and the older ones are archived', async () => {
  const connection = makeConnection();
  insert(connection, [
    [1, 16065, 0, 10.0, '2026-03-31 18:49:36'],
    [2, 16065, 10.0, 0.0, '2026-04-25 23:53:08'],
    [3, 16065, 0, 10.8, '2026-04-27 18:27:47'], // the balance
  ]);
  const moved = await archiveOldTransactionHistory(connection);
  assert.equal(moved, 2);
  assert.deepEqual(ids(connection, 'tbl_transaction_history'), [3]);
  assert.deepEqual(ids(connection, 'tbl_archive_trans_his'), [1, 2]);
  const [balance] = connection.sqlite.prepare('SELECT total_amount FROM tbl_transaction_history WHERE user_id = 16065 ORDER BY trans_id DESC LIMIT 1').all();
  assert.equal(balance.total_amount, 10.8);
});

test('a user with recent activity: old rows are archived and the newest row stays', async () => {
  const connection = makeConnection();
  const recent = new Date().toISOString().slice(0, 19).replace('T', ' ');
  insert(connection, [
    [10, 7, 0, 100, '2026-01-01 10:00:00'],
    [11, 7, 5, 95, recent],
  ]);
  const moved = await archiveOldTransactionHistory(connection);
  assert.equal(moved, 1);
  assert.deepEqual(ids(connection, 'tbl_transaction_history'), [11]);
});

test('users are judged separately, and a user with a single old row keeps it', async () => {
  const connection = makeConnection();
  insert(connection, [
    [20, 1, 0, 50, '2026-01-01 00:00:00'],
    [21, 2, 0, 7, '2026-01-02 00:00:00'],
    [22, 1, 5, 45, '2026-01-03 00:00:00'],
  ]);
  const moved = await archiveOldTransactionHistory(connection);
  assert.equal(moved, 1); // only user 1's older row
  assert.deepEqual(ids(connection, 'tbl_transaction_history'), [21, 22]);
  assert.deepEqual(ids(connection, 'tbl_archive_trans_his'), [20]);
});

test('running the job again moves nothing more and ends (no endless loop on the kept rows)', async () => {
  const connection = makeConnection();
  insert(connection, [[30, 3, 0, 9, '2026-01-01 00:00:00'], [31, 3, 0, 12, '2026-01-02 00:00:00']]);
  assert.equal(await archiveOldTransactionHistory(connection), 1);
  assert.equal(await archiveOldTransactionHistory(connection), 0);
  assert.deepEqual(ids(connection, 'tbl_transaction_history'), [31]);
});

test('rows with no user are still archived', async () => {
  const connection = makeConnection();
  insert(connection, [[40, null, 0, 1, '2026-01-01 00:00:00']]);
  assert.equal(await archiveOldTransactionHistory(connection), 1);
  assert.deepEqual(ids(connection, 'tbl_transaction_history'), []);
});
