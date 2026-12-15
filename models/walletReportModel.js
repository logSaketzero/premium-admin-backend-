const db = require("../config/database");

class WalletReportModel {
  async getWalletReportTotalCount(filters) {
    const {
      type,
      userId,
      sortBy,
      fromDate,
      toDate,
    } = filters;

    let whereCondition = " WHERE 1=1 ";
    const values = [];

    if (userId) {
      whereCondition += " AND user_id = ? ";
      values.push(userId);
    }

    if (sortBy) {
      whereCondition += " AND t_status = ? ";
      values.push(sortBy);
    }

    if (fromDate && toDate) {
      whereCondition += `
        AND DATE(transaction_date)
        BETWEEN ? AND ?
      `;
      values.push(fromDate, toDate);
    }

    try {
      let query = "";
      // =========================
      // ARCHIVE DATA
      // =========================
      if (type === "archive") {
        query = `
          SELECT
            SUM(total_amount) AS totalAmount,
            SUM(credit_amount) AS totalCredited,
            SUM(debit_amount) AS totalDebited

          FROM tbl_archive_trans_his
           ${whereCondition}
        `;
      }

      // =========================
      // ALL DATA
      // =========================
      else if (type === "all") {
        query = `
          SELECT
            SUM(totalAmount) AS totalAmount,
            SUM(totalCredited) AS totalCredited,
            SUM(totalDebited) AS totalDebited

          FROM (

            SELECT
              SUM(total_amount) AS totalAmount,
              SUM(credit_amount) AS totalCredited,
              SUM(debit_amount) AS totalDebited
            FROM tbl_transaction_history
            ${whereCondition}

            UNION ALL

            SELECT
              SUM(total_amount) AS totalAmount,
              SUM(credit_amount) AS totalCredited,
              SUM(debit_amount) AS totalDebited
            FROM tbl_archive_trans_his
            ${whereCondition}

          ) AS wallet_report
        `;
      }

      // =========================
      // CURRENT DATA
      // =========================
      else {
        query = `
          SELECT
            SUM(total_amount) AS totalAmount,
            SUM(credit_amount) AS totalCredited,
            SUM(debit_amount) AS totalDebited

          FROM tbl_transaction_history
          ${whereCondition}
        `;
      }
        const queryValues =
          type === "all"
            ? [...values, ...values]
            : values;

        const [rows] = await db.query(query, queryValues);

      return rows[0];
    } catch (error) {
      console.log("Wallet Report Total Count Model Error =>", error);
      throw error;
    }
  }

  // async getWalletReportViewAllResult({
  //   limit,
  //   offset,
  //   search,
  //   user_id,
  //   type,
  //   dataType,
  //   recordType,
  //   fromDate,
  //   toDate,
  // }) {

  //   try {
  //     // build whereCondition based on filters (only custom date filter allowed)
  //     let whereCondition = " WHERE 1 = 1 ";
  //     const values = [];

  //     if (user_id) {
  //       whereCondition += ` AND tr.user_id = ? `;
  //       values.push(user_id);
  //     }

  //     if (type) {
  //       whereCondition += ` AND tr.t_status = ? `;
  //       values.push(type);
  //     }

  //     if (fromDate && toDate) {
  //       whereCondition += ` AND DATE(tr.transaction_date) BETWEEN ? AND ? `;
  //       values.push(fromDate, toDate);
  //     }

  //     if (search) {
  //       whereCondition += ` AND (reg.first_name LIKE ? OR reg.last_name LIKE ? OR reg.phone LIKE ?) `;
  //       values.push(`%${search}%`, `%${search}%`, `%${search}%`);
  //     }

  //     // recordType cap
  //     let maxRecords = null;
  //     if (recordType === "200") maxRecords = 200;
  //     else if (recordType === "1000") maxRecords = 1000;

