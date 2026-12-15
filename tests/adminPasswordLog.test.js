// tbl_user_email_pwd_log (was tbl_user_email_log): it now also records a password an admin sets for a user. Over real
// HTTP through the real router, with a real signed admin token, against the LOCAL database.
//
// Run with:  node --test tests/adminPasswordLog.test.js
//
// Needs the LOCAL gaming_rewamp database with the user API's sql/20261201-user-email-pwd-log.sql applied (and
// migrations/20261128-must-change-password.sql for the flag). It writes throwaway users and log rows and deletes them
// afterwards. Never point it at a live database.

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const db = require('../config/database');
const errorHandler = require('../errors/errorHandler');
const registerUserModel = require('../models/registerUserModel');

const stamp = Date.now();
let counter = 0;
const userIds = [];
let admin;
let server;
let base;

const token = (id) => jwt.sign({ id, type: 'access' }, process.env.JWT_SECRET, { expiresIn: '5m' });

async function makeUser(password = 'Old@12345') {
  counter += 1;
  const [r] = await db.query(
    `INSERT INTO tbl_registration (first_name, last_name, email, password, phone, pincode, state, is_eighteen, is_verified, user_status, created, status, ip_status, session_token, refresh_token)
     VALUES ('LogTest', 'Throwaway', ?, ?, ?, '000000', 'Delhi', 1, 1, 'active', NOW(), 1, 1, 'tok', 'ref')`,
    [`admin-log-${stamp}-${counter}@invalid.local`, await bcrypt.hash(password, 4), `6${String(Date.now()).slice(-8)}${counter}`.slice(0, 10)]
  );
  userIds.push(r.insertId);
  return r.insertId;
}
const logRows = async (userId) => (await db.query('SELECT * FROM tbl_user_email_pwd_log WHERE user_id = ? ORDER BY id', [userId]))[0];
const userRow = async (id) => (await db.query('SELECT * FROM tbl_registration WHERE id = ?', [id]))[0][0];

async function adminChange(body, headers = {}, who = admin.id) {
  const res = await fetch(`${base}/api/register-user/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(who)}`, ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

test.before(async () => {
  [[admin]] = await db.query('SELECT id, name, user_name FROM tbl_admin ORDER BY id LIMIT 1');
  assert.ok(admin, 'the local database needs at least one admin');
  const app = express();
  app.use(express.json());
  app.use('/api/register-user', require('../routes/registerUserRouter'));
  app.use(errorHandler);
  server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  for (const id of userIds) {
    await db.query('DELETE FROM tbl_user_email_pwd_log WHERE user_id = ?', [id]);
    await db.query('DELETE FROM tbl_user_trusted_device WHERE user_id = ?', [id]).catch(() => {});
    await db.query('DELETE FROM tbl_login_challenge WHERE user_id = ?', [id]).catch(() => {});
    await db.query('DELETE FROM tbl_registration WHERE id = ?', [id]);
  }
  await new Promise((resolve) => server.close(resolve));
  await db.end();
});

test('an admin setting a user\'s password writes one log row: who, from where, when, and no email, no password', async () => {
  const userId = await makeUser();
  const res = await adminChange({ userId, newPassword: 'Temp@5555' }, { 'X-Forwarded-For': '203.0.113.7' });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);

  const rows = await logRows(userId);
  assert.equal(rows.length, 1);
  const row = rows[0];
  assert.equal(row.change_type, 'password');
  assert.equal(row.changed_by, 'admin');
  assert.equal(row.admin_id, admin.id);
  assert.equal(row.admin_name, String(admin.name || admin.user_name || '').slice(0, 100) || null);
  assert.equal(row.ip_address, '203.0.113.7');
  assert.equal(row.old_email, null);
  assert.equal(row.new_email, null);
  assert.ok(row.created_at, 'a time is recorded');

  // the change itself still happens as before
  const user = await userRow(userId);
  assert.ok(await bcrypt.compare('Temp@5555', user.password.replace('$2y$', '$2b$')));
  assert.equal(user.session_token, null);
  assert.equal(user.refresh_token, null);
  if ('must_change_password' in user) assert.equal(user.must_change_password, 1);

  // the password is nowhere in the log
  assert.ok(!JSON.stringify(row).includes('Temp@5555'));
  assert.ok(!JSON.stringify(row).includes(user.password));
});

test('the IP is the first address of X-Forwarded-For, or the connection\'s own when there is none', async () => {
  const a = await makeUser();
  await adminChange({ userId: a, newPassword: 'Temp@5555' }, { 'X-Forwarded-For': '198.51.100.1, 10.0.0.9' });
  assert.equal((await logRows(a))[0].ip_address, '198.51.100.1');

  const b = await makeUser();
  await adminChange({ userId: b, newPassword: 'Temp@5555' });
  assert.ok((await logRows(b))[0].ip_address, 'falls back to the address the request came from');
});

test('each change is its own row, so the history is kept', async () => {
  const userId = await makeUser();
  await adminChange({ userId, newPassword: 'Temp@1111' });
  await adminChange({ userId, newPassword: 'Temp@2222' });
  await adminChange({ userId, newPassword: 'Temp@3333' });
  const rows = await logRows(userId);
  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => r.change_type === 'password' && r.changed_by === 'admin'));
});

