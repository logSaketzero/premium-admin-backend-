const depositModel = require('../models/depositModel');
const { SUPER_ADMINS } = require('../config/superAdmins');
const permissionModel = require('../models/permissionModel');
const {
  DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION,
  DEPOSIT_APPROVAL_AUTHORITY,
} = require('../config/depositApproval');
class DepositService {

  async getDeposits(params) {

    const page = Number(params.page) > 0
      ? Number(params.page)
      : 1;

    const limit = Number(params.limit) > 0
      ? Number(params.limit)
      : 10;

    const offset = (page - 1) * limit;

    // A normal admin sees only their own approval work: no other admin's name, no 1/2 or 2/2 counts, and the Status
    // filter works on their own approvals. Super admins (real or delegated) keep the full picture.
    const viewerAdminId = Number(params.viewerAdminId) || 0;
    const authority = viewerAdminId ? await this.getApprovalAuthority(viewerAdminId) : { role: 'super_admin' };
    const ownView = viewerAdminId > 0 && authority.role !== 'super_admin';

    const queryParams = { ...params, ownView, viewerAdminId };

    const [rawRows, total] = await Promise.all([
      depositModel.fetchDeposits({
        ...queryParams,
        limit,
        offset
      }),

      depositModel.countDeposits(queryParams)
    ]);

    const myName = ownView ? await depositModel.getAdminName(viewerAdminId) : '';

    const data = await Promise.all(
      rawRows.map(async (row) => {
        const state = await depositModel.getDepositApprovalState(row.id);
        if (ownView) {
          const mine = await depositModel.getAdminApprovalRow(row.id, viewerAdminId, 'admin');
          const approvedByMe = Boolean(mine && mine.status === 'approved');
          return {
            ...row,
            admin_id: approvedByMe ? viewerAdminId : null,
            admin_name: approvedByMe ? myName : '-',
            // Real counts are still sent: the approve button sends them back so a stale click is refused. The
            // panel does not show them to a normal admin.
            color: state.color,
            admin_count: state.admin_count,
            has_super: state.has_super ? 1 : 0,
            approvers_label: approvedByMe ? myName : '',
            own_view: 1,
            my_approved: approvedByMe ? 1 : 0,
          };
        }
        const label = await depositModel.getDepositApproversLabel(row.id);
        return {
          ...row,
          color: state.color,
          admin_count: state.admin_count,
          has_super: state.has_super ? 1 : 0,
          approvers_label: label,
        };
      })
    );

    return {
      data,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getDepositUsersDropdown(search) {
    return await depositModel.fetchDepositUsersDropdown(search);
  }

  // --- Deposit Approval (migrated from PHP Wallet::getverifiedStatus) ---

  // `expected` (optional) is the approval state the admin was looking at when
  // they clicked: { admin_count, has_super }. The same button approves or
  // revokes depending on the current state, so if the state has changed since
  // the admin's list was loaded, the click is refused instead of silently doing
  // the opposite of what they meant (e.g. revoking an approval).
  async verify(id, adminId, expected) {
    if (!adminId) {
      return { error: 'Not logged in' };
    }

    return depositModel.withApprovalLock(id, () => this.verifyLocked(id, adminId, expected));
  }

  async verifyLocked(id, adminId, expected) {
    if (expected) {
      const current = await depositModel.getDepositApprovalState(id);
      const sameCount = Number(expected.admin_count) === current.admin_count;
      const sameSuper = Boolean(Number(expected.has_super)) === current.has_super;
      if (!sameCount || !sameSuper) {
        const error = new Error(
          'The approval status of this deposit has already changed. Please refresh the page to get the latest details.'
        );
        error.statusCode = 409;
        error.errorCode = 'APPROVAL_CHANGED';
        throw error;
      }
    }

    const authority = await this.getApprovalAuthority(adminId);
    const isSuper = authority.role === 'super_admin';
    let selfAction;

    if (authority.source === DEPOSIT_APPROVAL_AUTHORITY.REAL_SUPER_ADMIN) {
      // Super-admin toggle:
      //   If any active super-admin approval exists, revoke it.
      //   Otherwise, add this super admin's approval.
      const activeSuper = await depositModel.getActiveSuperApproval(id);
      if (activeSuper) {
        await depositModel.revokeDepositApprovalById(activeSuper.id);
        selfAction = 0;
      } else {
        await this.assertNoEarlierNormalApproval(id, adminId);
        await depositModel.recordDepositApproval(id, adminId, authority);
        selfAction = 1;
      }
    } else if (isSuper) {
      // The delegated right applies only when this record is processed. It
      // must never upgrade an earlier normal-admin approval retroactively.
      // Delegated Super Approval uses the same reversal rule as a real Super
      // Admin: whichever Super-level approval is active may be reversed.
      const activeSuper = await depositModel.getActiveSuperApproval(id);
      if (activeSuper) {
        await depositModel.revokeDepositApprovalById(activeSuper.id);
        selfAction = 0;
      } else {
        // An earlier normal approval remains in the ledger. A second, separate
        // Super-level row is inserted, so reversing it safely returns to 1/2.
        await this.assertNoEarlierNormalApproval(id, adminId);
        await depositModel.recordDepositApproval(id, adminId, authority);
        selfAction = 1;
      }
    } else {
      // Normal admin toggle — approve/revoke own row, gated by canRevoke rules
      const myRow = await depositModel.getAdminApprovalRow(id, adminId, 'admin');
      const iAmActive = (myRow && myRow.status === 'approved');

      if (iAmActive) {
        const [allowed, reason, target] = await depositModel.canRevokeDepositApproval(id, adminId);
        if (!allowed) {
          return { error: reason };
        }
        await depositModel.revokeDepositApproval(id, target, 'admin');
        selfAction = 0;
      } else {
        await depositModel.recordDepositApproval(id, adminId, authority);
        selfAction = 1;
      }
    }

    // Recompute aggregated state from the ledger
    const state = await depositModel.getDepositApprovalState(id);

    await depositModel.updateDepositVerified(
      id,
      state.aggregated ? 1 : 0,
      adminId
    );

    const adminName = await depositModel.getAdminName(adminId);

    if (!isSuper) {
      // A normal admin is told only about their own approval, never about other admins'.
      return {
        new_status: state.aggregated ? 1 : 0,
        self_action: selfAction,
        color: state.color,
        has_super: state.has_super ? 1 : 0,
        admin_count: state.admin_count,
        admin_name: selfAction === 1 ? adminName : '-',
        approvers: [],
        approvers_label: selfAction === 1 ? adminName : '',
        own_view: 1,
        my_approved: selfAction === 1 ? 1 : 0,
      };
    }

    const approvers = await depositModel.getDepositApprovers(id);
    const approversLabel = await depositModel.getDepositApproversLabel(id);

    return {
      new_status: state.aggregated ? 1 : 0,
      self_action: selfAction,
      color: state.color,
      has_super: state.has_super ? 1 : 0,
      admin_count: state.admin_count,
      admin_name: adminName,
      approvers: approvers,
      approvers_label: approversLabel,
    };
  }

  // --- Bulk Approval (migrated from PHP Wallet::getVerifiedStatusAll) ---

  async verifyAll(depositIds, adminId) {
    if (!adminId || !depositIds || !depositIds.length) {
      return { status: 'error', message: 'Invalid request' };
    }

    const skipped = [];
    for (const rawId of depositIds) {
      const depositId = Number(rawId);
      try {
        // The locked single-record flow checks the grant at the exact time
        // each row is processed and stores its authority snapshot.
        const result = await this.verify(depositId, adminId);
        if (result?.error) skipped.push(depositId);
      } catch {
        // Keep the existing bulk behaviour: unsafe rows are skipped while
        // the remainder of the selection continues.
        skipped.push(depositId);
      }
    }

    return {
      status: 'success',
      message: 'Verified status updated successfully',
      skipped,
    };


            skipped.push(depositId); // can't revoke — silently skip
  }

  // --- Approvers (migrated from PHP Wallet::deposit_approvers) ---

  async getApprovers(depositId) {
    depositId = Number(depositId);
    if (!depositId) {
      return { status: 'error', message: 'Invalid deposit' };
    }

    const approved = await depositModel.isDepositApproved(depositId);
    const approvers = await depositModel.getDepositApprovers(depositId);

    return {
      status: 'success',
      approved: approved ? 1 : 0,
      approvers: approvers,
    };
  }

  // An admin who approved a deposit as a normal admin and was promoted later
  // keeps that 1/2 on the record. Approving again at Super level would rewrite
  // it, so it is refused. Revoking another Super-level approval is unaffected.
  async assertNoEarlierNormalApproval(depositId, adminId) {
    const earlier = await depositModel.getAdminApprovalRow(depositId, adminId, 'admin');
    if (earlier && earlier.status === 'approved') {
      const error = new Error(
        'You approved this deposit earlier as an Admin, and that approval is part of its permanent history. ' +
        'It cannot be re-approved with Super Admin rights. Please ask another Super Admin to review it.'
      );
      error.statusCode = 403;
      error.errorCode = 'APPROVAL_HISTORY_LOCKED';
      throw error;
    }
  }

  async getApprovalAuthority(adminId) {
    if (SUPER_ADMINS.includes(Number(adminId))) {
      return {
        role: 'super_admin',
        source: DEPOSIT_APPROVAL_AUTHORITY.REAL_SUPER_ADMIN,
        delegatedGrantId: null,
      };
    }

    const right = await permissionModel.getPermissionByName(
      DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION
    );
    const grant = right
      ? await depositModel.getActiveDelegatedApprovalGrant(adminId, right.id)
      : null;

    if (grant) {
      return {
        role: 'super_admin',
        source: DEPOSIT_APPROVAL_AUTHORITY.DELEGATED_SUPER_ADMIN,
        delegatedGrantId: Number(grant.id),
      };
    }

    return {
      role: 'admin',
      source: DEPOSIT_APPROVAL_AUTHORITY.NORMAL_ADMIN,
      delegatedGrantId: null,
    };
  }
}

module.exports = new DepositService();
