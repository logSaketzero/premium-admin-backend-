// Login blocks in the admin panel: list them, and unblock an IP and its phones before the hour is up.
//
// Run with:  node --test tests/loginBlock.test.js
//
// Needs the LOCAL gaming_rewamp database with the user API's sql/20261128-login-block.sql applied. It writes
// throwaway rows into tbl_login_block (as the user API would), drives the real routes over HTTP with real
// signed tokens, and deletes its rows afterwards. Never point it at a live database.

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const moment = require('moment-timezone');

const db = require('../config/database');
const loginBlockModel = require('../models/loginBlockModel');
const loginBlockService = require('../services/loginBlockService');
const errorHandler = require('../errors/errorHandler');
const { SUPER_ADMINS } = require('../config/superAdmins');

const fmt = 'YYYY-MM-DD HH:mm:ss';
const ist = (minutes = 0) => moment().tz('Asia/Kolkata').add(minutes, 'minutes').format(fmt);
const events = [];
let counter = 0;
let server;
let base;

// One block event as the user API makes it: an IP row and a phone row sharing an event key.
async function makeEvent({ minutesLeft = 60, phone = null } = {}) {
  counter += 1;
  const eventKey = crypto.randomUUID();
  const ip = `198.51.100.${200 + counter}`;
  const phoneValue = phone || `50999${String(Date.now()).slice(-4)}${counter}`.slice(0, 10);
  for (const [type, value] of [['ip', ip], ['phone', phoneValue]]) {
    await db.query(
      `INSERT INTO tbl_login_block (event_key, block_type, block_value, failed_count, blocked_at, blocked_until)
       VALUES (?, ?, ?, 3, ?, ?)`,
      [eventKey, type, value, ist(-5), ist(minutesLeft)]
    );
  }
  events.push(eventKey);
  return { eventKey, ip, phone: phoneValue };
}

const rowsOf = async (eventKey) => (await db.query('SELECT * FROM tbl_login_block WHERE event_key = ? ORDER BY block_type', [eventKey]))[0];
const token = (id) => jwt.sign({ id, type: 'access' }, process.env.JWT_SECRET, { expiresIn: '5m' });
const call = async (method, path, who, body) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(who ? { Authorization: `Bearer ${token(who)}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

test.before(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/login-blocks', require('../routes/loginBlockRouter'));
  app.use(errorHandler);
  server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}/api/login-blocks`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  for (const key of events) await db.query('DELETE FROM tbl_login_block WHERE event_key = ?', [key]);
  await db.end();
});

const SUPER = SUPER_ADMINS[0];

test('list shows live events with their IP and phone, newest first, and finds one by IP or phone', async () => {
  const older = await makeEvent();
  const newer = await makeEvent();

  const listed = await loginBlockModel.list({ status: 'active', limit: 100 });
  const keys = [...new Set(listed.rows.map((row) => row.event_key))];
  assert.ok(keys.indexOf(newer.eventKey) !== -1 && keys.indexOf(older.eventKey) !== -1);

  const mine = listed.rows.filter((row) => row.event_key === newer.eventKey);
  assert.deepEqual(mine.map((row) => row.block_type).sort(), ['ip', 'phone']);
  assert.ok(mine.every((row) => row.status === 'active' && row.failed_count === 3));

  const byIp = await loginBlockModel.list({ status: 'active', search: newer.ip });
  assert.deepEqual([...new Set(byIp.rows.map((row) => row.event_key))], [newer.eventKey]);
  const byPhone = await loginBlockModel.list({ status: 'active', search: older.phone });
  assert.deepEqual([...new Set(byPhone.rows.map((row) => row.event_key))], [older.eventKey]);
  assert.equal(byPhone.pagination.total, 1);
});

