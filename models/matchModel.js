// models/matchModel.js

const pool = require("../config/database");

class MatchModel {
// async getAllMatches(search) {
//   let query = `
//     SELECT id, team_name
//     FROM tbl_team
//     WHERE status = 1 
//     AND (archive = 0 OR archive = '0' OR archive IS NULL)
//   `;

//   const params = [];

//   if (search) {
//     query += ` AND team_name LIKE ?`;
//     params.push(`%${search}%`);
//   }

//   query += ` ORDER BY team_name ASC`;

//   const [rows] = await pool.execute(query, params);
//   return rows;
// }

async getAllMatches(search) {
  let query = `
    SELECT id, team_name, team_logo
    FROM tbl_team
    WHERE status = 1 
    AND (archive = 0 OR archive = '0' OR archive IS NULL)
  `;

  const params = [];

  if (search) {
    query += ` AND team_name LIKE ?`;

    params.push(`%${search}%`);

    query += `
      ORDER BY 
        CASE 
          WHEN LOWER(team_name) = LOWER(?) THEN 1
          WHEN LOWER(team_name) LIKE LOWER(?) THEN 2
          WHEN LOWER(team_name) LIKE LOWER(?) THEN 3
          WHEN LOWER(team_name) LIKE LOWER(?) THEN 4
          ELSE 5
        END ASC,
        CHAR_LENGTH(team_name) ASC,
        team_name ASC
    `;

    params.push(search, `${search} %`, `${search}%`, `% ${search}%`);
  } else {
    query += ` ORDER BY team_name ASC`;
  }

  const [rows] = await pool.execute(query, params);
  return rows;
}

  async changeStatus(id) {
  const query = `
    UPDATE tbl_team
    SET status = CASE 
        WHEN status = 1 THEN 0
        ELSE 1
    END
    WHERE id = ?
  `;

  const [result] = await pool.execute(query, [id]);
  return result;
}

// async getTeamListing({ search = "", page = 1, limit = 30, status = "" }) {

//   const offset = (page - 1) * limit;

//   let query = `
//     SELECT 
//       t.id,
//       t.team_name,
//       t.team_logo,
//       t.status,
//       t.archive,
//       t.userBy,
//       a.name AS added_by

//     FROM tbl_team t

//     LEFT JOIN tbl_admin a 
//       ON t.userBy = a.id

//     WHERE 1=1
//   `;

//   const params = [];

//   // Search
//   if (search) {
//     query += ` AND t.team_name LIKE ?`;
//     params.push(`%${search}%`);
//   }

//   // Status filter
//   if (status) {
//     const statusArray = status.split(',');

//     query += ` AND t.status IN (${statusArray.map(() => '?').join(',')})`;

//     params.push(...statusArray);
//   }

//   query += ` ORDER BY t.id DESC LIMIT ? OFFSET ?`;

//   params.push(Number(limit), Number(offset));

//   const [rows] = await pool.execute(query, params);

//   // Total Count
//   let countQuery = `
//     SELECT COUNT(*) as total
//     FROM tbl_team t
//     WHERE 1=1
//   `;

//   const countParams = [];

//   if (search) {
//     countQuery += ` AND t.team_name LIKE ?`;
//     countParams.push(`%${search}%`);
//   }

//   if (status) {
//     const statusArray = status.split(',');

//     countQuery += ` AND t.status IN (${statusArray.map(() => '?').join(',')})`;

//     countParams.push(...statusArray);
//   }

//   const [[{ total }]] = await pool.execute(countQuery, countParams);

//   return { rows, total };
// }


async getTeamListing({ search = "", page = 1, limit = 30, status = "" }) {

  const offset = (page - 1) * limit;

  let query = `
    SELECT 
      t.id,
      t.team_name,
      t.team_logo,
      t.status,
      t.archive,
      t.userBy,
      CASE
        WHEN t.playcode_team_id IS NOT NULL
          OR EXISTS (
            SELECT 1
            FROM tbl_playcode_sync_map sync_map
            WHERE sync_map.entity_type = 'team'
              AND sync_map.gaming_helper_id = t.id
          ) THEN 'Playcode'
        ELSE COALESCE(a.name, 'Unknown')
      END AS added_by

    FROM tbl_team t

    LEFT JOIN tbl_admin a 
      ON t.userBy = a.id

    WHERE 1=1
    AND (t.archive = 0 OR t.archive = '0' OR t.archive IS NULL)
  `;

  const params = [];

  // Search
  if (search) {
    query += ` AND t.team_name LIKE ?`;
    params.push(`%${search}%`);
  }

  // Status filter
  if (status) {
    const statusArray = status.split(',');

    query += ` AND t.status IN (${statusArray.map(() => '?').join(',')})`;

    params.push(...statusArray);
  }

  if (search) {
    query += ` ORDER BY 
      CASE 
        WHEN LOWER(t.team_name) = LOWER(?) THEN 1
        WHEN LOWER(t.team_name) LIKE LOWER(?) THEN 2
        WHEN LOWER(t.team_name) LIKE LOWER(?) THEN 3
        WHEN LOWER(t.team_name) LIKE LOWER(?) THEN 4
        ELSE 5
      END ASC,
      CHAR_LENGTH(t.team_name) ASC,
      t.team_name ASC,
      t.id DESC
    LIMIT ? OFFSET ?`;

    params.push(
      search,
      `${search} %`,
      `${search}%`,
      `% ${search}%`,
      Number(limit),
      Number(offset)
    );
  } else {
    query += ` ORDER BY t.id DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));
  }

  const [rows] = await pool.execute(query, params);

  // Total Count
  let countQuery = `
    SELECT COUNT(*) as total
    FROM tbl_team t
    WHERE 1=1
   AND (t.archive = 0 OR t.archive = '0' OR t.archive IS NULL)
  `;

  const countParams = [];

  if (search) {
    countQuery += ` AND t.team_name LIKE ?`;
    countParams.push(`%${search}%`);
  }

  if (status) {
    const statusArray = status.split(',');

    countQuery += ` AND t.status IN (${statusArray.map(() => '?').join(',')})`;

    countParams.push(...statusArray);
  }

  const [[{ total }]] = await pool.execute(countQuery, countParams);

  return { rows, total };
}


async deleteTeam(id) {
  const query = `
    UPDATE tbl_team
    SET archive = 1
    WHERE id = ?
  `;

  const [result] = await pool.execute(query, [id]);
  return result;
}

async archiveTeam(id) {
  const query = `
    UPDATE tbl_team
    SET archive = CASE
      WHEN TRIM(COALESCE(archive, '0')) = '1' THEN '0'
      ELSE '1'
    END
    WHERE id = ?
  `;

  const [result] = await pool.execute(query, [id]);
  return result;
}

}

module.exports = new MatchModel();
