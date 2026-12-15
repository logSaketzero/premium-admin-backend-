// An admin cancelling a withdrawal request can attach an optional screenshot. It is saved in
// assets/uploads/withdrawal (the folder the transfer screenshots use) and its name goes into
// tbl_withdrawal.screen_short, the column the user's Withdrawal Status page shows in its Screenshort column.
//
// Run with:  node --test tests/withdrawalCancelImage.test.js      (from the project folder)
//
// Needs the LOCAL gaming_rewamp database. It drives the real route over HTTP with a real signed token,
// writes throwaway withdrawal rows, and deletes its rows and uploaded files afterwards.
// Never point it at a live database.

require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const express = require('express');
const jwt = require('jsonwebtoken');

// Cancelling also queues a toast for the user and pings the user API: not needed here.
const notifyPath = require.resolve('../helpers/notifyUser');
require.cache[notifyPath] = { id: notifyPath, filename: notifyPath, loaded: true, exports: { notifyUser: () => {} } };

const db = require('../config/database');
const errorHandler = require('../errors/errorHandler');

const UPLOAD_DIR = path.resolve('./assets/uploads/withdrawal');
const TEST_USER = 987654321; // not a real user: only used to tag the throwaway rows
const created = [];
let filesBefore = new Set();
let server;
let base;

// A tiny valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64'
);
const token = () => jwt.sign({ id: 1, type: 'access' }, process.env.JWT_SECRET, { expiresIn: '5m' });
const filesNow = () => new Set(fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : []);
const newFiles = () => [...filesNow()].filter((name) => !filesBefore.has(name));

async function makeWithdrawal({ status = '0', screenShort = null } = {}) {
  const [r] = await db.query(
    `INSERT INTO tbl_withdrawal (user_id, withdrawal_amount, status, screen_short, modified) VALUES (?, 100, ?, ?, NOW())`,
    [TEST_USER, status, screenShort]
  );
  created.push(r.insertId);
  return r.insertId;
}
const rowOf = async (id) => (await db.query('SELECT * FROM tbl_withdrawal WHERE id = ?', [id]))[0][0];

// Cancels as an admin. `file` = { bytes, name, type } adds the screenshot; `json` sends the old JSON call.
async function cancel(id, { reason = 'LOW BALANCE', file = null, json = false, auth = true } = {}) {
  const headers = auth ? { Authorization: `Bearer ${token()}` } : {};
  let body;
  if (json) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify({ reason });
  } else {
    body = new FormData();
    if (reason !== null) body.append('reason', reason);
    if (file) body.append('screen_short', new Blob([file.bytes], { type: file.type }), file.name);
  }
  const res = await fetch(`${base}/api/withdrawal-request/cancel/${id}`, { method: 'PATCH', headers, body });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
const png = { bytes: PNG, name: 'proof.png', type: 'image/png' };

test.before(async () => {
  filesBefore = filesNow();
  const app = express();
  app.use(express.json());
  app.use('/uploads', express.static(path.resolve('./assets/uploads')));
  app.use('/api/withdrawal-request', require('../routes/withdrawalReqRouter'));
  app.use(errorHandler);
  server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  for (const id of created) await db.query('DELETE FROM tbl_withdrawal WHERE id = ?', [id]);
  for (const name of newFiles()) fs.unlinkSync(path.join(UPLOAD_DIR, name));
  await db.end();
});

test('cancel with a screenshot: cancelled, name saved in screen_short, file on disk and served', async () => {
  const id = await makeWithdrawal();
  const res = await cancel(id, { file: png });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);

  const row = await rowOf(id);
  assert.equal(row.status, '2');
  assert.equal(row.cancelBy, 'By Admin');
  assert.equal(row.cancel_reason, 'LOW BALANCE');
  assert.match(row.screen_short, /^gh-\d+-[a-f0-9]{6}\.png$/);
  assert.ok(newFiles().includes(row.screen_short), 'the file is in assets/uploads/withdrawal');

  // The user's Withdrawal Status page reads it from <admin base>/withdrawal/<screen_short>.
  const served = await fetch(`${base}/uploads/withdrawal/${row.screen_short}`);
  assert.equal(served.status, 200);
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), PNG);

  // And the user API's history query returns it (it selects screen_short for the user's rows).
  const [[history]] = await db.query('SELECT screen_short, status, cancel_reason FROM tbl_withdrawal WHERE user_id = ? AND id = ?', [TEST_USER, id]);
  assert.equal(history.screen_short, row.screen_short);
});

test('cancel without a screenshot (the old JSON call) still works and leaves screen_short empty', async () => {
  const id = await makeWithdrawal();
  const before = newFiles().length;
  const res = await cancel(id, { json: true });
  assert.equal(res.status, 200);
  const row = await rowOf(id);
  assert.equal(row.status, '2');
  assert.ok(!row.screen_short, 'no screenshot saved');
  assert.equal(newFiles().length, before, 'no file written');
});

test('cancel as form data with only a reason works too', async () => {
  const id = await makeWithdrawal();
  const res = await cancel(id);
  assert.equal(res.status, 200);
  assert.ok(!(await rowOf(id)).screen_short);
});

