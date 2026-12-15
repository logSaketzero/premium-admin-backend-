const assert = require('node:assert/strict');

const depositService = require('../services/depositService');
const depositModel = require('../models/depositModel');
const permissionModel = require('../models/permissionModel');
const permissionService = require('../services/permissionService');
const { SUPER_ADMINS } = require('../config/superAdmins');
const {
  DEPOSIT_APPROVAL_AUTHORITY,
  DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION,
} = require('../config/depositApproval');

const originalDepositModel = {};
const originalPermissionModel = {};

for (const name of [
  'withApprovalLock', 'getDepositApprovalState', 'getActiveSuperApproval',
  'getAdminApprovalRow', 'recordDepositApproval', 'revokeDepositApproval', 'revokeDepositApprovalById',
  'canRevokeDepositApproval', 'updateDepositVerified', 'getAdminName',
  'getDepositApprovers', 'getDepositApproversLabel', 'getActiveDelegatedApprovalGrant',
]) originalDepositModel[name] = depositModel[name];

for (const name of [
  'getPermissionByName', 'getPermissionsByAdminId', 'setDepositListSuperApprovalPermission',
  'assignPermission', 'revokePermission', 'getPermissionsByNames', 'updateAdminPermissions',
]) originalPermissionModel[name] = permissionModel[name];

function installApprovalHarness() {
  const rows = new Map();
  const recorded = [];
  let delegatedGrant = null;
  let nextRowId = 1;

  depositModel.withApprovalLock = async (_id, work) => work();
  depositModel.getAdminApprovalRow = async (depositId, adminId, role = null) => [...rows.values()]
    .find((row) => row.deposit_id === Number(depositId) && row.admin_id === Number(adminId) && (!role || row.role === role)) || null;
  depositModel.getActiveSuperApproval = async (depositId) => [...rows.values()]
    .find((row) => row.deposit_id === Number(depositId) && row.status === 'approved' && row.role === 'super_admin') || null;
  depositModel.recordDepositApproval = async (depositId, adminId, authority) => {
    const row = {
      id: nextRowId++, deposit_id: Number(depositId), admin_id: Number(adminId), role: authority.role, authority_source: authority.source,
      delegated_grant_id: authority.delegatedGrantId, status: 'approved',
    };
    rows.set(String(row.id), row);
    recorded.push({ depositId: Number(depositId), adminId: Number(adminId), authority });
    return true;
  };
  depositModel.revokeDepositApproval = async (depositId, adminId) => {
    const row = [...rows.values()].find((entry) => entry.deposit_id === Number(depositId) && entry.admin_id === Number(adminId) && entry.role === 'admin');
    if (row) row.status = 'revoked';
    return true;
  };
  depositModel.revokeDepositApprovalById = async (approvalId) => {
    const row = rows.get(String(approvalId));
    if (row) row.status = 'revoked';
    return true;
  };
  depositModel.canRevokeDepositApproval = async (depositId, adminId) => {
    const activeSuper = await depositModel.getActiveSuperApproval(depositId);
    if (activeSuper) return [false, 'Super Admin has approved this deposit — revoke not allowed.', null];
    return [true, null, Number(adminId)];
  };
  depositModel.getDepositApprovalState = async (depositId) => {
    const active = [...rows.values()]
      .filter((row) => row.deposit_id === Number(depositId) && row.status === 'approved');
    const has_super = active.some((row) => row.role === 'super_admin');
    const admin_count = active.filter((row) => row.role === 'admin').length;
    return { has_super, admin_count, aggregated: has_super || admin_count >= 2, color: has_super || admin_count >= 2 ? 'green' : admin_count ? 'yellow' : 'default' };
  };
  depositModel.updateDepositVerified = async () => true;
  depositModel.getAdminName = async () => 'Test Admin';
  depositModel.getDepositApprovers = async () => [];
  depositModel.getDepositApproversLabel = async () => '';
  depositModel.getActiveDelegatedApprovalGrant = async () => delegatedGrant;
  permissionModel.getPermissionByName = async (name) => name === DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION ? { id: 9001 } : null;

  return {
    rows, recorded,
    enableDelegated: () => { delegatedGrant = { id: 701 }; },
    disableDelegated: () => { delegatedGrant = null; },
  };
}

