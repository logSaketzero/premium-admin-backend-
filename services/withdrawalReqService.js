// services/withdrawalReqService.js

const withdrawalReqModel = require("../models/withdrawalReqModel");
const fastWithdrawalModel = require("../models/fastWithdrawalModel");
const fraudBankDetailsService = require("./fraudBankDetailsService");
const { notifyUser } = require("../helpers/notifyUser");
const { SUPER_ADMINS } = require("../config/superAdmins");
const fs = require("fs");

// Shown when someone else got to a record first. The client looks for the 409 /
// ALREADY_ASSIGNED code to offer a "Refresh" button next to this message.
const REFRESH_HINT = "Please refresh the page to get the latest details.";

const alreadyAssignedError = (message) => {
  const error = new Error(message);
  error.statusCode = 409;
  error.errorCode = "ALREADY_ASSIGNED";
  return error;
};

// Admins dedicated to withdrawal/bank processing (their permissions are
// confined to withdrawal_request_*/bank admin sub-modules, e.g. Viral/pari)
// may only ever see withdrawals assigned to themselves -- ignore any
// admin_id they pass and force it to their own id, so this can't be
// bypassed by calling the API directly. Admins whose withdrawal access is
// one part of a broader role (e.g. aryanop, who also holds deposit/transfer/
// wallet-report permissions) see everything their listing permission
// allows, same as before this scoping existed.
const resolveAdminIdFilter = async (req, requestedAdminId) => {
  const requesterId = Number(req.user?.id);
  if (SUPER_ADMINS.includes(requesterId)) {
    return requestedAdminId;
  }
  const isDedicated = await withdrawalReqModel.isDedicatedWithdrawalAdmin(requesterId);
  return isDedicated ? requesterId : requestedAdminId;
};

const isSuperAdminRequest = (req) => SUPER_ADMINS.includes(Number(req.user?.id));

// A super admin picking a specific admin from the filter is choosing an
// assignment TARGET, not auditing that admin's existing queue -- per CI3
// behavior, that should surface unassigned records to hand them, not the
// admin's current assignments. Regular admins never hit this path (their
// admin_id is always force-resolved to themselves, never a "chosen" value).
const isUnassignedOnlyRequest = (req, admin_id) =>
  isSuperAdminRequest(req) &&
  admin_id !== undefined &&
  admin_id !== null &&
  admin_id !== "" &&
  admin_id !== "all";

