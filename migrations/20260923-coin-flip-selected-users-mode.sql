-- Coin Flip Selected Users — two independent forced-loss modes.
--
-- Existing behavior ("lose up to 8 games") is preserved unchanged as
-- mode = 'lose_8_games'. New mode 'lose_until_zero' keeps forcing losses
-- until the user's wallet+bonus balance reaches 0, or drops below the
-- current minimum bet amount (checked in application code at settlement
-- time, in GamingBackend/services/coinFlipService.js).
--
-- Idempotency:
--   - ALTER TABLE ADD COLUMN is NOT idempotent on this MariaDB version.
--     If re-running, drop the two ALTERs first or check information_schema.
--   - INSERT INTO tbl_permission uses a NOT EXISTS guard, safe to re-run.
--     (Not needed here — see note below — kept for symmetry with other
--     migrations in this repo.)

/* ============================================================
 * 1. mode column — all 102 existing rows (3 currently active) get
 *    backfilled to 'lose_8_games' by the DEFAULT, which is correct:
 *    every row created before this migration WAS created under the
 *    single-mode system this preserves.
 * ============================================================ */

ALTER TABLE tbl_coin_selected_users
  ADD COLUMN mode ENUM('lose_8_games','lose_until_zero') NOT NULL DEFAULT 'lose_8_games' AFTER user_id;

/* ============================================================
 * 2. Enforce "a user cannot exist in both lists at once" at the DB
 *    level, not just in application code. MariaDB unique indexes treat
 *    NULL as distinct from any other NULL, so a virtual column that's
 *    only non-NULL while is_active=1 gives an effective "unique among
 *    active rows" constraint while leaving is_active=0 (removed) rows
 *    unconstrained -- history stays intact, only current active
 *    membership is deduplicated.
 * ============================================================ */

ALTER TABLE tbl_coin_selected_users
  ADD COLUMN active_user_id INT GENERATED ALWAYS AS (CASE WHEN is_active = 1 THEN user_id ELSE NULL END) VIRTUAL,
  ADD UNIQUE KEY uq_coin_selected_active_user (active_user_id);

/* ============================================================
 * 3. Permissions -- NOT needed. Verified directly against the DB that
 *    coin_flip_select_users_access/_listing/_add-users/_remove already
 *    exist in tbl_permission (ids 112-115). The gap being closed here
 *    is that no route ever called requirePermission with them -- a
 *    code fix (routes/coinFlipSelectedUsersRouter.js), not a data one.
 *    Both new modes reuse these same 4 permissions rather than a
 *    parallel set, since the requirement is separating the UI/data by
 *    mode, not separating who is allowed to manage which mode.
 * ============================================================ */
