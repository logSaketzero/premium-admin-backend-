const db = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

/*
| Coin Flip — Selected Users model
|
| Source: CI3 Coin_match::{coin_flip_trigger_users, save_coin_flip_trigger_users,
|         rem_coin_flip_trigger_user}
| Table:  tbl_coin_selected_users
|         (id, user_id, mode, forced_loss_count, is_active, created_at,
|          removed_at, active_user_id [virtual, generated])
|
| Two independent forced-loss modes share this one table (see
| migrations/20260923-coin-flip-selected-users-mode.sql):
|   - lose_8_games:     existing behavior, unchanged. Deactivated by
|                        GamingBackend once forced_loss_count reaches 8.
|   - lose_until_zero:  deactivated by GamingBackend once the user's
|                        wallet+bonus balance is 100 or less, or drops below the
|                        current minimum bet.
| `active_user_id` is a virtual column (NULL unless is_active=1) with a
| UNIQUE index -- the DB itself now guarantees at most one active row per
| user_id, across both modes, closing the duplicate-entry race that used
| to rely solely on the app-level `WHERE NOT EXISTS` check below.
|
| Optimizations vs CI3
| --------------------
| - List was N+1: CI3 looped over rows and ran a separate registration
|   query per user. Here it's a single LEFT JOIN.
| - Add was check-then-insert with a small race window. Here it's an
|   atomic INSERT ... SELECT WHERE NOT EXISTS *plus* a DB-level unique
|   constraint as the real guarantee -- the NOT EXISTS guard just gives a
|   clean 0-affected-rows signal instead of a duplicate-key error for the
|   common (non-racing) case.
| - Remove was unconditional UPDATE. Here it requires is_active=1 so
|   double-clicks return 404 instead of silently doing nothing.
*/

class CoinFlipSelectedUsersModel {

  static async getActiveSelectedUsers(mode) {
    const params = [];
    let where = 'WHERE s.is_active = 1';
    if (mode) {
      where += ' AND s.mode = ?';
      params.push(mode);
    }

    const [rows] = await db.query(`
      SELECT
        s.id,
        s.user_id,
        s.mode,
        s.forced_loss_count,
        DATE_FORMAT(s.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,

        u.first_name,
        u.last_name,
        u.phone

      FROM tbl_coin_selected_users s
      LEFT JOIN tbl_registration u
        ON u.id = s.user_id

      ${where}
      ORDER BY s.created_at DESC
    `, params);
    return rows;
  }

  /*
  | addUser(userId, mode)
  |
  | Atomic insert -- only inserts if no active row for that user exists
  | (in EITHER mode -- a user can only ever be in one active list at a
  | time). Returns { inserted: boolean, id: number|null }
  |   inserted=true  -> new row added
  |   inserted=false -> user already active under some mode (no row inserted)
  |
  | The WHERE NOT EXISTS guard handles the common case cleanly; the
  | active_user_id unique index (migration 20260923) is the actual
  | correctness guarantee under concurrent adds -- if two requests race
  | past the NOT EXISTS check simultaneously, one INSERT wins and the
  | other throws ER_DUP_ENTRY, which the service layer catches and
  | reports as the same 409 "already present" error.
  */
  static async addUser(userId, mode) {
    const [result] = await db.query(
      `INSERT INTO tbl_coin_selected_users
         (user_id, mode, forced_loss_count, is_active, created_at)
       SELECT ?, ?, 0, 1, ?
       FROM DUAL
       WHERE NOT EXISTS (
         SELECT 1 FROM tbl_coin_selected_users
         WHERE user_id = ? AND is_active = 1
       )`,
      [userId, mode, getISTTime(), userId]
    );

    return {
      inserted: result.affectedRows > 0,
      id: result.affectedRows > 0 ? result.insertId : null,
    };
  }

  /*
  | softRemoveUser(id)
  |
  | Sets is_active = 0 and stamps removed_at. Only acts on currently-active
  | rows -- so removing an already-removed row returns 0 affected rows
  | (controller surfaces 404).
  */
  static async softRemoveUser(id) {
    const [result] = await db.query(
      `UPDATE tbl_coin_selected_users
          SET is_active = 0,
              removed_at = ?
        WHERE id = ?
          AND is_active = 1`,
      [getISTTime(), id]
    );
    return result.affectedRows > 0;
  }

  /*
  | getActiveRowForUser(userId)
  |
  | Used by switchMode to find the row to deactivate before inserting
  | the new-mode row. Returns null if the user has no active row.
  */
  static async getActiveRowForUser(userId) {
    const [rows] = await db.query(
      `SELECT id, mode FROM tbl_coin_selected_users WHERE user_id = ? AND is_active = 1`,
      [userId]
    );
    return rows[0] || null;
  }

  /*
  | switchMode(userId, newMode)
  |
  | Atomically moves a user from whichever mode they're currently active
  | under (if any) into newMode, on a fresh row with forced_loss_count
  | reset to 0. Runs in one transaction so the old row is never left
  | active alongside the new one, and a crash mid-switch can't leave the
  | user un-selected under either mode without an explicit admin action.
  |
  | forced_loss_count resets by design: the two modes have unrelated
  | stop conditions (a fixed count of 8 vs. a balance threshold), so
  | carrying a count from one mode into the other has no coherent
  | meaning. This is stated as an assumption per the task's request to
  | flag ambiguous-rule decisions explicitly.
  |
  | Returns { switched: boolean, id: number|null }.
  |   switched=false -> user had no active row to switch (caller should
  |                     fall back to a plain addUser instead)
  */
  static async switchMode(userId, newMode) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const [existingRows] = await connection.query(
        `SELECT id, mode FROM tbl_coin_selected_users
          WHERE user_id = ? AND is_active = 1
          FOR UPDATE`,
        [userId]
      );

      if (!existingRows.length) {
        await connection.rollback();
        return { switched: false, id: null };
      }

      const currentRow = existingRows[0];

      if (currentRow.mode === newMode) {
        // Already in the requested mode -- no-op, not an error.
        await connection.rollback();
        return { switched: false, id: currentRow.id };
      }

      await connection.query(
        `UPDATE tbl_coin_selected_users
            SET is_active = 0, removed_at = ?
          WHERE id = ?`,
        [getISTTime(), currentRow.id]
      );

      const [insertResult] = await connection.query(
        `INSERT INTO tbl_coin_selected_users
           (user_id, mode, forced_loss_count, is_active, created_at)
         VALUES (?, ?, 0, 1, ?)`,
        [userId, newMode, getISTTime()]
      );

      await connection.commit();
      return { switched: true, id: insertResult.insertId };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = CoinFlipSelectedUsersModel;
