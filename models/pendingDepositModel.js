const db = require('../config/database');

class PendingDepositModel {

  async getPendingDepositsWithdrawalModel({
    limit,
    offset
  }) {

    // =====================================================
    // COUNT QUERY
    // Purpose:
    // Get total records for pagination
    // =====================================================

    const countQuery = `
      SELECT COUNT(DISTINCT d.id) AS total

      FROM tbl_deposit_list d

    -- User must have a pending withdrawal request
      INNER JOIN tbl_withdrawal w
        ON w.user_id = d.user_id
       AND w.status = '0'

    -- Get latest withdrawal date of each user
      LEFT JOIN (
        SELECT
          user_id,
          MAX(withdrawal_date) AS last_withdrawal_date
        FROM tbl_withdrawal
        WHERE withdrawal_date IS NOT NULL
        GROUP BY user_id
      ) w2
        ON w2.user_id = d.user_id
      WHERE
        -- Deposit transaction id must exist
        d.deposit_id IS NOT NULL

        -- Fake deposits should not appear
        AND d.fake_deposit = 0

        -- Only unverified deposits
        AND d.verified = 0

        -- Show deposits after last withdrawal
        -- OR users who never withdrew before
        AND (
          d.approved_date >= w2.last_withdrawal_date
          OR w2.last_withdrawal_date IS NULL
        )
    `;

    const [countRows] = await db.query(countQuery);

    const total = countRows[0]?.total || 0;

    // =====================================================
    // MAIN DATA QUERY
    // Purpose:
    // Fetch pending deposits withdrawal list
    // =====================================================

    const mainQuery = `
      SELECT

        -- Deposit Information
        d.id,
        d.user_id,
        d.admin_id,
        d.deposit_id,
        CASE
    WHEN d.deposit_id IS NOT NULL
    AND d.deposit_id != ''
    AND (
        SELECT COUNT(*)
        FROM tbl_deposit_list d2
        WHERE d2.deposit_id = d.deposit_id
          AND d2.deposit_id IS NOT NULL
          AND d2.deposit_id != ''
          AND IFNULL(d2.fake_deposit, 0) = 0
            ) > 1
            THEN 1
            ELSE 0
        END AS highlight_red,
        d.deposit_amount,
        d.deposit_amount_step1,
        d.deposit_date,
        d.deposit_screenshot,
        d.bank_owner_name,
        d.fake_deposit,
        d.verified,
        d.status,
        d.approved_date,

        -- User Information
        r.first_name,
        r.last_name,
        r.phone,

        -- Admin who handled deposit
        IFNULL(a.name, '-') AS admin_name

      FROM tbl_deposit_list d

      -- User details
      LEFT JOIN tbl_registration r
        ON r.id = d.user_id

      -- Admin details
      LEFT JOIN tbl_admin a
        ON a.id = d.admin_id

      -- User must have pending withdrawal
      INNER JOIN tbl_withdrawal w
        ON w.user_id = d.user_id
        AND w.status = '0'

      -- Get latest withdrawal date
      LEFT JOIN (
        SELECT
          user_id,
          MAX(withdrawal_date) AS last_withdrawal_date
        FROM tbl_withdrawal
        WHERE withdrawal_date IS NOT NULL
        GROUP BY user_id
      ) w2
        ON w2.user_id = d.user_id

      WHERE

        -- Deposit ID should exist
        d.deposit_id IS NOT NULL

        -- Ignore fake deposits
        AND d.fake_deposit = 0

        -- Only pending deposits
        AND d.verified = 0

        -- PHP Logic:
        -- Deposit should be after latest withdrawal
        -- OR user never withdrew before
        AND (
          d.approved_date >= w2.last_withdrawal_date
          OR w2.last_withdrawal_date IS NULL
        )

      GROUP BY d.id

      -- Latest deposits first
      ORDER BY d.id DESC

      LIMIT ?
      OFFSET ?
    `;

    const [rows] = await db.query(
      mainQuery,
      [limit, offset]
    );

    return {
      total,
      currentPage: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(total / limit),
      data: rows
    };
  }
}

module.exports = new PendingDepositModel();