test('JPG and WEBP are accepted', async () => {
  for (const [name, type, ext] of [['p.jpg', 'image/jpeg', 'jpg'], ['p.jpeg', 'image/jpeg', 'jpeg'], ['p.webp', 'image/webp', 'webp']]) {
    const id = await makeWithdrawal();
    const res = await cancel(id, { file: { bytes: PNG, name, type } });
    assert.equal(res.status, 200, name);
    assert.match((await rowOf(id)).screen_short, new RegExp(`\\.${ext}$`));
  }
});

test('a file that is not an image is refused with a clear message, nothing is cancelled or saved', async () => {
  const id = await makeWithdrawal();
  const before = newFiles().length;
  for (const bad of [
    { bytes: Buffer.from('hello'), name: 'notes.txt', type: 'text/plain' },
    { bytes: Buffer.from('%PDF-1.4'), name: 'proof.pdf', type: 'application/pdf' },
    { bytes: Buffer.from('<svg/>'), name: 'x.svg', type: 'image/svg+xml' },
    { bytes: PNG, name: 'script.php', type: 'image/png' },
    { bytes: PNG, name: 'proof.png', type: 'text/html' },
  ]) {
    const res = await cancel(id, { file: bad });
    assert.equal(res.status, 400, bad.name);
    assert.match(res.body.message, /JPG, JPEG, PNG, WEBP/);
  }
  assert.equal((await rowOf(id)).status, '0', 'still pending');
  assert.equal(newFiles().length, before, 'no file left behind');
});

test('a file of 2 MB or more is refused with a clear message, nothing is cancelled or saved', async () => {
  const id = await makeWithdrawal();
  const before = newFiles().length;
  const big = { bytes: Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 + 10)]), name: 'big.png', type: 'image/png' };
  const res = await cancel(id, { file: big });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /smaller than 2 MB/);
  assert.equal((await rowOf(id)).status, '0');
  assert.equal(newFiles().length, before);
});

test('just under 2 MB is accepted, exactly 2 MB is not (the uploader treats 2 MB as the limit)', async () => {
  const under = { bytes: Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 - PNG.length - 1)]), name: 'under.png', type: 'image/png' };
  assert.equal((await cancel(await makeWithdrawal(), { file: under })).status, 200);
  const exact = { bytes: Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024 - PNG.length)]), name: 'exact.png', type: 'image/png' };
  assert.equal((await cancel(await makeWithdrawal(), { file: exact })).status, 400);
});

test('no reason: refused, the file is deleted again, nothing changes', async () => {
  const id = await makeWithdrawal();
  const before = newFiles().length;
  for (const reason of [null, '', '   ']) {
    const res = await cancel(id, { reason, file: png });
    assert.ok(res.status >= 400, `status ${res.status}`);
    assert.match(res.body.message, /reason is required/i);
  }
  const row = await rowOf(id);
  assert.equal(row.status, '0');
  assert.ok(!row.screen_short);
  assert.equal(newFiles().length, before, 'the uploaded file was deleted');
});

test('already cancelled: refused, the earlier screenshot stays, the new file is deleted', async () => {
  const id = await makeWithdrawal();
  assert.equal((await cancel(id, { file: png })).status, 200);
  const first = (await rowOf(id)).screen_short;
  const before = newFiles().length;

  const again = await cancel(id, { reason: 'DOUBLE REQUEST', file: png });
  assert.ok(again.status >= 400);
  assert.match(again.body.message, /already cancelled/i);
  const row = await rowOf(id);
  assert.equal(row.screen_short, first);
  assert.equal(row.cancel_reason, 'LOW BALANCE');
  assert.equal(newFiles().length, before);
});

test('completed withdrawal: refused, the transfer screenshot is not replaced, the new file is deleted', async () => {
  const id = await makeWithdrawal({ status: '1', screenShort: 'gh-transfer-proof.png' });
  const before = newFiles().length;
  const res = await cancel(id, { file: png });
  assert.ok(res.status >= 400);
  assert.match(res.body.message, /cannot be cancelled/i);
  const row = await rowOf(id);
  assert.equal(row.status, '1');
  assert.equal(row.screen_short, 'gh-transfer-proof.png');
  assert.equal(newFiles().length, before);
});

test('unknown withdrawal: refused and the file is deleted', async () => {
  const before = newFiles().length;
  const res = await cancel(999999999, { file: png });
  assert.ok(res.status >= 400);
  assert.match(res.body.message, /not found/i);
  assert.equal(newFiles().length, before);
});

test('no token: 401 and nothing is saved', async () => {
  const id = await makeWithdrawal();
  const before = newFiles().length;
  const res = await cancel(id, { file: png, auth: false });
  assert.equal(res.status, 401);
  assert.equal((await rowOf(id)).status, '0');
  assert.equal(newFiles().length, before, 'an unauthenticated upload is never written to disk');
});

test('the file name comes from the server, never from the client', async () => {
  const id = await makeWithdrawal();
  const res = await cancel(id, { file: { bytes: PNG, name: '../../evil name.png', type: 'image/png' } });
  assert.equal(res.status, 200);
  const name = (await rowOf(id)).screen_short;
  assert.match(name, /^gh-\d+-[a-f0-9]{6}\.png$/);
  assert.ok(!name.includes('/') && !name.includes('..'));
});