test('nothing is logged when nothing changed: unknown user, missing fields, mismatched confirmation', async () => {
  const unknown = await adminChange({ userId: 987654321, newPassword: 'Temp@5555' });
  assert.equal(unknown.body.success, false);
  assert.equal((await logRows(987654321)).length, 0);

  const userId = await makeUser();
  assert.equal((await adminChange({ userId })).status, 400);
  assert.equal((await adminChange({ newPassword: 'Temp@5555' })).status, 400);
  assert.equal((await adminChange({ userId, newPassword: 'Temp@5555', confirmPassword: 'Other@5555' })).status, 400);
  assert.equal((await logRows(userId)).length, 0);
  assert.ok(await bcrypt.compare('Old@12345', (await userRow(userId)).password.replace('$2y$', '$2b$')), 'password untouched');
});

test('without a token nothing happens and nothing is logged', async () => {
  const userId = await makeUser();
  const res = await fetch(`${base}/api/register-user/change-password`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, newPassword: 'Temp@5555' }),
  });
  assert.ok(res.status === 401 || res.status === 403);
  assert.equal((await logRows(userId)).length, 0);
});

test('a problem with the log never undoes the password change', async () => {
  const userId = await makeUser();
  await db.query('RENAME TABLE tbl_user_email_pwd_log TO tbl_user_email_pwd_log_bak');
  try {
    const res = await adminChange({ userId, newPassword: 'Temp@5555' });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(await bcrypt.compare('Temp@5555', (await userRow(userId)).password.replace('$2y$', '$2b$')));
  } finally {
    await db.query('RENAME TABLE tbl_user_email_pwd_log_bak TO tbl_user_email_pwd_log');
  }
});

test('an admin changing a user\'s email still logs, now as an email row with both addresses', async () => {
  const userId = await makeUser();
  const before = (await userRow(userId)).email;
  const newEmail = `changed-${stamp}@invalid.local`;
  await registerUserModel.changeUserEmail({ userId, email: newEmail, adminId: admin.id, ip: '192.0.2.44' });

  const rows = await logRows(userId);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].change_type, 'email');
  assert.equal(rows[0].old_email, before);
  assert.equal(rows[0].new_email, newEmail);
  assert.equal(rows[0].changed_by, 'admin');
  assert.equal(rows[0].admin_id, admin.id);
  assert.equal(rows[0].ip_address, '192.0.2.44');
});

test('email and password rows live together and can be told apart', async () => {
  const userId = await makeUser();
  await registerUserModel.changeUserEmail({ userId, email: `both-${stamp}@invalid.local`, adminId: admin.id, ip: null });
  await adminChange({ userId, newPassword: 'Temp@5555' });
  const rows = await logRows(userId);
  assert.deepEqual(rows.map((r) => r.change_type), ['email', 'password']);
  const [passwordsOnly] = await db.query("SELECT id FROM tbl_user_email_pwd_log WHERE user_id = ? AND change_type = 'password'", [userId]);
  assert.equal(passwordsOnly.length, 1);
});

test('code still using the old table name keeps working through the view, and its row is an email row', async () => {
  const userId = await makeUser();
  const [ins] = await db.query(
    "INSERT INTO tbl_user_email_log (user_id, old_email, new_email, changed_by, ip_address) VALUES (?, NULL, ?, 'user', '192.0.2.50')",
    [userId, `old-name-${stamp}@invalid.local`]
  );
  const [[row]] = await db.query('SELECT change_type, changed_by FROM tbl_user_email_pwd_log WHERE id = ?', [ins.insertId]);
  assert.deepEqual({ ...row }, { change_type: 'email', changed_by: 'user' });
  // the old name shows email rows only, so old code never sees a password row
  await adminChange({ userId, newPassword: 'Temp@5555' });
  const [viaOldName] = await db.query('SELECT * FROM tbl_user_email_log WHERE user_id = ?', [userId]);
  assert.equal(viaOldName.length, 1);
});