class WithdrawalReqService {
  async getAllowedBetUsers(req) {
    try {
      let {
        page = 1,
        limit = 10,
        search = "",
      } = req.query;

      page = parseInt(page, 10);
      limit = parseInt(limit, 10);

      if (Number.isNaN(page) || page < 1) page = 1;
      if (Number.isNaN(limit) || limit < 1) limit = 10;

      limit = Math.min(limit, 100);

      const offset = (page - 1) * limit;

      const result = await withdrawalReqModel.getAllowedBetUsers({
        limit,
        offset,
        search: String(search).trim(),
      });

      const totalPages = Math.ceil(result.total / limit);

      return {
        data: result.rows,
        pagination: {
          currentPage: page,
          perPage: limit,
          totalRecords: result.total,
          totalPages,
          hasMore: page < totalPages,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  async getWithdrawalList(req) {
    try {
      let {
        page = 1,
        limit = 10,
        search = "",
        admin_id,
        sortColumn,
        sortDir,
      } = req.query;

      page = parseInt(page, 10);
      limit = parseInt(limit, 10);

      if (Number.isNaN(page) || page < 1) page = 1;
      if (Number.isNaN(limit) || limit < 1) limit = 10;

      const offset = (page - 1) * limit;
      const resolvedAdminId = await resolveAdminIdFilter(req, admin_id);

      // Read before the list, so every request up to this id is in the list that is returned
      const latestWithdrawalId = await withdrawalReqModel.getLatestWithdrawalId();

      const [result, fwConfig] = await Promise.all([
        withdrawalReqModel.getWithdrawalList({
          limit,
          offset,
          search,
          admin_id: resolvedAdminId,
          unassignedOnly: isUnassignedOnlyRequest(req, admin_id),
          sortColumn,
          sortDir,
        }),
        fastWithdrawalModel.get(),
      ]);

      await this.processWithdrawalRows(result.rows);

      return {
        data: result.rows,
        latest_withdrawal_id: latestWithdrawalId,
        fast_withdrawal_duration: fwConfig?.duration ?? 0,
        pagination: {
          currentPage: page,
          totalRecords: result.total,
          totalPages: Math.ceil(result.total / limit),
        },
      };
    } catch (error) {
      throw error;
    }
  }

  async getWithdrawalInfo(req) {
  try {
    const { id } = req.params;

    return await withdrawalReqModel.getWithdrawalInfo(id);
  } catch (error) {
    throw error;
  }
 }
  async cancelWithdrawalRequest(req) {
    try {
      const { id } = req.params;
      const { reason = "" } = req.body;

      if (!id) {
        throw new Error("Withdrawal id is required.");
      }

      if (!reason?.trim()) {
        throw new Error("Cancel reason is required.");
      }

      // Check withdrawal request exists
      const withdrawal =
        await withdrawalReqModel.getWithdrawalById(id);

      if (!withdrawal) {
        throw new Error("Withdrawal request not found.");
      }

      // Already cancelled
      if (withdrawal.status == 2) {
        throw new Error(
          "Withdrawal request already cancelled."
        );
      }

      // Already completed
      if (withdrawal.status == 1) {
        throw new Error(
          "Completed withdrawal cannot be cancelled."
        );
      }

      // Cancel request (with the optional screenshot, saved by the route in uploads/withdrawal)
      await withdrawalReqModel.cancelWithdrawalRequest({
        id,
        reason,
        adminId: req.user?.id ?? null,
        screenShort: req.file ? req.file.filename : null,
      });

      // Fire toast to the user (durable queue + webhook; never throws).
      notifyUser(withdrawal.user_id, 'withdrawal_cancelled', {
        withdrawal_id: Number(id),
        amount: Number(withdrawal.withdrawal_amount || 0),
        reason: String(reason || '').trim(),
      });

      return {
        success: true,
        message:
          "Withdrawal request cancelled successfully.",
      };
    } catch (error) {
      // The cancel did not happen, so the screenshot that came with it must not stay on disk.
      if (req.file && req.file.path) {
        fs.promises.unlink(req.file.path).catch(() => {});
      }
      throw error;
    }
  }

// services/withdrawalReqService.js

  async getTransferInfo(id) {
    try {
      const response =await withdrawalReqModel.getTransferInfo(id);
      if (!response) return response;
      // Is this request's UPI id / account number on the Fraud Bank Details list?
      const fraudMatches = await fraudBankDetailsService.matchesForWithdrawal({
        upiId: response.upi_id,
        accountNumber: response.account_number,
      });
      const withdrawalAmount =
        Number(response.withdrawal_amount || 0);

      const chargePercent =
        Number(response.charge_percent || 0);

      const chargeAmount =
        withdrawalAmount * (chargePercent / 100);

      const finalWithdrawalAmount =
        withdrawalAmount - chargeAmount;

      return {
        ...response,
        charge_amount: chargeAmount,
        final_withdrawal_amount:
          finalWithdrawalAmount,
        fraud_matches: fraudMatches,
      };
    } catch (error) {
      throw error;
    }
  }

  async toggleBetStatus(req) {
    try {
      const { id } = req.params;
      const requestedBetStatus = Number(req.body?.is_bet_allowed);

      if (!id) {
        throw new Error("Withdrawal id is required.");
      }

      const result = await withdrawalReqModel.toggleBetAndInProcess(
        id,
        requestedBetStatus === 0 || requestedBetStatus === 1
          ? requestedBetStatus
          : undefined
      );

      if (!result) {
        throw new Error("Withdrawal request not found.");
      }

  return {
      success: true,
      message:
        result.new_bet_status === 1
          ? "Betting has been disabled for this user."
          : "Betting has been enabled for this user.",
      data: result,
    };
    } catch (error) {
      throw error;
    }
  }

  async highlightRowRed(id) {
    try {
      const withdrawal =
        await withdrawalReqModel.getHighlightStatus(id);

      if (!withdrawal) {
        throw new Error("Withdrawal request not found.");
      }

      const newValue =
        withdrawal.highlight_row_red == 1 ? 0 : 1;

      await withdrawalReqModel.updateHighlightStatus(
        id,
        newValue
      );

     return {
        message:
          newValue === 1
            ? "Withdrawal request checked successfully."
            : "Withdrawal request unchecked successfully.",
      };
    } catch (error) {
      throw error;
    }
  }

  async toggleArchiveWithReq(req) {
    try {
      const { id } = req.params || {};

      if (!id) {
        throw new Error("Withdrawal id is required.");
      }

      const withdrawal = await withdrawalReqModel.getWithdrawalById(id);

      if (!withdrawal) {
        throw new Error("Withdrawal request not found.");
      }

      const newArchiveStatus = Number(withdrawal.archive) === 1 ? 0 : 1;

      await withdrawalReqModel.updateArchiveStatus(id, newArchiveStatus);

      return {
        success: true,
        message:
          newArchiveStatus === 1
            ? "Withdrawal request archived successfully."
            : "Withdrawal request unarchived successfully.",
      };
    } catch (error) {
      throw error;
    }
  }

  async processWithdrawalRows(rows) {
    for (const row of rows) {
      const transactions = await withdrawalReqModel.getTransactionHistory(row.user_id);

      row.verified = await withdrawalReqModel.getDepositVerificationStatus(
        row.user_id
      );
      row.transfer_enabled =
        Number(row.withdrawal_amount) <= Number(row.wallet_balance)
          ? 1
          : 0;

      let consecutive_without_deposit = 0;
      let flag_negative_amount = 0;
      let total_earning = 0;
      let last_deposit_amount = 0;
      let found_deposit_any = false;

      for (const transaction of transactions) {
        if (!found_deposit_any) {
          if (transaction.t_status === "Withdrawal") {
            consecutive_without_deposit++;
            total_earning += Number(transaction.debit_amount || 0);
          }

          if (Number(transaction.total_amount) < 0) {
            flag_negative_amount = 1;
          }

          if (
            transaction.t_status === "Deposit" ||
            transaction.t_status === "Deposit by Admin"
          ) {
            last_deposit_amount = Number(transaction.credit_amount || 0);
            found_deposit_any = true;
          }
        }
      }

      row.consecutive_without_deposit = consecutive_without_deposit;
      row.flag_negative_amount = flag_negative_amount;
      row.earned_10_times =
        last_deposit_amount > 0 && total_earning >= 10 * last_deposit_amount
          ? 1
          : 0;
    }
    return rows;
  }

  async getArchWithReq(req) {
    try {
      let {
        page = 1,
        limit = 10,
        search = "",
        admin_id,
        sortColumn,
        sortDir,
      } = req.query;

      page = parseInt(page, 10);
      limit = parseInt(limit, 10);

      if (Number.isNaN(page) || page < 1) page = 1;
      if (Number.isNaN(limit) || limit < 1) limit = 10;

      const offset = (page - 1) * limit;
      const resolvedAdminId = await resolveAdminIdFilter(req, admin_id);

      const [result, fwConfig] = await Promise.all([
        withdrawalReqModel.getArchWithReq({
          limit,
          offset,
          search,
          admin_id: resolvedAdminId,
          sortColumn,
          sortDir,
        }),
        fastWithdrawalModel.get(),
      ]);

      await this.processWithdrawalRows(result.rows);

      return {
        success: true,
        data: result.rows,
        fast_withdrawal_duration: fwConfig?.duration ?? 0,
        pagination: {
          totalRecords: result.total,
          currentPage: page,
          totalPages: Math.ceil(result.total / limit),
          limit,
        },
      };
    } catch (error) {
      console.log("Get Archived Withdrawal Requests Service Error =>", error);
      throw error;
    }
  }

  async assignWithdrawal(data) {
    try {
      const { withdrawal_id, admin_id } = data || {};

      if (!withdrawal_id) {
        throw new Error("withdrawal_id is required.");
      }
      if (!admin_id) {
        throw new Error("admin_id is required.");
      }

      const withdrawal = await withdrawalReqModel.findWithdrawalById(withdrawal_id);
      if (!withdrawal) {
        throw new Error("Withdrawal request not found.");
      }

      const admin = await withdrawalReqModel.findAdminById(admin_id);
      if (!admin) {
        throw new Error("Admin not found.");
      }

      const result = await withdrawalReqModel.assignWithdrawal(withdrawal_id, admin_id);
      if (!result.affectedRows) {
        throw alreadyAssignedError(
          `This record has already been assigned. ${REFRESH_HINT}`
        );
      }

      return {
        success: true,
        message: "Withdrawal assigned successfully.",
      };
    } catch (error) {
      throw error;
    }
  }

  async unassignWithdrawal(req) {
    try {
      if (!isSuperAdminRequest(req)) {
        const error = new Error("Only a super admin can unassign a withdrawal request.");
        error.statusCode = 403;
        throw error;
      }

      const { withdrawal_id } = req.body || {};

      if (!withdrawal_id) {
        throw new Error("withdrawal_id is required.");
      }

      const withdrawal = await withdrawalReqModel.findWithdrawalById(withdrawal_id);
      if (!withdrawal) {
        throw new Error("Withdrawal request not found.");
      }

      await withdrawalReqModel.unassignWithdrawal(withdrawal_id);

      return {
        success: true,
        message: "Withdrawal unassigned successfully.",
      };
    } catch (error) {
      throw error;
    }
  }

  async bulkAssign(data) {
    try {
      let { range, minAmount, maxAmount, admins, max_id } = data || {};

      if (!Array.isArray(admins) || admins.length === 0) {
        throw new Error("admins array is required.");
      }

      if (typeof range === "string" && range.includes("-")) {
        const parts = range.split("-").map((p) => Number(p.trim()));
        minAmount = parts[0];
        maxAmount = parts[1];
      } else {
        minAmount = Number(minAmount || 0);
        maxAmount = Number(maxAmount || 0);
      }

      if (Number.isNaN(minAmount) || Number.isNaN(maxAmount)) {
        throw new Error("Valid range is required.");
      }

      // -----------------------------------------------
      // STEP 1: Heavy SQL-level filtering
      //   - status = 0, unassigned, not archived
      //   - withdrawal_amount in range
      //   - highlight_row = 0
      //   - wallet balance >= withdrawal_amount
      //   - no unverified deposits exist
      // -----------------------------------------------
      // max_id: the highest request id in the admin's list when they started. Requests that came in after
      // that (e.g. while the page auto-refreshed) are left alone.
      const maxId = Number.isInteger(Number(max_id)) && Number(max_id) > 0 ? Number(max_id) : null;
      const pendingWithdrawals = await withdrawalReqModel.getPendingWithdrawalsInRange(
        minAmount,
        maxAmount,
        maxId
      );

      if (!pendingWithdrawals || pendingWithdrawals.length === 0) {
        return {
          status: "error",
          message: "No eligible withdrawals",
        };
      }

      // -----------------------------------------------
      // STEP 2: Process in chunks of 50
      //   Apply per-user business logic:
      //   - consecutive_without_deposit >= 4 → skip
      //   - earned_10_times → skip
      //   - negative total_amount → skip
      // -----------------------------------------------
      const eligible = [];
      const chunkSize = 50;

      for (let i = 0; i < pendingWithdrawals.length; i += chunkSize) {
        const chunk = pendingWithdrawals.slice(i, i + chunkSize);

        // Collect unique user IDs in this chunk
        const userIds = [...new Set(chunk.map((w) => w.user_id))];

        if (userIds.length === 0) continue;

        // Bulk fetch transaction history (max 50 per user)
        const transactionsByUser = await withdrawalReqModel.getBulkTransactionHistory(userIds);

        // Apply business logic per withdrawal
        for (const w of chunk) {
          const userTransactions = transactionsByUser[w.user_id] || [];

          let consecutive = 0;
          let totalEarn = 0;
          let lastDeposit = 0;
          let negative = 0;
          let foundDeposit = false;

          for (const t of userTransactions) {
            if (!foundDeposit) {
              if (t.t_status === "Withdrawal") {
                consecutive++;
                totalEarn += Number(t.debit_amount || 0);
              }

              if (Number(t.total_amount) < 0) {
                negative = 1;
              }

              if (
                t.t_status === "Deposit" ||
                t.t_status === "Deposit by Admin"
              ) {
                lastDeposit = Number(t.credit_amount || 0);
                foundDeposit = true;
              }
            }

            if (foundDeposit) break;
          }

          // Earned 10x check
          const earned10 = lastDeposit > 0 && totalEarn >= 10 * lastDeposit;

          // Final filter — skip if any red flag
          if (consecutive >= 4 || earned10 || negative) {
            continue;
          }

          eligible.push(w);
        }
      }

      if (eligible.length === 0) {
        return {
          status: "error",
          message: "No eligible withdrawals after filtering",
        };
      }

      // -----------------------------------------------
      // STEP 3: Round-robin distribution to admins
      // -----------------------------------------------
      const adminCount = admins.length;
      const assignments = eligible.map((item, idx) => ({
        id: item.id,
        admin_id: Number(admins[idx % adminCount]),
      }));

      // -----------------------------------------------
      // STEP 4: Batch update in transaction
      // -----------------------------------------------
      const assigned = await withdrawalReqModel.bulkAssignWithdrawals(assignments);
      const skipped = eligible.length - assigned;

      // Everything we picked was taken by another admin between the read above
      // and the write.
      if (assigned === 0) {
        throw alreadyAssignedError(
          `${eligible.length === 1 ? "The record was" : `All ${eligible.length} records were`} already assigned. ${REFRESH_HINT}`
        );
      }

      return {
        status: "success",
        message:
          skipped > 0
            ? `${assigned} of ${eligible.length} assigned; ${skipped} ${skipped === 1 ? "was" : "were"} already assigned. ${REFRESH_HINT}`
            : `Assigned ${assigned} withdrawals`,
        total_filtered: pendingWithdrawals.length,
        total_assigned: assigned,
        total_skipped: skipped,
        selected_admins: adminCount,
      };
    } catch (error) {
      throw error;
    }
  }

  async getFullAccessAdmins() {
    try {
      const admins = await withdrawalReqModel.getFullAccessAdmins();
      return admins;
    } catch (error) {
      throw error;
    }
  }

  async getWithdrawalAdminList() {
    try {
      const admins = await withdrawalReqModel.getWithdrawalAdminList();
      return admins;
    } catch (error) {
      throw error;
    }
  }

  async assignSelected(data) {
    try {
      const { withdrawal_ids, admin_id } = data || {};

      if (!Array.isArray(withdrawal_ids) || withdrawal_ids.length === 0) {
        throw new Error("withdrawal_ids array is required.");
      }
      if (!admin_id) {
        throw new Error("admin_id is required.");
      }

      const admin = await withdrawalReqModel.findAdminById(admin_id);
      if (!admin) {
        throw new Error("Admin not found.");
      }

      // Same id twice must not count as two records.
      const ids = [...new Set(withdrawal_ids.map(Number))].filter(
        (id) => Number.isInteger(id) && id > 0
      );
      if (ids.length === 0) {
        throw new Error("withdrawal_ids array is required.");
      }

      const result = await withdrawalReqModel.assignSelectedWithdrawals(ids, admin_id);
      const assigned = result.affectedRows || 0;
      const skipped = ids.length - assigned;

      // Records someone else assigned first are left alone; the rest of the
      // selection still goes through.
      if (assigned === 0) {
        throw alreadyAssignedError(
          ids.length === 1
            ? `This record has already been assigned. ${REFRESH_HINT}`
            : `All ${ids.length} selected records were already assigned. ${REFRESH_HINT}`
        );
      }

      return {
        success: true,
        message:
          skipped > 0
            ? `${assigned} of ${ids.length} assigned; ${skipped} ${skipped === 1 ? "was" : "were"} already assigned. ${REFRESH_HINT}`
            : "Selected withdrawal requests assigned successfully.",
        count: assigned,
        skipped,
      };
    } catch (error) {
      throw error;
    }
  }

  async archiveSelected(data) {
    try {
      const { withdrawal_ids } = data || {};

      if (!Array.isArray(withdrawal_ids) || withdrawal_ids.length === 0) {
        throw new Error("withdrawal_ids array is required.");
      }

      const result = await withdrawalReqModel.archiveSelectedWithdrawals(withdrawal_ids);

      return {
        success: true,
        message: "Selected withdrawal requests archived successfully.",
        count: result.affectedRows || withdrawal_ids.length,
      };
    } catch (error) {
      throw error;
    }
  }

  async unarchiveSelected(data) {
    try {
      const { withdrawal_ids } = data || {};

      if (!Array.isArray(withdrawal_ids) || withdrawal_ids.length === 0) {
        throw new Error("withdrawal_ids array is required.");
      }

      const result = await withdrawalReqModel.unarchiveSelectedWithdrawals(withdrawal_ids);

      return {
        success: true,
        message: "Selected withdrawal requests unarchived successfully.",
        count: result.affectedRows || withdrawal_ids.length,
      };
    } catch (error) {
      throw error;
    }
  }

 async transferWithdrawal(data, file) {
  try {
    const {
      adminBy,
      chargeAmount,
      withdrawalAmount,
      transaction_id,
      withdrawal_id,
      user_id,
      fast_withdrawal,
    } = data;

    if (!file) {
      const error = new Error("A transfer screenshot is required.");
      error.statusCode = 400;
      throw error;
    }

    const screenShort = file.filename;

    const transactionIdValue =
    transaction_id?.trim()
    ? transaction_id.trim()
    : null;

    const transferResult = await withdrawalReqModel.transferWithdrawal({
      adminBy,
      chargeAmount,
      withdrawalAmount,
      transaction_id,
      withdrawal_id,
      user_id,
      fast_withdrawal,
      screenShort,
    });

    // Fire toast to the user (durable queue + webhook; never throws).
    notifyUser(user_id, 'withdrawal_approved', {
      withdrawal_id: Number(withdrawal_id),
      amount: Number(withdrawalAmount || 0),
    });

    return transferResult;

  } catch (error) {
    // The upload middleware already saved the proof image. When the transfer
    // did not happen (already processed, not found, ...) nothing refers to it,
    // so don't leave it behind.
    if (file?.path) {
      fs.promises.unlink(file.path).catch(() => {});
    }
    throw error;
  }
}


  async getDuplicateUsers(req) {
    const id = parseInt(req.params.id, 10);
    if (!id || id < 1) throw new Error("Invalid withdrawal ID");
    const rows = await withdrawalReqModel.getDuplicateUsers(id);
    return rows;
  }
}

module.exports = new WithdrawalReqService();

