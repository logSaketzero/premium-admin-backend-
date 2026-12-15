-- The withdrawal request listing's duplicate-payment-info check (see
-- models/withdrawalReqModel.js) matches a withdrawing user's payment
-- identifiers (account_number, upi_id, phone_pay, g_pay, paytm) against
-- other users' tbl_user_account rows and recent tbl_withdrawal rows.
-- phone_pay already had a usable leading index on both tables; the other
-- four columns did not, forcing a full table scan per withdrawal row on
-- the list page -- the more rows per page, the more full scans. Add the
-- missing standalone indexes so each column can be looked up directly.

ALTER TABLE tbl_user_account ADD INDEX idx_account_number (account_number);
ALTER TABLE tbl_user_account ADD INDEX idx_upi_id (upi_id);
ALTER TABLE tbl_user_account ADD INDEX idx_g_pay (g_pay);
ALTER TABLE tbl_user_account ADD INDEX idx_paytm (paytm);

ALTER TABLE tbl_withdrawal ADD INDEX idx_account_number (account_number);
ALTER TABLE tbl_withdrawal ADD INDEX idx_upi_id (upi_id);
ALTER TABLE tbl_withdrawal ADD INDEX idx_g_pay (g_pay);
ALTER TABLE tbl_withdrawal ADD INDEX idx_paytm (paytm);