test('times come back as plain India-time text, not shifted', async () => {
  const made = await makeEvent({ minutesLeft: 60 });
  const row = (await loginBlockModel.list({ status: 'active', search: made.ip })).rows[0];
  assert.match(row.blocked_until, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  const secondsLeft = (moment.tz(row.blocked_until, fmt, 'Asia/Kolkata').valueOf() - Date.now()) / 1000;
  assert.ok(secondsLeft > 3500 && secondsLeft <= 3600, `about an hour left, got ${Math.round(secondsLeft)}s`);
});

test('unblocking both releases the IP and the phone and records who did it', async () => {
  const made = await makeEvent();
  const result = await loginBlockService.unblock({ eventKey: made.eventKey, scope: 'both', adminId: SUPER });
  assert.equal(result.released, 2);

  for (const row of await rowsOf(made.eventKey)) {
    assert.ok(row.released_at, 'released');
    assert.equal(row.released_by_admin_id, SUPER);
    assert.ok(row.released_by_name);
  }
  const active = await loginBlockModel.list({ status: 'active', search: made.ip });
  assert.equal(active.rows.length, 0, 'no longer listed as active');
  const all = await loginBlockModel.list({ status: 'all', search: made.ip });
  assert.ok(all.rows.every((row) => row.status === 'released'));
});

test('unblocking only the phone leaves the IP blocked, and the other way round', async () => {
  const a = await makeEvent();
  await loginBlockService.unblock({ eventKey: a.eventKey, scope: 'phone', adminId: SUPER });
  const afterA = await rowsOf(a.eventKey);
  assert.ok(afterA.find((row) => row.block_type === 'phone').released_at);
  assert.equal(afterA.find((row) => row.block_type === 'ip').released_at, null);

  const b = await makeEvent();
  await loginBlockService.unblock({ eventKey: b.eventKey, scope: 'ip', adminId: SUPER });
  const afterB = await rowsOf(b.eventKey);
  assert.ok(afterB.find((row) => row.block_type === 'ip').released_at);
  assert.equal(afterB.find((row) => row.block_type === 'phone').released_at, null);
});

test('refuses a bad event key, a bad scope, and nothing-to-unblock', async () => {
  await assert.rejects(loginBlockService.unblock({ eventKey: 'nope', scope: 'both', adminId: SUPER }), (e) => e.statusCode === 400);
  await assert.rejects(loginBlockService.unblock({ eventKey: crypto.randomUUID(), scope: 'everything', adminId: SUPER }), (e) => e.statusCode === 400);
  await assert.rejects(loginBlockService.unblock({ eventKey: crypto.randomUUID(), scope: 'both', adminId: SUPER }), (e) => e.statusCode === 404);

  const made = await makeEvent();
  await loginBlockService.unblock({ eventKey: made.eventKey, scope: 'both', adminId: SUPER });
  await assert.rejects(loginBlockService.unblock({ eventKey: made.eventKey, scope: 'both', adminId: SUPER }), (e) => e.statusCode === 404, 'a second unblock has nothing left to do');
});

test('a block that already ended is listed only under "all", as expired, and cannot be unblocked', async () => {
  const made = await makeEvent({ minutesLeft: -10 });
  assert.equal((await loginBlockModel.list({ status: 'active', search: made.ip })).rows.length, 0);
  const all = await loginBlockModel.list({ status: 'all', search: made.ip });
  assert.ok(all.rows.length === 2 && all.rows.every((row) => row.status === 'expired'));
  await assert.rejects(loginBlockService.unblock({ eventKey: made.eventKey, scope: 'both', adminId: SUPER }), (e) => e.statusCode === 404);
});

test('the routes need a token and the Blocked users permission', async () => {
  const made = await makeEvent();

  assert.equal((await call('GET', '/', null)).status, 401, 'no token');
  assert.equal((await call('POST', '/unblock', null, { event_key: made.eventKey })).status, 401);

  assert.equal((await call('GET', '/', 999999)).status, 403, 'an admin without the permission');
  assert.equal((await call('POST', '/unblock', 999999, { event_key: made.eventKey, scope: 'both' })).status, 403);
  assert.ok((await rowsOf(made.eventKey)).every((row) => row.released_at === null), 'nothing was released');

  const listed = await call('GET', `/?search=${made.ip}`, SUPER);
  assert.equal(listed.status, 200);
  assert.equal(listed.body.success, true);
  assert.equal(listed.body.data.length, 2);

  const done = await call('POST', '/unblock', SUPER, { event_key: made.eventKey, scope: 'both' });
  assert.equal(done.status, 200);
  assert.equal(done.body.data.released, 2);
  assert.equal((await call('POST', '/unblock', SUPER, { event_key: made.eventKey, scope: 'both' })).status, 404);
});
