const { istNow } = require("./timeHelper");

/*
| Track Users: the ONE place where the user categories are defined.
|
| Both the dashboard counts (models/trackUsersModel.js) and the Register User list filter
| (models/registerUserModel.js) build their SQL from the helpers below, so a count and the list
| behind it can never disagree.
|
| Rules (all times are IST wall-clock, exactly like every timestamp stored in the database; boundaries are
| computed here and sent to MySQL as literals, see utils/timeHelper.js). "today" = 00:00 today IST and
| every betting window ends there (today is never counted).
|
|   Blocked user  tbl_registration.status = 0. They get no category and are not counted in any of them.
|   Valid bet     Live Betting: tbl_bet.status = 1 (not cancelled) AND processing_flag = 0 (completed);
|                 Coin Flip: any tbl_coin_bet row (it has no cancel concept).
|
|   Categories    (a non-blocked user gets exactly ONE: the first that applies)
|     NEW           registered at or after (today - 7 days)
|     SUPER_ACTIVE a valid bet on all 7 days of at least one of the last 4 weeks (four rolling 7-day weeks,
|                   28 days ending yesterday)
|     ACTIVE        not Super Active, valid bet in the last 30 days
|     PASSIVE       no valid bet in the last 30 days, valid bet in the last 90 days
|     INACTIVE      no valid bet in the last 90 days
|
|   Never played  separate group, NOT a category: non-blocked users registered at least 30 days ago who have
|                 never placed a bet (any completed tbl_bet row, cancelled or not, or any tbl_coin_bet row).
|
| NEW is decided live from the registration date. The four activity levels come from the snapshot table
| tbl_user_activity_category (migrations/20261021-user-activity-category.sql); a user older than 7 days without
| a snapshot row yet (e.g. just unblocked) counts as INACTIVE until the next refresh.
*/

const CATEGORIES = ["NEW", "SUPER_ACTIVE", "ACTIVE", "PASSIVE", "INACTIVE"];
const ACTIVITY_LEVELS = ["SUPER_ACTIVE", "ACTIVE", "PASSIVE", "INACTIVE"];
const NEW_USER_DAYS = 7;
const NEVER_PLAYED_DAYS = 30;
const SNAPSHOT_TABLE = "tbl_user_activity_category";

const FMT = "YYYY-MM-DD HH:mm:ss";

/*
| Boundaries for one request / one refresh. `now` is injectable for tests.
*/
function getBounds(now = istNow()) {
  const today = now.clone().startOf("day");
  return {
    today: today.format(FMT),
    todayDate: today.format("YYYY-MM-DD"),
    from90: today.clone().subtract(90, "days").format(FMT),
    from30: today.clone().subtract(30, "days").format(FMT),
    from28: today.clone().subtract(28, "days").format(FMT),
    newCutoff: today.clone().subtract(NEW_USER_DAYS, "days").format(FMT),
    neverPlayedCutoff: now.clone().subtract(NEVER_PLAYED_DAYS, "days").format(FMT),
    now: now.format(FMT),
  };
}

/*
| SQL expression giving the category of a row of tbl_registration (NULL for a blocked user).
| Written against the table name `tbl_registration`, so it can be dropped into any query that selects FROM
| tbl_registration without an alias. Returns { sql, params }.
*/
function categoryExpression(bounds) {
  return {
    sql: `(CASE
        WHEN tbl_registration.status <> 1 THEN NULL
        WHEN tbl_registration.created >= ? THEN 'NEW'
        ELSE COALESCE(
          (SELECT s.activity_level FROM ${SNAPSHOT_TABLE} s WHERE s.user_id = tbl_registration.id),
          'INACTIVE')
      END)`,
    params: [bounds.newCutoff],
  };
}

/*
| SQL condition for the "registered but never played within 30 days" group. Returns { sql, params }.
*/
function neverPlayedCondition(bounds) {
  return {
    sql: `(tbl_registration.status = 1
        AND tbl_registration.created <= ?
        AND NOT EXISTS (SELECT 1 FROM tbl_bet pb WHERE pb.user_id = tbl_registration.id AND pb.processing_flag = 0)
        AND NOT EXISTS (SELECT 1 FROM tbl_coin_bet pc WHERE pc.user_id = tbl_registration.id))`,
    params: [bounds.neverPlayedCutoff],
  };
}

/*
| Valid bets inside [fromDateTime, today): a derived table of (user_id, bet_date).
| `coinFromId` is the first tbl_coin_bet id of the window (tbl_coin_bet has no index on bet_date, so the window
| is reached through the primary key, see findCoinWindowStartId in the model). Returns { sql, params }.
*/
function validBetsSql(fromDateTime, bounds, coinFromId) {
  return {
    sql: `SELECT user_id, bet_date FROM tbl_bet
          WHERE status = 1 AND processing_flag = 0 AND bet_date >= ? AND bet_date < ?
          UNION ALL
          SELECT user_id, bet_date FROM tbl_coin_bet
          WHERE bet_id >= ? AND status = 1 AND bet_date >= ? AND bet_date < ?`,
    params: [fromDateTime, bounds.today, coinFromId, fromDateTime, bounds.today],
  };
}

module.exports = {
  CATEGORIES,
  ACTIVITY_LEVELS,
  NEW_USER_DAYS,
  NEVER_PLAYED_DAYS,
  SNAPSHOT_TABLE,
  getBounds,
  categoryExpression,
  neverPlayedCondition,
  validBetsSql,
};