async function run() {
  const harness = installApprovalHarness();
  const normalAdmin = 88001;
  const delegatedAdmin = 88002;
  const realSuper = SUPER_ADMINS[0];

  // Ordinary approvals retain the existing two-admin rule.
  let result = await depositService.verify(100, normalAdmin);
  assert.equal(result.new_status, 0);
  assert.equal(harness.recorded.at(-1).authority.source, DEPOSIT_APPROVAL_AUTHORITY.NORMAL_ADMIN);
  result = await depositService.verify(100, normalAdmin + 1);
  assert.equal(result.new_status, 1);

  // A live delegated grant provides the single Super Admin approval rule.
  harness.enableDelegated();
  result = await depositService.verify(101, delegatedAdmin);
  assert.equal(result.new_status, 1);
  assert.deepEqual(harness.recorded.at(-1).authority, {
    role: 'super_admin', source: DEPOSIT_APPROVAL_AUTHORITY.DELEGATED_SUPER_ADMIN, delegatedGrantId: 701,
  });

  // Removing the grant changes future approvals only; the old approval remains saved as super.
  harness.disableDelegated();
  const savedOldRow = [...harness.rows.values()].find((row) => row.deposit_id === 101 && row.admin_id === delegatedAdmin);
  assert.equal(savedOldRow.role, 'super_admin');
  assert.equal(savedOldRow.authority_source, DEPOSIT_APPROVAL_AUTHORITY.DELEGATED_SUPER_ADMIN);
  result = await depositService.verify(102, delegatedAdmin);
  assert.equal(result.new_status, 0);
  assert.equal(harness.recorded.at(-1).authority.source, DEPOSIT_APPROVAL_AUTHORITY.NORMAL_ADMIN);

  // Point 2: an admin who approved as a normal admin (1/2) and is promoted later
  // must not re-approve the same record with Super rights (that would rewrite
  // history). The attempt is refused with a 403 and the record is unchanged.
  await depositService.verify(103, delegatedAdmin);
  harness.enableDelegated();
  await assert.rejects(
    depositService.verify(103, delegatedAdmin),
    (error) => error.statusCode === 403 && error.errorCode === 'APPROVAL_HISTORY_LOCKED'
  );
  let promotedRows = [...harness.rows.values()]
    .filter((row) => row.deposit_id === 103 && row.admin_id === delegatedAdmin);
  assert.equal(promotedRows.length, 1);
  assert.equal(promotedRows[0].role, 'admin');
  assert.equal(promotedRows[0].status, 'approved');
  assert.equal((await depositModel.getDepositApprovalState(103)).admin_count, 1);
  assert.equal((await depositModel.getDepositApprovalState(103)).has_super, false);

  // The same rule holds for a real Super Admin who earlier approved as an admin.
  harness.rows.set('1030', {
    id: 1030, deposit_id: 1031, admin_id: realSuper, role: 'admin',
    authority_source: DEPOSIT_APPROVAL_AUTHORITY.NORMAL_ADMIN, delegated_grant_id: null, status: 'approved',
  });
  await assert.rejects(
    depositService.verify(1031, realSuper),
    (error) => error.errorCode === 'APPROVAL_HISTORY_LOCKED'
  );
  harness.rows.delete('1030');

  // A normal approval that was revoked before the promotion leaves nothing to
  // rewrite, so the promoted admin may approve with Super rights.
  harness.disableDelegated();
  await depositService.verify(106, delegatedAdmin);
  await depositService.verify(106, delegatedAdmin);
  assert.equal([...harness.rows.values()].find((row) => row.deposit_id === 106 && row.admin_id === delegatedAdmin).status, 'revoked');
  harness.enableDelegated();
  result = await depositService.verify(106, delegatedAdmin);
  assert.equal(result.new_status, 1);
  assert.equal(result.self_action, 1);
  assert.equal(harness.recorded.at(-1).authority.source, DEPOSIT_APPROVAL_AUTHORITY.DELEGATED_SUPER_ADMIN);

  // The lock only blocks adding an approval: the promoted admin can still
  // reverse another Super's active approval on a record they approved earlier.
  harness.disableDelegated();
  await depositService.verify(107, delegatedAdmin + 5);
  await depositService.verify(107, delegatedAdmin);
  harness.enableDelegated();
  harness.rows.set('1070', {
    id: 1070, deposit_id: 107, admin_id: realSuper, role: 'super_admin',
    authority_source: DEPOSIT_APPROVAL_AUTHORITY.REAL_SUPER_ADMIN, delegated_grant_id: null, status: 'approved',
  });
  result = await depositService.verify(107, delegatedAdmin);
  assert.equal(result.self_action, 0);
  assert.equal(harness.rows.get('1070').status, 'revoked');
  assert.equal([...harness.rows.values()].find((row) => row.deposit_id === 107 && row.admin_id === delegatedAdmin && row.role === 'admin').status, 'approved');

  // Bulk approve skips a locked record and continues with the others.
  harness.disableDelegated();
  await depositService.verify(108, delegatedAdmin + 6);
  await depositService.verify(108, delegatedAdmin);
  harness.enableDelegated();
  const bulkLocked = await depositService.verifyAll([108, 109], delegatedAdmin);
  assert.deepEqual(bulkLocked.skipped, [108]);
  assert.ok([...harness.rows.values()].some((row) => row.deposit_id === 109 && row.admin_id === delegatedAdmin && row.role === 'super_admin'));

  // Delegated admins can reverse only their own delegated approval.
  result = await depositService.verify(101, delegatedAdmin);
  assert.equal(result.self_action, 0);
  assert.equal(savedOldRow.status, 'revoked');

  // Delegated Super Approval has the same reversal rule as a real Super
  // Admin and may reverse another account's active Super-level approval.
  await depositService.verify(104, realSuper);
  result = await depositService.verify(104, delegatedAdmin);
  assert.equal(result.self_action, 0);
  assert.equal([...harness.rows.values()].find((row) => row.deposit_id === 104 && row.admin_id === realSuper).status, 'revoked');

  harness.rows.set('999', {
    id: 999, deposit_id: 105,
    admin_id: delegatedAdmin + 1,
    role: 'super_admin',
    authority_source: DEPOSIT_APPROVAL_AUTHORITY.DELEGATED_SUPER_ADMIN,
    delegated_grant_id: 702,
    status: 'approved',
  });
  result = await depositService.verify(105, delegatedAdmin);
  assert.equal(result.self_action, 0);
  assert.equal([...harness.rows.values()].find((row) => row.deposit_id === 105 && row.admin_id === delegatedAdmin + 1).status, 'revoked');

  // Integration-style: bulk uses the same per-row verification route and skips only unsafe rows.
  const originalVerify = depositService.verify;
  const bulkCalls = [];
  depositService.verify = async (depositId) => {
    bulkCalls.push(depositId);
    return Number(depositId) === 202 ? { error: 'unsafe' } : { new_status: 1 };
  };
  const bulk = await depositService.verifyAll([201, 202, 203], delegatedAdmin);
  assert.deepEqual(bulkCalls, [201, 202, 203]);
  assert.deepEqual(bulk.skipped, [202]);
  depositService.verify = originalVerify;

  // Permission guard: ordinary admins cannot grant themselves the right.
  permissionModel.getPermissionsByAdminId = async () => [];
  await assert.rejects(
    permissionService.updateAdminPermissions(
      { admin_id: normalAdmin, permission_name: DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION, status: 1 }, normalAdmin
    ),
    (error) => error.statusCode === 403
  );
  let assignment = null;
  permissionModel.setDepositListSuperApprovalPermission = async (payload) => { assignment = payload; return true; };
  const permissionResult = await permissionService.updateAdminPermissions(
    { admin_id: normalAdmin, permission_name: DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION, status: 1 }, realSuper
  );
  assert.equal(permissionResult.success, true);
  assert.deepEqual(assignment, { adminId: normalAdmin, permissionId: 9001, enabled: true, changedBy: realSuper });

  console.log('PASS: Deposit List delegated-super approval unit/integration scenarios');
}

run()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => {
    for (const [name, value] of Object.entries(originalDepositModel)) depositModel[name] = value;
    for (const [name, value] of Object.entries(originalPermissionModel)) permissionModel[name] = value;
  });
