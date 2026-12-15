const Joi = require("joi");

/*
| Wallet mutation validators (Slice A)
|
| Mirrors the CI3 superadmin/Wallet endpoints:
|   - save_deposit          -> approveDeposit
|   - save_withdrawal       -> processWithdrawal (multipart, file separately)
|   - wallet_zero           -> walletZero
|   - wallet_zero_block     -> walletZero (block=true)
*/

const positiveNumber = Joi.number().positive().precision(2);

const approveDepositSchema = Joi.object({

  user_id: Joi.number().integer().positive().required(),
  tran_id: Joi.number().integer().positive().required(),
  transaction_no: Joi.string().trim().min(1).max(100).required(),
  amount: positiveNumber.required(),
});

const processWithdrawalSchema = Joi.object({

  user_id: Joi.number().integer().positive().required(),
  withdrawal_id: Joi.number().integer().positive().required(),
  transaction_id: Joi.string().trim().min(1).max(100).required(),
  withdrawalAmount: positiveNumber.required(),
  totalAmount: positiveNumber.required(),
  chargeAmount: Joi.number().min(0).precision(2).default(0),
  fast_withdrawal: Joi.number().integer().valid(0, 1).default(0),
});

const walletZeroSchema = Joi.object({

  userId: Joi.number().integer().positive().required(),
  depositId: Joi.alternatives()
    .try(
      Joi.number().integer().positive(),
      Joi.array().items(Joi.number().integer().positive()).min(1)
    )
    .required(),
  block: Joi.boolean().default(false),
});

// =================================================================
// SLICE B: Wallet config & dashboards
// =================================================================

const updateMinWalletSchema = Joi.object({
  // The new minimum bet amount value (was mis-labelled "Referral Bonus
  // Amount" in the CI3 view but maps to tbl_bet_amount.bet_amount).
  bet_amount: Joi.number().min(0).precision(2).required(),
});

const todaysBalanceQuerySchema = Joi.object({
  // ISO date (YYYY-MM-DD). Defaults to today on the server side.
  date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

// =================================================================
// SLICE D: Live-feedback validators (debounced from the frontend)
// =================================================================

const checkTransactionIdSchema = Joi.object({
  transactionId: Joi.string().trim().min(1).max(100).required(),
  // The request being edited -- exclude it from the dup check
  excludeId: Joi.number().integer().positive().optional(),
});

const checkRecentDuplicateSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
  amount: positiveNumber.required(),
});

module.exports = {
  approveDepositSchema,
  processWithdrawalSchema,
  walletZeroSchema,
  updateMinWalletSchema,
  todaysBalanceQuerySchema,
  checkTransactionIdSchema,
  checkRecentDuplicateSchema,
};