  //     // count total matching rows (before capping)
  //     let countQuery = "";
  //     if (dataType === "all") {
  //       countQuery = `
  //         SELECT COUNT(*) AS total
  //         FROM (
  //           SELECT * FROM tbl_transaction_history
  //           UNION ALL
  //           SELECT * FROM tbl_archive_trans_his
  //         ) AS tr
  //         LEFT JOIN tbl_registration reg ON reg.id = tr.user_id
  //         ${whereCondition}
  //       `;
  //     } else {
  //       const tableName = dataType === "archive" ? "tbl_archive_trans_his" : "tbl_transaction_history";
  //       countQuery = `
  //         SELECT COUNT(*) AS total
  //         FROM ${tableName} tr
  //         LEFT JOIN tbl_registration reg ON reg.id = tr.user_id
  //         ${whereCondition}
  //       `;
  //     }

  //     const [countRows] = await db.query(countQuery, values);
  //     const realTotal = countRows[0].total || 0;
  //     const cappedTotal = maxRecords ? Math.min(realTotal, maxRecords) : realTotal;

  //     // determine fetch limit based on capped total and requested offset/limit
  //     if (offset >= cappedTotal) {
  //       return { rows: [], total: cappedTotal };
  //     }

  //     const fetchLimit = Math.min(limit, cappedTotal - offset);

  //     // build main query
  //     let query = "";
  //     if (dataType === "all") {
  //       query = `
  //         SELECT
  //           tr.trans_id,
  //           tr.user_id,
  //           tr.match_id,
  //           tr.credit_amount,
  //           tr.debit_amount,
  //           tr.total_amount,
  //           tr.type,
  //           tr.t_status,
  //           tr.transaction_date,
  //           admin.name AS admin_name, 

  //           reg.first_name,
  //           reg.last_name,
  //           reg.phone,

  //           m.match_name,
  //           m.match_time,
  //           m.match_date,
  //           m.win_ratio

  //         FROM (
  //           SELECT * FROM tbl_transaction_history
  //           UNION ALL
  //           SELECT * FROM tbl_archive_trans_his
  //         ) AS tr

  //         LEFT JOIN tbl_registration reg ON reg.id = tr.user_id
  //         LEFT JOIN tbl_upcoming_match m ON m.id = tr.match_id
  //         LEFT JOIN tbl_admin admin ON admin.id = tr.userBy

  //         ${whereCondition}

  //         ORDER BY tr.trans_id DESC

  //         LIMIT ?
  //         OFFSET ?
  //       `;
  //     } else {
  //       const tableName = dataType === "archive" ? "tbl_archive_trans_his" : "tbl_transaction_history";
  //       query = `
  //         SELECT
  //           tr.trans_id,
  //           tr.user_id,
  //           tr.match_id,
  //           tr.credit_amount,
  //           tr.debit_amount,
  //           tr.total_amount,
  //           tr.type,
  //           tr.t_status,
  //           tr.transaction_date,
  //           reg.first_name,
  //           reg.last_name,
  //           reg.phone,

  //           admin.name AS admin_name,

  //           m.match_name,
  //           m.match_time,
  //           m.match_date,
  //           m.win_ratio

  //         FROM ${tableName} tr
  //         LEFT JOIN tbl_registration reg ON reg.id = tr.user_id
  //         LEFT JOIN tbl_admin admin ON admin.id = tr.userBy
  //         LEFT JOIN tbl_upcoming_match m ON m.id = tr.match_id

  //         ${whereCondition}

  //         ORDER BY tr.trans_id DESC

  //         LIMIT ?
  //         OFFSET ?
  //       `;
  //     }

  //     const [rows] = await db.query(query, [...values, fetchLimit, offset]);

  //     return { rows, total: cappedTotal };

  //   } catch (error) {

  //     console.log(
  //       "Wallet Report View All Result Model Error =>",
  //       error
  //     );

  //     throw error;
  //   }
  // }

