const db = require("../config/database");
const {
  SNAPSHOT_TABLE,
  categoryExpression,
  neverPlayedCondition,
  validBetsSql,
} = require("../utils/trackUsersSql");

const REFRESH_LOCK_NAME = "track_users_snapshot_refresh";

class TrackUsersModel {
  // Registered / non-blocked / blocked, straight from tbl_registration (id is the primary key, so no user is
  // counted twice). Any status other than 0 or 1 is reported separately so the three cards stay honest.
  async getAccountCounts() {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(status = 1), 0) AS nonBlocked,
              COALESCE(SUM(status = 0), 0) AS blocked
         FROM tbl_registration`
    );
    const total = Number(row.total) || 0;
    const nonBlocked = Number(row.nonBlocked) || 0;
    const blocked = Number(row.blocked) || 0;
    return { total, nonBlocked, blocked, otherStatus: total - nonBlocked - blocked };
  }

  // Premium: members per level and how many of them are blocked.
  async getPremiumCounts() {
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(r.status = 0), 0) AS blocked,
              COALESCE(SUM(m.level = 'premium'), 0) AS premium,
              COALESCE(SUM(m.level = 'lite'), 0) AS lite,
              COALESCE(SUM(m.level = 'superactive'), 0) AS superactive
         FROM tbl_premium_member m
         JOIN tbl_registration r ON r.id = m.user_id
        WHERE m.status = 'active'`
    );
    return {
      total: Number(row.total) || 0,
      blocked: Number(row.blocked) || 0,
      levels: {
        premium: Number(row.premium) || 0,
        lite: Number(row.lite) || 0,
        superactive: Number(row.superactive) || 0,
      },
    };
  }

  // Users per category, using the SAME expression the Register User filter uses.
  async getCategoryCounts(bounds) {
    const expr = categoryExpression(bounds);
    const [rows] = await db.query(
      `SELECT ${expr.sql} AS category, COUNT(*) AS users
         FROM tbl_registration
        GROUP BY category`,
      expr.params
    );
    const counts = {};
    for (const row of rows) {
      if (row.category) counts[row.category] = Number(row.users) || 0;
    }
    return counts;
  }

  // Users in the separate "registered but never played" group, using the SAME condition as the list filter.
  async getNeverPlayedCount(bounds) {
    const cond = neverPlayedCondition(bounds);
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS users FROM tbl_registration WHERE ${cond.sql}`,
      cond.params
    );
    return Number(row.users) || 0;
  }

  async getSnapshotMeta() {
    const [[row]] = await db.query(
      `SELECT MAX(computed_at) AS refreshedAt, COUNT(*) AS \`rows\` FROM ${SNAPSHOT_TABLE}`
    );
    return { refreshedAt: row.refreshedAt || null, rows: Number(row.rows) || 0 };
  }

  /*
  | tbl_coin_bet has no index on bet_date, so the first coin bet of the window is found through the primary key
  | (ids grow with time): scan the newest ids only, then check that the row just before that range is older than
  | the window; if it is not, widen the range, and as a last resort scan from the start of the table.
  */
  async findCoinWindowStartId(conn, fromDateTime) {
    const [[mx]] = await conn.query("SELECT MAX(bet_id) AS maxId FROM tbl_coin_bet");
    if (mx.maxId === null || mx.maxId === undefined) return 0;
    const maxId = Number(mx.maxId);

    for (const width of [1000000, 4000000]) {
      const lower = Math.max(0, maxId - width);
      const [first] = await conn.query(
        `SELECT bet_id FROM tbl_coin_bet WHERE bet_id > ? AND bet_date >= ? ORDER BY bet_id LIMIT 1`,
        [lower, fromDateTime]
      );
      if (!first.length) return maxId + 1; // nothing among the newest ids is inside the window: no coin bets in it
      if (lower === 0) return Number(first[0].bet_id);
      const [before] = await conn.query(
        `SELECT bet_date FROM tbl_coin_bet WHERE bet_id <= ? ORDER BY bet_id DESC LIMIT 1`,
        [lower]
      );
      if (!before.length || String(before[0].bet_date) < fromDateTime) return Number(first[0].bet_id);
    }
    return 0;
  }

  /*
  | Rebuild the snapshot: one INSERT ... SELECT for every non-blocked user, then drop the rows of users who are no
  | longer non-blocked, all in one transaction so readers never see a half-built snapshot.
  | A named lock keeps two refreshes (also from different API workers) from running at the same time.
  |
  | options.waitSeconds  how long to wait for the lock (0 = give up at once)
  | options.skipIfFresh  async () => boolean, checked after the lock is obtained (another worker may have just refreshed)
  */
  async refreshSnapshot(bounds, options = {}) {
    const { waitSeconds = 0, skipIfFresh } = options;
    const conn = await db.getConnection();
    let locked = false;
    try {
      const [[lock]] = await conn.query("SELECT GET_LOCK(?, ?) AS got", [REFRESH_LOCK_NAME, waitSeconds]);
      locked = Number(lock.got) === 1;
      if (!locked) return { refreshed: false, reason: "busy" };

      if (skipIfFresh && (await skipIfFresh())) return { refreshed: false, reason: "fresh" };

      const coinFrom = await this.findCoinWindowStartId(conn, bounds.from90);
      const v90 = validBetsSql(bounds.from90, bounds, coinFrom);
      const v28 = validBetsSql(bounds.from28, bounds, coinFrom);

      const sql = `
        INSERT INTO ${SNAPSHOT_TABLE}
          (user_id, activity_level, bets_90d, bets_30d, full_weeks, last_bet, computed_at)
        SELECT u.id,
               CASE WHEN COALESCE(sa.full_weeks, 0) >= 1 THEN 'SUPER_ACTIVE'
                    WHEN COALESCE(a.bets_30d, 0)    >= 1 THEN 'ACTIVE'
                    WHEN COALESCE(a.bets_90d, 0)    >= 1 THEN 'PASSIVE'
                    ELSE 'INACTIVE' END,
               COALESCE(a.bets_90d, 0), COALESCE(a.bets_30d, 0), COALESCE(sa.full_weeks, 0), a.last_bet, ?
          FROM tbl_registration u
          LEFT JOIN (
            SELECT b.user_id, COUNT(*) AS bets_90d, SUM(b.bet_date >= ?) AS bets_30d, MAX(b.bet_date) AS last_bet
              FROM (${v90.sql}) b
             GROUP BY b.user_id
          ) a ON a.user_id = u.id
          LEFT JOIN (
            SELECT wk.user_id, SUM(wk.days_with_a_bet = 7) AS full_weeks
              FROM (
                SELECT d.user_id, d.week_no, COUNT(DISTINCT d.bet_day) AS days_with_a_bet
                  FROM (
                    SELECT b.user_id, DATE(b.bet_date) AS bet_day,
                           FLOOR((DATEDIFF(?, DATE(b.bet_date)) - 1) / 7) + 1 AS week_no
                      FROM (${v28.sql}) b
                  ) d
                 GROUP BY d.user_id, d.week_no
              ) wk
             GROUP BY wk.user_id
          ) sa ON sa.user_id = u.id
         WHERE u.status = 1
        ON DUPLICATE KEY UPDATE
          activity_level = VALUES(activity_level),
          bets_90d       = VALUES(bets_90d),
          bets_30d       = VALUES(bets_30d),
          full_weeks     = VALUES(full_weeks),
          last_bet       = VALUES(last_bet),
          computed_at    = VALUES(computed_at)`;
      const params = [bounds.now, bounds.from30, ...v90.params, bounds.todayDate, ...v28.params];

      await conn.beginTransaction();
      try {
        await conn.query(sql, params);
        // users blocked (or removed) since the last refresh no longer belong in the snapshot
        await conn.query(
          `DELETE s FROM ${SNAPSHOT_TABLE} s
             LEFT JOIN tbl_registration u ON u.id = s.user_id AND u.status = 1
            WHERE u.id IS NULL`
        );
        await conn.commit();
      } catch (error) {
        await conn.rollback();
        throw error;
      }
      return { refreshed: true };
    } finally {
      if (locked) {
        await conn.query("SELECT RELEASE_LOCK(?)", [REFRESH_LOCK_NAME]).catch(() => {});
      }
      conn.release();
    }
  }
}

module.exports = new TrackUsersModel();
