const db = require("../config/database");

// Phone-number search ranking (users dropdown).
// Admins normally only see -- and so only type -- the last digits of a phone
// number, so a numeric search is ranked by the longest run of ending digits
// the number shares with what was typed: searching 4749 lists numbers ending
// 4749 first, then ...749, then ...49, then ...9, then everything else.
// Only the last MAX_RANKED_SUFFIX_DIGITS digits of the input are considered.
const MAX_RANKED_SUFFIX_DIGITS = 12;
// For short digit searches (a few ending digits) numbers that only share the
// ending digits -- not the whole input -- are also listed, below the closer
// matches. Longer inputs (e.g. a full number) keep the plain substring match
// so one exact hit isn't followed by thousands of unrelated numbers.
const MAX_SUFFIX_BROADENING_DIGITS = 4;
// A phone search is digits (with phone punctuation / spaces), optionally
// preceded by mask characters: admins see numbers masked as XXXXXX4749 and
// type or paste exactly that, so the leading X / * / bullets are ignored and
// only the digits are searched.
const PHONE_SEARCH_PATTERN = /^[x*•●]*[\s\-+()]*\d[\d\s\-+()]*$/i;

class CommonModel {
  // status 1 = active user, status 0 = blocked user. Search filters list both,
  // so an admin can look up a blocked user's records; pickers that act on a
  // user (credit a wallet, add to a coin flip list) pass activeOnly to keep
  // blocked users out.
  async fetchUsersDropdown({
    search,
    limit,
    offset,
    activeOnly = false,
  }) {
    try {
      let whereCondition = activeOnly
        ? " WHERE status = 1 "
        : " WHERE status IN (0, 1) ";
      const values = [];
      let rankOrder = "";
      const rankValues = [];

      if (search) {
        // A search made only of digits (and phone punctuation / spaces,
        // optionally behind a mask like XXXXXX) is a phone search; anything
        // containing other letters is a name search and is left exactly as
        // before.
        const searchDigits = PHONE_SEARCH_PATTERN.test(search)
          ? search.replace(/\D/g, "")
          : "";
        const phoneNeedle = searchDigits || search;

        const conditions = [
          "first_name LIKE ?",
          "last_name LIKE ?",
          `CONCAT(
              IFNULL(first_name, ''),
              ' ',
              IFNULL(last_name, '')
            ) LIKE ?`,
          "phone LIKE ?",
        ];

        values.push(
          `%${search}%`,
          `%${search}%`,
          `%${search}%`,
          `%${phoneNeedle}%`
        );

        if (
          searchDigits.length >= 2 &&
          searchDigits.length <= MAX_SUFFIX_BROADENING_DIGITS
        ) {
          conditions.push("RIGHT(phone, 1) = ?");
          values.push(searchDigits.slice(-1));
        }

        whereCondition += ` AND (${conditions.join(" OR ")}) `;

        if (searchDigits) {
          const rankedDigits = searchDigits.slice(-MAX_RANKED_SUFFIX_DIGITS);
          const branches = [];

          for (let length = rankedDigits.length; length >= 1; length--) {
            branches.push(`WHEN RIGHT(phone, ${length}) = ? THEN ${length}`);
            rankValues.push(rankedDigits.slice(-length));
          }

          rankOrder = `CASE ${branches.join(" ")} ELSE 0 END DESC, `;
        }
      }

      const dataQuery = `
        SELECT
          id,
          TRIM(
            CONCAT(
              IFNULL(first_name, ''),
              ' ',
              IFNULL(last_name, '')
            )
          ) AS name,
          phone,
          referral_code

        FROM tbl_registration

        ${whereCondition}

        ORDER BY ${rankOrder}first_name ASC, last_name ASC, id ASC

        LIMIT ?
        OFFSET ?
      `;

      const countQuery = `
        SELECT COUNT(*) AS total

        FROM tbl_registration

        ${whereCondition}
      `;

      const [rows] =
        await db.execute(dataQuery, [...values, ...rankValues, limit, offset]);

      const [countRows] =
        await db.execute(countQuery, values);

      return {
        rows,
        total: countRows[0].total,
      };
    } catch (error) {
      console.log("Common Users Dropdown Model Error =>", error);
      throw error;
    }
  }

  async fetchAdminsDropdown() {
    try {
      const [rows] = await db.execute(
        `SELECT id, IFNULL(name, user_name) AS name
         FROM tbl_admin
         ORDER BY name ASC`
      );
      return rows;
    } catch (error) {
      console.log('Common Admins Dropdown Model Error =>', error);
      throw error;
    }
  }

async fetchMatchesDropdown({ query }) {
    try {
        const [rows] = await db.query(
            `SELECT id, match_name
             FROM tbl_upcoming_match
             WHERE match_name LIKE ?
             ORDER BY match_name ASC
             LIMIT 10`,
            [`%${query}%`]
        );

        return rows;
    } catch (error) {
        console.log("Common Matches Dropdown Model Error =>", error);
        throw error;
    }
}

  async getActiveAdmins() {
    try {
      const query = `
        SELECT id, user_name
        FROM tbl_admin
        WHERE status = 1
        ORDER BY user_name ASC
      `;

      const [rows] = await db.execute(query);
      return rows;
    } catch (error) {
      console.log("Common Get Active Admins Model Error =>", error);
      throw error;
    }
  }

  async getDistinctBankNames() {
    try {
      const query = `
        SELECT DISTINCT bank_name
        FROM tbl_admin_bank_accounts
        WHERE bank_name IS NOT NULL AND bank_name != ''
        ORDER BY bank_name ASC
      `;

      const [rows] = await db.execute(query);
      return rows;
    } catch (error) {
      console.log("Common Get Distinct Bank Names Model Error =>", error);
      throw error;
    }
  }
}

module.exports = new CommonModel();
