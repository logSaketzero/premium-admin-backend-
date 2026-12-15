const db = require("../config/database");
const AppError = require("../errors/AppError");
const { getISTTime } = require("../utils/timeHelper");
const { USER_TABLES, REFERENCE_TABLES, PROFILE_TABLE, paramsFor } = require("../premiumMove/tables");
const { createDigest, columnsOf, rowsByIds, tableDigest } = require("../premiumMove/digest");

// Premium's own rows start here (see the migration); a Gaming Helper row never has an id this high.
const FIRST_OWN_ID = 1000000000;

const OWN_TABLES = [PROFILE_TABLE, ...USER_TABLES];
const TABLES = new Map([...OWN_TABLES, ...REFERENCE_TABLES].map((table) => [table.name, table]));

// Everything below runs on one connection inside a transaction. Old rows hold values like '0000-00-00' that the
// normal mode refuses; the comparison afterwards shows any value that was not stored exactly.
async function transaction(work) {
  const conn = await db.getConnection();
  let broken = false;
  try {
    const [[{ mode }]] = await conn.query("SELECT @@SESSION.sql_mode AS mode");
    await conn.query("SET SESSION sql_mode = 'NO_AUTO_VALUE_ON_ZERO'");
    try {
      await conn.beginTransaction();
      const result = await work(conn);
      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      await conn.query("SET SESSION sql_mode = ?", [mode]);
    }
  } catch (error) {
    broken = !(error instanceof AppError) && !error.sqlState;
    throw error;
  } finally {
    if (broken) conn.destroy();
    else conn.release();
  }
}

const lockMember = async (conn, userId) => {
  const [[member]] = await conn.query("SELECT * FROM tbl_premium_member WHERE user_id = ? FOR UPDATE", [userId]);
  return member || null;
};

// Every write needs this exact attempt to be open: nothing can change a member after activation.
async function requireReceiving(conn, { userId, moveId }) {
  const member = await lockMember(conn, userId);
  if (!member || member.status !== "receiving" || member.move_id !== moveId) {
    throw new AppError("This move is not open.", 409);
  }
}

// Children first: some tables are found through the user's bets, deposits or withdrawals.
async function wipe(conn, userId) {
  for (const table of [...OWN_TABLES].reverse()) {
    await conn.query(`DELETE FROM \`${table.name}\` WHERE ${table.where}`, paramsFor(table, userId));
  }
}

const begin = ({ userId, moveId, previousCategory, markedBy = null }) =>
  transaction(async (conn) => {
    const member = await lockMember(conn, userId);
    if (member && member.status === "active") {
      if (member.move_id !== moveId) throw new AppError("This user is already active in Premium.", 409);
      return { alreadyActive: true, rows: member.rows_moved, files: member.files_moved, missing: member.files_missing };
    }
    if (!member) {
      const [[existing]] = await conn.query("SELECT id FROM tbl_registration WHERE id = ?", [userId]);
      if (existing) throw new AppError("Premium already has a different user with this ID.", 409);
    }
    await wipe(conn, userId);
    await conn.query(
      `INSERT INTO tbl_premium_member (user_id, move_id, status, previous_category, marked_by, started_at)
       VALUES (?, ?, 'receiving', ?, ?, ?)
       ON DUPLICATE KEY UPDATE move_id = VALUES(move_id), status = 'receiving',
         previous_category = VALUES(previous_category), marked_by = VALUES(marked_by), started_at = VALUES(started_at)`,
      [userId, moveId, previousCategory, markedBy, getISTTime()]
    );
    return { alreadyActive: false };
  });

// Both servers must have the same columns: a column missing here would silently lose data.
async function checkColumns(conn, table, columns) {
  const own = await columnsOf(conn, table.name);
  if (JSON.stringify(own) !== JSON.stringify(columns)) {
    const differs = [...own.filter((c) => !columns.includes(c)), ...columns.filter((c) => !own.includes(c))];
    throw new AppError(`${table.name} is not the same in both databases (${differs.join(", ")}).`, 409);
  }
}