  async getWalletReportFilterListing(req) {
    try {

      const {
        userId,
        sortBy,
        date,
        fromDate,
        toDate,
        dataType = "current",
        recordType = "200",
        search = "",
        page = 1,
        limit = 10,

      } = req.query;

      const currentPage = Number(page);
      const perPage = Number(limit);

      const offset = (currentPage - 1) * perPage;
      const transferReasonExpr = `
        CASE
          WHEN wd.reasons IS NOT NULL AND wd.reasons != '' THEN wd.reasons
          WHEN tr.transfer_by = 3 AND tr.type = 'Debit' THEN
            CONCAT(
              'TRANSFER FROM APP TO ID',
              CASE
                WHEN ds.site_name IS NOT NULL AND ds.site_name != ''
                  THEN CONCAT('(', ds.site_name, ')')
                ELSE ''
              END
            )
          WHEN tr.transfer_by = 3 AND tr.type = 'Credit' THEN
            CONCAT(
              'TRANSFER FROM ID TO APP',
              CASE
                WHEN ds.site_name IS NOT NULL AND ds.site_name != ''
                  THEN CONCAT('(', ds.site_name, ')')
                ELSE ''
              END
            )
          ELSE wd.reasons
        END
      `;
      const screenshotExpr = `
        CASE
          WHEN NULLIF(dl.deposit_screenshot, '') IS NOT NULL THEN CONCAT('add_wd_screenshots/', dl.deposit_screenshot)
          WHEN NULLIF(wd2.screen_short, '') IS NOT NULL THEN CONCAT('transaction/', wd2.screen_short)
          ELSE NULL
        END
      `;

      let whereCondition = ` WHERE 1=1 `;
      const values = [];

      // ======================================
      // USER FILTER
      // ======================================

      if (userId) {

        whereCondition += `
          AND tr.user_id = ?
        `;

        values.push(userId);
      }

      // ======================================
      // SORT BY FILTER
      // ======================================

      if (sortBy) {
        whereCondition += ` AND tr.t_status = ? `;
        values.push(sortBy);
      }

      const istDateExpr = `DATE(tr.transaction_date)`;

      if (date) {
        whereCondition += ` AND ${istDateExpr} = ? `;
        values.push(date);
      } else if (fromDate && toDate) {
        whereCondition += ` AND ${istDateExpr} BETWEEN ? AND ? `;
        values.push(fromDate, toDate);
      }

      // ======================================
      // SEARCH FILTER — matches EVERY source the frontend Match cell
      // renders from (see wallet-report-table.tsx :: match_name column):
      //
      //   1. "Coin Flip"                    — when this row is a coinflip
      //                                       transaction (cm.id matches
      //                                       tr.match_id)
      //   2. m.match_name                   — regular upcoming match
      //   3. cm.match_name                  — coinflip match name
      //   4. <transferReasonExpr>           — deposit/withdrawal reason or
      //                                       generated "TRANSFER FROM..."
      //                                       string with site name
      //   5. "FAST WITHDRAWAL CHARGE"       — literal when
      //                                       tr.charge_amt_cut = 1
      //   6. "N/A"                          — fallback literal
      //   + decorators appended by the cell:
      //     - transfer badge ("20wicket" / "Wildasia" / "Other") by transfer_by
      //     - "(match_username - site_name)" suffix for transfer_by = 3
      //
      // Strategy: reproduce the cell's fallback chain via a CASE that
      // returns the primary visible text, LIKE against that; then OR
      // against the badge/username/site so those substrings are searchable
      // too. Users can type any text they see in the Match column and
      // matching rows come back.
      // ======================================

      if (search) {
        const like = `%${search}%`;
        const matchCellExpr = `
          CASE
            WHEN cm.id IS NOT NULL AND tr.match_id = cm.id THEN 'Coin Flip'
            WHEN COALESCE(m.match_name, cm.match_name, ${transferReasonExpr}) IS NOT NULL
              AND COALESCE(m.match_name, cm.match_name, ${transferReasonExpr}) != ''
              THEN COALESCE(m.match_name, cm.match_name, ${transferReasonExpr})
            WHEN tr.charge_amt_cut = 1 THEN 'FAST WITHDRAWAL CHARGE'
            ELSE 'N/A'
          END
        `;
        const transferBadgeExpr = `
          CASE
            WHEN tr.transfer_by = 1 THEN '20wicket'
            WHEN tr.transfer_by = 2 THEN 'Wildasia'
            WHEN tr.transfer_by = 3 THEN 'Other'
            ELSE NULL
          END
        `;
        whereCondition += ` AND (
            ${matchCellExpr} LIKE ?
            OR ${transferBadgeExpr} LIKE ?
            OR umi.match_username LIKE ?
            OR ds.site_name LIKE ?
        ) `;
        values.push(like, like, like, like);
      }

      // Extra JOINs needed only when the search clause is active — keeps
      // count/total queries as fast as before when there's no search.
      //   m / cm    — regular + coinflip match names, coinflip detection
      //   wd        — reasons (for transferReasonExpr fallback)
      //   trf       — join anchor for umi + ds
      //   umi       — match_username suffix
      //   ds        — site_name suffix + transferReasonExpr site name
      const searchJoins = search
        ? `
            LEFT JOIN tbl_upcoming_match m ON m.id = tr.match_id
            LEFT JOIN tbl_upcoming_match_coinflip cm ON cm.id = tr.match_id
            LEFT JOIN tbl_with_dep wd ON wd.tid = tr.d_w_id
            LEFT JOIN tbl_transfer_requests trf ON trf.trans_id = tr.trans_id
            LEFT JOIN tbl_user_match_ids umi ON umi.id = (SELECT u2.id FROM tbl_user_match_ids u2 WHERE u2.user_id = trf.user_id AND u2.site_id = trf.site_id ORDER BY (u2.match_id_req_id <=> trf.match_id_req_id) DESC, u2.id DESC LIMIT 1)
            LEFT JOIN tbl_demo_sites ds ON ds.id = trf.site_id
        `
        : '';

      // ======================================
      // TOTAL RECORD QUERY
      // ======================================

      // handle dataType (current | archive | all) for counts and totals
      let countQuery = "";
      if (dataType === "all") {
        countQuery = `
          SELECT COUNT(*) AS totalRecords
          FROM (
            SELECT * FROM tbl_transaction_history
            UNION ALL
            SELECT * FROM tbl_archive_trans_his
          ) AS tr
          LEFT JOIN tbl_registration u ON u.id = tr.user_id
          ${searchJoins}
          ${whereCondition}
        `;
      } else {
        const tableName = dataType === "archive" ? "tbl_archive_trans_his" : "tbl_transaction_history";
        countQuery = `
          SELECT COUNT(*) AS totalRecords
          FROM ${tableName} tr
          LEFT JOIN tbl_registration u ON u.id = tr.user_id
          ${searchJoins}
          ${whereCondition}
        `;
      }

      if (search) {
        console.log('[wallet-search-debug] search term:', JSON.stringify(search));
        console.log('[wallet-search-debug] countQuery:', countQuery);
        console.log('[wallet-search-debug] values:', JSON.stringify(values));
      }

      const [totalRecordRows] = await db.query(countQuery, values);
      const totalRecords = totalRecordRows[0].totalRecords || 0;

      if (search) {
        console.log('[wallet-search-debug] totalRecords from count query:', totalRecords);
      }
      let finalTotalRecords = totalRecords;
      let maxRecords = null;
      if (recordType === "200") maxRecords = 200;
      else if (recordType === "1000") maxRecords = 1000;
      if (maxRecords) finalTotalRecords = Math.min(finalTotalRecords, maxRecords);

      // ======================================
      // TOTAL AMOUNT QUERY
      // ======================================

      // total amount query (respect dataType)
      let totalAmountQuery = "";
      if (dataType === "all") {
        totalAmountQuery = `
          SELECT
            SUM(totalAmount) AS totalAmount,
            SUM(totalCredited) AS totalCredited,
            SUM(totalDebited) AS totalDebited
          FROM (
            SELECT SUM(tr.total_amount) AS totalAmount, SUM(tr.credit_amount) AS totalCredited, SUM(tr.debit_amount) AS totalDebited
            FROM tbl_transaction_history tr
            LEFT JOIN tbl_registration u ON u.id = tr.user_id
            ${searchJoins}
            ${whereCondition}
            UNION ALL
            SELECT SUM(tr.total_amount) AS totalAmount, SUM(tr.credit_amount) AS totalCredited, SUM(tr.debit_amount) AS totalDebited
            FROM tbl_archive_trans_his tr
            LEFT JOIN tbl_registration u ON u.id = tr.user_id
            ${searchJoins}
            ${whereCondition}
          ) AS wallet_totals
        `;
      } else {
        const tableName = dataType === "archive" ? "tbl_archive_trans_his" : "tbl_transaction_history";
        totalAmountQuery = `
          SELECT
            SUM(tr.total_amount) AS totalAmount,
            SUM(tr.credit_amount) AS totalCredited,
            SUM(tr.debit_amount) AS totalDebited
          FROM ${tableName} tr
          LEFT JOIN tbl_registration u ON u.id = tr.user_id
          ${searchJoins}
          ${whereCondition}
        `;
      }

      const [totalAmountRows] = await db.query(totalAmountQuery, values);

      // ======================================
      // MAIN LISTING QUERY
      // ======================================


      // listing query — apply dataType and recordType caps
      let listingQuery = "";
      if (dataType === "all") {
        listingQuery = `
          SELECT
            tr.bet_id,
            COALESCE(
              NULLIF(tr.win_id, 0),
              wr.wid,
              (
                SELECT w.wid
                FROM tbl_winner w
                WHERE w.match_id = tr.match_id
                  AND w.archive = '0'
                ORDER BY w.wid DESC
                LIMIT 1
              )
            ) AS win_id,
            wr.wid AS winId,
            CASE
              WHEN EXISTS (
                SELECT 1
                FROM tbl_winner w
                WHERE w.match_id = tr.match_id
                  AND w.archive = '0'
              ) THEN 1
              ELSE 0
            END AS winner_announced,
            tr.trans_id,
            tr.user_id,
            tr.match_id,
            tr.credit_amount,
            tr.debit_amount,
            tr.total_amount,
            tr.type,
            tr.t_status,
            b.status AS bet_status,
            b.bet_date AS bet_date,
            tr.transaction_date,
            u.first_name,
            u.last_name,
            u.phone,
            admin.name AS admin_name,
            COALESCE(m.match_name, cm.match_name, ${transferReasonExpr}) AS match_name,
            ${transferReasonExpr} AS reason,
            ${screenshotExpr} AS screenshot,
            COALESCE(m.match_time, cm.match_time) AS match_time,
            COALESCE(m.match_date, cm.match_date) AS match_date,
            COALESCE(m.win_ratio, cm.win_ratio) AS win_ratio,
            COALESCE(m.isLive, cm.isLive) AS isLive,
            COALESCE(m.status, cm.status) AS match_status,
            COALESCE(m.cancel, cm.cancel) AS match_cancel,
            cm.id AS coin_match_id,
            tr.charge_amt_cut,
            tr.transfer_by,
            umi.match_username,
            ds.site_name
          FROM (
            SELECT * FROM tbl_transaction_history
            UNION ALL
            SELECT * FROM tbl_archive_trans_his
          ) AS tr
          LEFT JOIN tbl_registration u ON u.id = tr.user_id
          LEFT JOIN tbl_admin admin ON admin.id = tr.userBy
          LEFT JOIN tbl_upcoming_match m ON m.id = tr.match_id
          LEFT JOIN tbl_upcoming_match_coinflip cm ON cm.id = tr.match_id
          LEFT JOIN tbl_winner wr ON wr.match_id = tr.match_id
          LEFT JOIN tbl_with_dep wd ON wd.tid = tr.d_w_id
          LEFT JOIN tbl_deposit_list dl ON dl.id = tr.transaction_pk
          LEFT JOIN tbl_withdrawal wd2 ON wd2.id = tr.withdrawal_id
          LEFT JOIN tbl_bet b ON b.bet_id = tr.bet_id
          LEFT JOIN tbl_transfer_requests trf ON trf.trans_id = tr.trans_id
          LEFT JOIN tbl_user_match_ids umi ON umi.id = (SELECT u2.id FROM tbl_user_match_ids u2 WHERE u2.user_id = trf.user_id AND u2.site_id = trf.site_id ORDER BY (u2.match_id_req_id <=> trf.match_id_req_id) DESC, u2.id DESC LIMIT 1)
          LEFT JOIN tbl_demo_sites ds ON ds.id = trf.site_id
          ${whereCondition}
          ORDER BY tr.trans_id DESC
          LIMIT ?
          OFFSET ?
        `;
      } else {
        const tableName = dataType === "archive" ? "tbl_archive_trans_his" : "tbl_transaction_history";
        listingQuery = `
          SELECT
            tr.bet_id,
            COALESCE(
              NULLIF(tr.win_id, 0),
              wr.wid,
              (
                SELECT w.wid
                FROM tbl_winner w
                WHERE w.match_id = tr.match_id
                  AND w.archive = '0'
                ORDER BY w.wid DESC
                LIMIT 1
              )
            ) AS win_id,
            wr.wid AS winId,
            CASE
              WHEN EXISTS (
                SELECT 1
                FROM tbl_winner w
                WHERE w.match_id = tr.match_id
                  AND w.archive = '0'
              ) THEN 1
              ELSE 0
            END AS winner_announced,
            tr.trans_id,
            tr.user_id,
            tr.match_id,
            tr.credit_amount,
            tr.debit_amount,
            tr.total_amount,
            tr.type,
            tr.t_status,
            b.status AS bet_status,
            b.bet_date AS bet_date,
            tr.transaction_date,
            u.first_name,
            u.last_name,
            u.phone,
            admin.name AS admin_name,
            COALESCE(m.match_name, cm.match_name, ${transferReasonExpr}) AS match_name,
            ${transferReasonExpr} AS reason,
            ${screenshotExpr} AS screenshot,
            COALESCE(m.match_time, cm.match_time) AS match_time,
            COALESCE(m.match_date, cm.match_date) AS match_date,
            COALESCE(m.win_ratio, cm.win_ratio) AS win_ratio,
            COALESCE(m.isLive, cm.isLive) AS isLive,
            COALESCE(m.status, cm.status) AS match_status,
            COALESCE(m.cancel, cm.cancel) AS match_cancel,
            cm.id AS coin_match_id,
            tr.charge_amt_cut,
            tr.transfer_by,
            umi.match_username,
            ds.site_name
          FROM ${tableName} tr
          LEFT JOIN tbl_registration u ON u.id = tr.user_id
          LEFT JOIN tbl_upcoming_match m ON m.id = tr.match_id
          LEFT JOIN tbl_upcoming_match_coinflip cm ON cm.id = tr.match_id
          LEFT JOIN tbl_winner wr ON wr.match_id = tr.match_id
          LEFT JOIN tbl_admin admin ON admin.id = tr.userBy
          LEFT JOIN tbl_with_dep wd ON wd.tid = tr.d_w_id
          LEFT JOIN tbl_deposit_list dl ON dl.id = tr.transaction_pk
          LEFT JOIN tbl_withdrawal wd2 ON wd2.id = tr.withdrawal_id
          LEFT JOIN tbl_bet b ON b.bet_id = tr.bet_id
          LEFT JOIN tbl_transfer_requests trf ON trf.trans_id = tr.trans_id
          LEFT JOIN tbl_user_match_ids umi ON umi.id = (SELECT u2.id FROM tbl_user_match_ids u2 WHERE u2.user_id = trf.user_id AND u2.site_id = trf.site_id ORDER BY (u2.match_id_req_id <=> trf.match_id_req_id) DESC, u2.id DESC LIMIT 1)
          LEFT JOIN tbl_demo_sites ds ON ds.id = trf.site_id
          ${whereCondition}
          ORDER BY tr.trans_id DESC
          LIMIT ?
          OFFSET ?
        `;
      }

      // compute effective pagination limits based on recordType cap
      const maxRec = recordType === "200" ? 200 : recordType === "1000" ? 1000 : null;
      const effectiveTotal = maxRec ? Math.min(totalRecords, maxRec) : totalRecords;
      if (offset >= effectiveTotal) {
        return {
          data: [],
          totals: totalAmountRows[0] || { totalAmount: 0, totalCredited: 0, totalDebited: 0 },
          pagination: {
            currentPage,
            perPage,
            totalRecords: effectiveTotal,
            totalPages: Math.ceil(effectiveTotal / perPage),
          },
        };
      }

      const fetchLimit = Math.min(perPage, effectiveTotal - offset);

      const [listingRows] = await db.query(listingQuery, [...values, fetchLimit, offset]);

      return {
        data: listingRows,
        totals: totalAmountRows[0] || { totalAmount: 0, totalCredited: 0, totalDebited: 0 },
            pagination: {
                currentPage,
                perPage,
                totalRecords: effectiveTotal,
                totalPages: Math.ceil(effectiveTotal / perPage),
            },
      };

    } catch (error) {

      console.log(
        "Wallet Report Filter Listing Model Error =>",
        error
      );

      throw error;
    }
  }
}

module.exports = new WalletReportModel();
