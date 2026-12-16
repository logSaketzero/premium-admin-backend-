const moment = require("moment-timezone");
const trackUsersModel = require("../models/trackUsersModel");
const AppError = require("../errors/AppError");
const { istNow } = require("../utils/timeHelper");
const {
  CATEGORIES,
  SNAPSHOT_TABLE,
  NEW_USER_DAYS,
  NEVER_PLAYED_DAYS,
  getBounds,
} = require("../utils/trackUsersSql");

// The activity snapshot is rebuilt when it is older than this (minutes). Counts and lists always read the same snapshot.
const REFRESH_TTL_MINUTES = Number(process.env.TRACK_USERS_REFRESH_MINUTES) || 15;
// How long the very first request waits for a refresh that another worker is already running.
const FIRST_REFRESH_WAIT_SECONDS = 300;

let backgroundRefreshRunning = false;

// A missing snapshot table means the migration has not been run: say so instead of a bare 500.
function translateError(error) {
  if (error && error.code === "ER_NO_SUCH_TABLE" && String(error.sqlMessage || "").includes(SNAPSHOT_TABLE)) {
    return new AppError(
      `Track Users needs the table ${SNAPSHOT_TABLE}. Run migrations/20261021-user-activity-category.sql on this database first.`,
      503
    );
  }
  return error;
}

function minutesSince(dateTimeString) {
  const then = moment.tz(dateTimeString, "YYYY-MM-DD HH:mm:ss", "Asia/Kolkata");
  return istNow().diff(then, "minutes", true);
}

class TrackUsersService {
  isCategory(value) {
    return CATEGORIES.includes(value);
  }

  translateError(error) {
    return translateError(error);
  }

  async isSnapshotFresh() {
    const meta = await trackUsersModel.getSnapshotMeta();
    return Boolean(meta.refreshedAt) && minutesSince(meta.refreshedAt) < REFRESH_TTL_MINUTES;
  }

  /*
  | Make sure the snapshot exists and is not stale.
  |   - never built: build it now (waits if another worker is already building it)
  |   - stale: rebuild in the background and keep serving the current snapshot meanwhile
  | Returns { refreshedAt, refreshing }.
  */
  async ensureSnapshot() {
    try {
      let meta = await trackUsersModel.getSnapshotMeta();

      if (!meta.refreshedAt) {
        await trackUsersModel.refreshSnapshot(getBounds(), {
          waitSeconds: FIRST_REFRESH_WAIT_SECONDS,
          skipIfFresh: () => this.isSnapshotFresh(),
        });
        meta = await trackUsersModel.getSnapshotMeta();
        return { refreshedAt: meta.refreshedAt, refreshing: false };
      }

      if (minutesSince(meta.refreshedAt) >= REFRESH_TTL_MINUTES) {
        this.refreshInBackground();
        return { refreshedAt: meta.refreshedAt, refreshing: true };
      }
      return { refreshedAt: meta.refreshedAt, refreshing: false };
    } catch (error) {
      throw translateError(error);
    }
  }

  refreshInBackground() {
    if (backgroundRefreshRunning) return;
    backgroundRefreshRunning = true;
    trackUsersModel
      .refreshSnapshot(getBounds(), { waitSeconds: 0, skipIfFresh: () => this.isSnapshotFresh() })
      .catch((error) => console.error("TrackUsers background refresh failed =>", error))
      .finally(() => {
        backgroundRefreshRunning = false;
      });
  }

  // Manual refresh from the dashboard button: waits for the result.
  async refreshNow() {
    try {
      const result = await trackUsersModel.refreshSnapshot(getBounds(), { waitSeconds: 0 });
      const meta = await trackUsersModel.getSnapshotMeta();
      return { ...result, refreshedAt: meta.refreshedAt };
    } catch (error) {
      throw translateError(error);
    }
  }

  async getSummary() {
    const snapshot = await this.ensureSnapshot();
    try {
      const bounds = getBounds();
      const [accounts, categoryCounts, neverPlayed, premium] = await Promise.all([
        trackUsersModel.getAccountCounts(),
        trackUsersModel.getCategoryCounts(bounds),
        trackUsersModel.getNeverPlayedCount(bounds),
        trackUsersModel.getPremiumCounts(),
      ]);

      const categories = {};
      for (const name of CATEGORIES) categories[name] = categoryCounts[name] || 0;

      return {
        accounts: {
          totalRegistered: accounts.total,
          totalNonBlocked: accounts.nonBlocked,
          totalBlocked: accounts.blocked,
          otherStatus: accounts.otherStatus,
        },
        categories,
        premium,
        neverPlayed: { users: neverPlayed, registeredAtLeastDaysAgo: NEVER_PLAYED_DAYS },
        rules: { newUserDays: NEW_USER_DAYS, asOf: bounds.today },
        snapshot: {
          refreshedAt: snapshot.refreshedAt,
          refreshing: snapshot.refreshing,
          ttlMinutes: REFRESH_TTL_MINUTES,
        },
      };
    } catch (error) {
      throw translateError(error);
    }
  }
}

module.exports = new TrackUsersService();