const saveRows = ({ userId, moveId, table: tableName, columns, rows }) =>
  transaction(async (conn) => {
    await requireReceiving(conn, { userId, moveId });
    const table = TABLES.get(tableName);
    if (!table) throw new AppError("This table is not part of a move.", 400);
    await checkColumns(conn, table, columns);

    for (const row of rows) {
      if (table.owner && Number(row[table.owner]) !== userId) throw new AppError("A row belongs to another user.", 400);
      if (table.pk !== "user_id" && !(Number(row[table.pk]) > 0 && Number(row[table.pk]) < FIRST_OWN_ID)) {
        throw new AppError(`${table.name}: ID ${row[table.pk]} is outside the Gaming Helper range.`, 409);
      }
    }
    if (table === PROFILE_TABLE) {
      const [[samePhone]] = await conn.query("SELECT id FROM tbl_registration WHERE phone = ? AND id <> ? LIMIT 1", [rows[0].phone, userId]);
      if (samePhone) throw new AppError("Another Premium user already has this phone number.", 409);
      const [[twin]] = await conn.query("SELECT 1 AS yes FROM tbl_registration WHERE id = ?", [userId]);
      if (twin) throw new AppError("The profile was already received.", 409);
    }

    const values = rows.map((row) => columns.map((c) => (table.set && c in table.set ? table.set[c] : row[c] ?? null)));
    const list = columns.map((c) => `\`${c}\``).join(", ");
    const shared = REFERENCE_TABLES.includes(table);
    // The user's own rows are a plain insert: an id that is already taken stops the move instead of overwriting.
    const verb = table.keepExisting ? "INSERT IGNORE" : "INSERT";
    const refresh = shared && !table.keepExisting
      ? ` ON DUPLICATE KEY UPDATE ${columns.map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(", ")}`
      : "";
    try {
      await conn.query(`${verb} INTO \`${table.name}\` (${list}) VALUES ?${refresh}`, [values]);
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") throw new AppError(`${table.name}: ${error.sqlMessage}`, 409);
      throw error;
    }

    const digest = createDigest(columns);
    digest.add(await rowsByIds(conn, table, columns, rows.map((row) => row[table.pk])));
    return digest.result();
  });

const verifyTable = ({ userId, moveId, table: tableName, columns }) =>
  transaction(async (conn) => {
    await requireReceiving(conn, { userId, moveId });
    const table = OWN_TABLES.find((t) => t.name === tableName);
    if (!table) throw new AppError("This table is not part of a move.", 400);
    await checkColumns(conn, table, columns);
    return tableDigest(conn, table, columns, paramsFor(table, userId));
  });

const activate = ({ userId, moveId, totals }) =>
  transaction(async (conn) => {
    const member = await lockMember(conn, userId);
    if (member && member.status === "active" && member.move_id === moveId) return;
    await requireReceiving(conn, { userId, moveId });
    await conn.query(
      `UPDATE tbl_premium_member SET status = 'active', activated_at = ?, rows_moved = ?, files_moved = ?, files_missing = ?
       WHERE user_id = ?`,
      [getISTTime(), totals.rows, totals.files, totals.missing, userId]
    );
    // Premium log: when he joined and which Gaming Helper admin marked him.
    const [[row]] = await conn.query("SELECT previous_category, marked_by FROM tbl_premium_member WHERE user_id = ?", [userId]);
    await conn.query(
      `INSERT INTO tbl_premium_level_log (user_id, action, from_level, to_level, admin_id, admin_name, note, created_at)
       VALUES (?, 'joined', 'premium', 'premium', NULL, ?, ?, ?)`,
      [userId, row.marked_by ? `${row.marked_by} (Gaming Helper)` : null,
        `Moved from Gaming Helper${row.previous_category ? ` (was ${row.previous_category})` : ""}`, getISTTime()]
    );
  });

// Drops a half copy and closes the attempt, or says that the user is already active.
const abort = ({ userId, moveId }) =>
  transaction(async (conn) => {
    const member = await lockMember(conn, userId);
    if (member && member.status === "active") return { active: true };
    if (member && member.move_id === moveId) {
      await wipe(conn, userId);
      await conn.query("UPDATE tbl_premium_member SET status = 'aborted' WHERE user_id = ?", [userId]);
    }
    return { active: false };
  });

const assertReceiving = (ids) => transaction((conn) => requireReceiving(conn, ids));

module.exports = { begin, saveRows, verifyTable, activate, abort, assertReceiving };
