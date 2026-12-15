// Integration test (real database, real depositService + depositModel) for the
// Deposit List rule: an admin who approved as a normal admin and is promoted
// later cannot re-approve the same record with Super rights.
//
// Needs migrations 20261030-deposit-list-super-approval.sql and
// 20261030-deposit-approval-role-unique.sql. Uses synthetic deposit/admin ids
// and removes every row it creates. Run: node -r dotenv/config <this file>
const assert = require('node:assert/strict');

const db = require('../config/database');
const depositService = require('../services/depositService');
const depositModel = require('../models/depositModel');
const permissionModel = require('../models/permissionModel');

const BASE = 970000000;
const DEPOSITS = [1, 2, 3, 4].map((n) => BASE + n);
const PROMOTED = BASE + 11;
const OTHER_ADMIN = BASE + 12;
const OTHER_SUPER = BASE + 13;

async function schemaReady() {
  const [cols] = await db.query("SHOW COLUMNS FROM tbl_deposit_approval LIKE 'authority_source'");
  const [idx] = await db.query("SHOW INDEX FROM tbl_deposit_approval WHERE Key_name = 'uq_deposit_admin_role'");
  return cols.length > 0 && idx.length > 0;
}

async function cleanup() {
  await db.query('DELETE FROM tbl_deposit_approval WHERE deposit_id IN (?)', [DEPOSITS]);
}

async function rowsFor(depositId, adminId) {
  const [rows] = await db.query(
    'SELECT role, status FROM tbl_deposit_approval WHERE deposit_id = ? AND admin_id = ? ORDER BY id',
    [depositId, adminId]
  );
  return rows;
}

async function run() {
  if (!(await schemaReady())) {
    console.log('SKIPPED: apply migrations 20261030-deposit-list-super-approval.sql and 20261030-deposit-approval-role-unique.sql first');
    return;
  }

  const originalGrant = depositModel.getActiveDelegatedApprovalGrant;
  const originalPermission = permissionModel.getPermissionByName;
  let promoted = false;
  // Only the promotion switch is simulated; the approval ledger is the real table.
  permissionModel.getPermissionByName = async () => ({ id: 1 });
  depositModel.getActiveDelegatedApprovalGrant = async (adminId) =>
    promoted && Number(adminId) === PROMOTED ? { id: 1 } : null;

  await cleanup();
  try {
    const [d1, d2, d3, d4] = DEPOSITS;

    // Approved as admin (1/2), then promoted: blocked, ledger unchanged.
    await depositService.verify(d1, PROMOTED);
    promoted = true;
    await assert.rejects(
      depositService.verify(d1, PROMOTED),
      (e) => e.statusCode === 403 && e.errorCode === 'APPROVAL_HISTORY_LOCKED'
    );
    assert.deepEqual(await rowsFor(d1, PROMOTED), [{ role: 'admin', status: 'approved' }]);
    assert.equal((await depositModel.getDepositApprovalState(d1)).admin_count, 1);

    // Another Super Admin can still approve that record.
    const other = await depositService.verify(d1, OTHER_SUPER);
    assert.equal(other.error, undefined);

    // Approved then revoked before promotion: allowed to approve as Super.
    promoted = false;
    await depositService.verify(d2, PROMOTED);
    await depositService.verify(d2, PROMOTED);
    promoted = true;
    const res = await depositService.verify(d2, PROMOTED);
    assert.equal(res.new_status, 1);
    assert.equal(res.self_action, 1);
    assert.deepEqual(await rowsFor(d2, PROMOTED), [
      { role: 'admin', status: 'revoked' },
      { role: 'super_admin', status: 'approved' },
    ]);

    // Never approved: promoted admin approves normally as Super.
    const fresh = await depositService.verify(d3, PROMOTED);
    assert.equal(fresh.new_status, 1);

    // Promoted admin who approved earlier can still reverse another Super's approval.
    promoted = false;
    await depositService.verify(d4, PROMOTED);
    promoted = true;
    await depositService.verify(d4, OTHER_ADMIN); // normal admin: 2/2 already => no super row yet
    await depositModel.recordDepositApproval(d4, OTHER_SUPER, { role: 'super_admin', source: 'real_super_admin', delegatedGrantId: null });
    const revoked = await depositService.verify(d4, PROMOTED);
    assert.equal(revoked.self_action, 0);
    assert.deepEqual(await rowsFor(d4, PROMOTED), [{ role: 'admin', status: 'approved' }]);

    console.log('PASS: approval history lock integration scenarios');
  } finally {
    depositModel.getActiveDelegatedApprovalGrant = originalGrant;
    permissionModel.getPermissionByName = originalPermission;
    await cleanup();
  }
}

run()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => db.end().catch(() => {}));
