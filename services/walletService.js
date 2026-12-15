const fs = require("fs");
const path = require("path");

const walletModel = require("../models/walletModel");
const AppError = require("../errors/AppError");
const { getRedisClient } = require("../config/redis");

// ---------- Redis cache helpers (graceful if Redis is down) ----------

const MIN_WALLET_CACHE_KEY = "wallet:min-wallet";
const TODAYS_BALANCE_KEY = (date) => `wallet:todays-balance:${date}`;

const cacheGet = async (key) => {
  try {
    const client = getRedisClient();
    if (!client?.isOpen) return null;
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const cacheSet = async (key, value, ttlSeconds) => {
  try {
    const client = getRedisClient();
    if (!client?.isOpen) return;
    await client.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch {
    /* silent -- cache is best-effort */
  }
};

const cacheDel = async (key) => {
  try {
    const client = getRedisClient();
    if (!client?.isOpen) return;
    await client.del(key);
  } catch {
    /* silent */
  }
};

/*
| Wallet Service (Slice A: mutations)
|
| Orchestrates the wallet model with non-DB concerns:
|   - Admin id from req.user
|   - Multer file metadata for the withdrawal screenshot
|   - Cleanup of orphan uploads when a transaction fails
*/

class WalletService {

  async approveDeposit(req) {

    const adminId = req.user?.id;
    if (!adminId) {
      throw new AppError("Admin context missing", 401);
    }

    const { user_id, tran_id, transaction_no, amount } = req.body;

    return walletModel.approveDeposit({
      userId: user_id,
      tranId: tran_id,
      transactionNo: transaction_no,
      amount,
      adminId,
    });
  }

  async processWithdrawal(req) {

    const adminId = req.user?.id;
    if (!adminId) {
      throw new AppError("Admin context missing", 401);
    }

    const {
      user_id,
      withdrawal_id,
      transaction_id,
      withdrawalAmount,
      chargeAmount = 0,
      fast_withdrawal = 0,
    } = req.body;

    const uploadedFile = req.file;
    const screenshotName = uploadedFile ? uploadedFile.filename : null;

    try {

      return await walletModel.processWithdrawal({
        userId: user_id,
        withdrawalId: withdrawal_id,
        transactionId: transaction_id,
        withdrawalAmount,
        chargeAmount,
        fastWithdrawal: fast_withdrawal,
        screenshotName,
        adminId,
      });

    } catch (error) {

      // If the DB transaction failed, the uploaded screenshot is orphaned.
      // Delete it to avoid disk garbage.
      if (uploadedFile?.path) {

        fs.unlink(path.resolve(uploadedFile.path), (unlinkErr) => {
          if (unlinkErr && unlinkErr.code !== "ENOENT") {
            console.error(
              "Failed to delete orphan screenshot:",
              uploadedFile.path,
              unlinkErr.message
            );
          }
        });
      }

      throw error;
    }
  }

  async walletZero(req) {

    const adminId = req.user?.id;
    if (!adminId) {
      throw new AppError("Admin context missing", 401);
    }

    const { userId, depositId, block = false } = req.body;

    return walletModel.walletZero({
      userId,
      depositIds: depositId,
      block,
      adminId,
    });
  }

  /* =================================================================
   | SLICE B: Wallet config & dashboards
   | ================================================================= */

  /*
  | Min-wallet config -- read.
  |
  | Cache for 5 minutes. This value changes via the admin form only, so a
  | long TTL is safe. The PUT below busts the cache, so stale reads are
  | impossible after a successful update.
  */
  async getMinWallet() {

    const cached = await cacheGet(MIN_WALLET_CACHE_KEY);
    if (cached) return cached;

    const row = await walletModel.getMinWallet();
    if (row) await cacheSet(MIN_WALLET_CACHE_KEY, row, 300);
    return row;
  }

  /*
  | Min-wallet config -- write.
  |
  | Bumps the cache; concurrent edits serialised via FOR UPDATE in the model.
  */
  async updateMinWallet(req) {

    const adminId = req.user?.id;
    if (!adminId) throw new AppError("Admin context missing", 401);

    const { bet_amount } = req.body;
    const result = await walletModel.updateMinWallet({
      betAmount: bet_amount,
      adminId,
    });

    await cacheDel(MIN_WALLET_CACHE_KEY);
    return result;
  }

  /*
  | Today's balance dashboard tile.
  |
  | If the requested date is today, cache for 60s (live-ish). For past
  | dates (which can't change short of an archive/edit), cache for an hour.
  */
  /* =================================================================
   | SLICE D: Live-feedback validators
   | ================================================================= */

  async checkTransactionId(req) {
    const { transactionId, excludeId } = req.query;
    const exists = await walletModel.checkTransactionIdExists({
      transactionId,
      excludeId: excludeId ? Number(excludeId) : 0,
    });
    return { exists };
  }

  async checkRecentDuplicate(req) {
    const { userId, amount } = req.query;
    const duplicate = await walletModel.checkRecentDuplicateDeposit({
      userId: Number(userId),
      amount: Number(amount),
    });
    return { duplicate };
  }

  async getTodaysBalance(req) {

    const today = new Date().toISOString().slice(0, 10);
    const date = (req.query?.date || today).slice(0, 10);

    const isHistorical = date < today;

    const cached = await cacheGet(TODAYS_BALANCE_KEY(date));
    if (cached) return cached;

    const result = await walletModel.getTodaysBalance(date);

    await cacheSet(
      TODAYS_BALANCE_KEY(date),
      result,
      isHistorical ? 3600 : 60
    );
    return result;
  }
}

module.exports = new WalletService();
