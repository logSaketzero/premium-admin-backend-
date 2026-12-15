const pool = require("../config/database");

class pastMatchModel {
    static getPastMatchFilters({
        search = "",
        today = "",
        date = "",
        startDate = "",
        endDate = ""
    } = {}) {
        let whereClause = `
        WHERE m.status = 2
        AND (m.archive = 0 OR m.archive = '0' OR m.archive IS NULL)
        `;
        const params = [];

        if (search) {
          whereClause += `
          AND (
            m.match_name LIKE ?
            OR a.name LIKE ?
          )
          `;
          params.push(`%${search}%`, `%${search}%`);
        }

        if (today == "1" || today === true || today === "true") {
          whereClause += `
          AND m.match_date >= CURDATE()
          AND m.match_date < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
          `;
        }

        if (date) {
          whereClause += `
          AND m.match_date >= ?
          AND m.match_date <= ?
          `;
          params.push(`${date} 00:00:00`, `${date} 23:59:59`);
        }

        if (startDate) {
          whereClause += `
          AND m.match_date >= ?
          `;
          params.push(`${startDate} 00:00:00`);
        }

        if (endDate) {
          whereClause += `
          AND m.match_date <= ?
          `;
          params.push(`${endDate} 23:59:59`);
        }

        return { whereClause, params };
    }

    static async countPastMatches(filters = {}) {
        const { whereClause, params } = this.getPastMatchFilters(filters);
        const query = `
        SELECT COUNT(*) AS total
        FROM tbl_upcoming_match m
        LEFT JOIN tbl_admin a ON a.id = m.userBy
        ${whereClause}
        `;

        const [rows] = await pool.execute(query, params);
        return rows[0]?.total || 0;
    }

    static async getAllPastMatches({ limit, offset, ...filters }) {
        const { whereClause, params } = this.getPastMatchFilters(filters);
        const search = filters.search?.trim();

        let query = `
        SELECT
          m.id AS match_id,
          m.match_name,
          m.team_one_name AS team_one_ref,
          m.team_two_name AS team_two_ref,
          m.match_date AS date,
          m.match_time AS time,
          a.name AS added_by
        FROM tbl_upcoming_match m
        LEFT JOIN tbl_admin a ON a.id = m.userBy
        ${whereClause}
        `;

        if (search) {
          query += `
          ORDER BY 
            CASE 
              WHEN LOWER(m.match_name) = LOWER(?) THEN 1
              WHEN LOWER(m.match_name) LIKE LOWER(?) THEN 2
              WHEN LOWER(m.match_name) LIKE LOWER(?) THEN 3
              WHEN LOWER(m.match_name) LIKE LOWER(?) THEN 4
              ELSE 5
            END ASC,
            CHAR_LENGTH(m.match_name) ASC,
            m.match_name ASC,
            m.id DESC
          LIMIT ? OFFSET ?
          `;
          params.push(
            search,
            `${search} %`,
            `${search}%`,
            `% ${search}%`,
            Number(limit),
            Number(offset)
          );
        } else {
          query += `
          ORDER BY m.id DESC
          LIMIT ? OFFSET ?
          `;
          params.push(Number(limit), Number(offset));
        }

        const [rows] = await pool.execute(query, params);
        return rows;
    }

    static async resetPastMatches(id) {
        const query = `
        UPDATE tbl_upcoming_match
        SET status = 1
        WHERE id = ? AND status = 2
        `;
        const [result] = await pool.execute(query, [id]);
        return result.affectedRows > 0;
    }

    static async archivePastMatch(id) {
        const query = `
        UPDATE tbl_upcoming_match
        SET archive = 1
        WHERE id = ?
          AND status = 2
          AND (archive = 0 OR archive = '0' OR archive IS NULL)
        `;
        const [result] = await pool.execute(query, [id]);
        return result.affectedRows > 0;
    }
}

module.exports = pastMatchModel;
