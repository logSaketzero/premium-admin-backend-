const moment = require("moment-timezone");
const model = require("../models/premiumLevelModel");
const AppError = require("../errors/AppError");
const { notifyUser } = require("../helpers/notifyUser");

/*
| Premium levels, all changed by hand by an admin:
|   warn     the member sees this month's target and his progress (one member, or many at once)
|   unwarn   removes the warning; also done automatically once he meets the target (clearMetWarnings)
|   demote   one level down (Premium -> Premium Lite -> Superactive); needs a warning first
|   promote  one level up, e.g. after he meets the target again
| Superactive members keep their account and the site, but have none of the Premium benefits.
*/
const TZ = "Asia/Kolkata";
const LEVEL_NAMES = { premium: "Premium", lite: "Premium Lite", superactive: "Superactive" };
const SETTING_NAMES = ["deposit_target", "bet_target", "withdrawal_limit_normal", "withdrawal_limit_benefit"];

const nowText = () => moment().tz(TZ).format("YYYY-MM-DD HH:mm:ss");
const currentMonth = () => moment().tz(TZ).format("YYYY-MM");

function monthBounds(month) {
  const start = moment.tz(`${month}-01`, "YYYY-MM-DD", TZ);
  return {
    month,
    start: start.format("YYYY-MM-DD HH:mm:ss"),
    end: start.clone().add(1, "month").format("YYYY-MM-DD HH:mm:ss"),
  };
}

const noteOf = (note) => String(note ?? "").trim().slice(0, 255) || null;
// The Premium log lists joins and level changes (warnings stay in each member's History).
const LOG_ACTIONS = ["joined", "warn", "unwarn", "promote", "demote"];

class PremiumLevelService {
  levelNames() {
    return LEVEL_NAMES;
  }

  async getSettings() {
    const s = await model.getSettings();
    return Object.fromEntries(SETTING_NAMES.map((n) => [n, Number(s[n]) || 0]));
  }

  async saveSettings(body, adminId) {
    const values = {};
    for (const name of SETTING_NAMES) {
      if (body?.[name] === undefined) continue;
      const n = Number(body[name]);
      if (!Number.isInteger(n) || n < 0 || n > 100000000) {
        throw new AppError(`${name.replace(/_/g, " ")} must be a whole number of rupees, 0 or more.`, 400);
      }
      values[name] = n;
    }
    if (!Object.keys(values).length) throw new AppError("Nothing to save.", 400);
    await model.saveSettings(values, adminId, nowText());
    return this.getSettings();
  }

  getBenefits() {
    return model.getBenefits();
  }

  async setBenefit(code, level, on) {
    if (!model.LEVELS.includes(level)) throw new AppError("Unknown level.", 400);
    if (!(await model.setBenefit(String(code || ""), level, !!on))) throw new AppError("Unknown benefit.", 404);
    return model.getBenefits();
  }

  // Removes the warning of every warned member who has met the target for his warned month, and logs it.
  // Runs before each member list, when the member opens the site (user API) and every 15 minutes (app.js).
  async clearMetWarnings() {
    const settings = await this.getSettings();
    const warned = await model.warnedMembers();
    let cleared = 0;
    for (const w of warned) {
      const conn = await model.getConnection();
      try {
        const totals = await model.monthTotals(conn, w.user_id, monthBounds(w.warning_month));
        if (totals.deposit < settings.deposit_target || totals.bet < settings.bet_target) continue;
        await conn.beginTransaction();
        const [done] = await conn.query(
          `UPDATE tbl_premium_member SET warning_month = NULL, warned_at = NULL, warned_by = NULL
            WHERE user_id = ? AND warning_month = ?`,
          [w.user_id, w.warning_month]
        );
        if (done.affectedRows) {
          await conn.query(
            `INSERT INTO tbl_premium_level_log
               (user_id, action, from_level, to_level, month, deposit_total, bet_total, deposit_target, bet_target,
                admin_id, admin_name, note, created_at)
             VALUES (?, 'unwarn', ?, ?, ?, ?, ?, ?, ?, NULL, 'Automatic', 'Target met', ?)`,
            [w.user_id, w.level, w.level, w.warning_month, totals.deposit, totals.bet, settings.deposit_target,
              settings.bet_target, nowText()]
          );
          cleared += 1;
        }
        await conn.commit();
      } catch (error) {
        await conn.rollback().catch(() => {});
        console.error(`[premium-levels] clearing warning of user ${w.user_id} failed:`, error.message);
      } finally {
        conn.release();
      }
    }
    return cleared;
  }

  // Totals are for the warned month when there is a warning, otherwise for this month.
  // level "notmet" = Premium / Premium Lite members below this month's target (the ones to warn).
  async listMembers({ level, search, page = 1, limit = 20 }) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 20));
    await this.clearMetWarnings();
    const settings = await this.getSettings();
    const thisMonth = currentMonth();
    const { rows, total } = await model.listMembers({
      level, search: String(search || "").trim(), page: p, limit: l, month: monthBounds(thisMonth), settings,
    });

    const data = [];
    // "Target not met" is about this month, so those rows always show this month's totals (the filter uses them).
    const thisMonthOnly = level === "notmet";
    for (const row of rows) {
      let { deposit_total: deposit, bet_total: bet } = row;
      const month = thisMonthOnly ? thisMonth : row.warning_month || thisMonth;
      if (!thisMonthOnly && row.warning_month && row.warning_month !== thisMonth) {
        const conn = await model.getConnection();
        try {
          ({ deposit, bet } = await model.monthTotals(conn, row.user_id, monthBounds(row.warning_month)));
        } finally {
          conn.release();
        }
      }
      deposit = Number(deposit) || 0;
      bet = Number(bet) || 0;
      data.push({
        userId: row.user_id,
        name: `${row.first_name || ""} ${row.last_name || ""}`.trim(),
        phone: row.phone,
        level: row.level,
        levelName: LEVEL_NAMES[row.level],
        warningMonth: row.warning_month,
        warnedAt: row.warned_at,
        levelChangedAt: row.level_changed_at,
        memberSince: row.activated_at,
        month,
        deposit,
        bet,
        depositTarget: settings.deposit_target,
        betTarget: settings.bet_target,
        targetMet: deposit >= settings.deposit_target && bet >= settings.bet_target,
        monthOver: month < thisMonth,
      });
    }
    return { data, total, page: p, limit: l, currentMonth: thisMonth, settings };
  }

  async listLog({ action, search, from, to, page = 1, limit = 20 }) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 20));
    const day = /^\d{4}-\d{2}-\d{2}$/;
    const { rows, total } = await model.listLog({
      action: LOG_ACTIONS.includes(action) ? action : null,
      search: String(search || "").trim().slice(0, 100),
      from: day.test(from || "") ? from : null,
      to: day.test(to || "") ? to : null,
      page: p,
      limit: l,
    });
    return { data: rows, total, page: p, limit: l };
  }

  getHistory(userId) {
    return model.getHistory(Number(userId));
  }

  // One change per call, inside a transaction with the member's row locked, so two admins cannot both act on him.
  // Warn many members at once (this month). Each one is a normal "warn"; members who cannot be warned are skipped.
  async warnMany(userIds, adminId) {
    const ids = [...new Set((Array.isArray(userIds) ? userIds : []).map(Number))].filter((n) => Number.isInteger(n) && n > 0);
    if (!ids.length) throw new AppError("Select at least one member.", 400);
    if (ids.length > 500) throw new AppError("Select at most 500 members at once.", 400);
    let warned = 0;
    const skipped = [];
    for (const id of ids) {
      try {
        await this.change(id, "warn", { adminId });
        warned += 1;
      } catch (error) {
        skipped.push({ userId: id, reason: error.message });
      }
    }
    return { warned, skipped };
  }

  // fromLevel (optional): the level the admin saw. If another admin changed it meanwhile, nothing is done.
  async change(userId, action, { adminId, note, fromLevel }) {
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Unknown user.", 400);
    if ((action === "demote" || action === "promote") && !noteOf(note)) {
      throw new AppError(`Write the reason for this ${action === "demote" ? "demotion" : "promotion"}.`, 400);
    }

    const conn = await model.getConnection();
    try {
      await conn.beginTransaction();
      const member = await model.getMember(conn, id, true);
      if (!member || member.status !== "active") throw new AppError("This user is not an active Premium member.", 404);
      if ((action === "demote" || action === "promote") && fromLevel && fromLevel !== member.level) {
        throw new AppError(`Another admin has just changed this member's level (now ${LEVEL_NAMES[member.level]}). Refresh the list.`, 409);
      }

      const levels = model.LEVELS;
      const at = levels.indexOf(member.level);
      const settings = await this.getSettings();
      let to = member.level;
      let logMonth = member.warning_month;
      const update = {};

      if (action === "warn") {
        if (member.level === "superactive") throw new AppError("A Superactive user has no Premium level left to lose.", 400);
        if (member.warning_month === currentMonth()) throw new AppError("This user is already warned for this month.", 400);
        const m = currentMonth(); // always this month
        logMonth = m;
        Object.assign(update, { warning_month: m, warned_at: nowText(), warned_by: adminId });
      } else if (action === "unwarn") {
        if (!member.warning_month) throw new AppError("This user has no warning.", 400);
        Object.assign(update, { warning_month: null, warned_at: null, warned_by: null });
      } else if (action === "demote") {
        if (at >= levels.length - 1) throw new AppError("This user is already Superactive.", 400);
        if (!member.warning_month) throw new AppError("Warn the user first, so he sees the target before he is demoted.", 400);
        to = levels[at + 1];
        Object.assign(update, { level: to, level_changed_at: nowText(), warning_month: null, warned_at: null, warned_by: null });
      } else if (action === "promote") {
        if (at <= 0) throw new AppError("This user is already Premium.", 400);
        to = levels[at - 1];
        logMonth = logMonth || currentMonth();
        Object.assign(update, { level: to, level_changed_at: nowText(), warning_month: null, warned_at: null, warned_by: null });
      } else {
        throw new AppError("Unknown action.", 400);
      }

      const totals = logMonth ? await model.monthTotals(conn, id, monthBounds(logMonth)) : { deposit: null, bet: null };
      const sets = Object.keys(update).map((k) => `${k} = ?`).join(", ");
      await conn.query(`UPDATE tbl_premium_member SET ${sets} WHERE user_id = ?`, [...Object.values(update), id]);
      await conn.query(
        `INSERT INTO tbl_premium_level_log
           (user_id, action, from_level, to_level, month, deposit_total, bet_total, deposit_target, bet_target, admin_id, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, action, member.level, to, logMonth, totals.deposit, totals.bet, settings.deposit_target, settings.bet_target,
          adminId, noteOf(note), nowText()]
      );
      await conn.commit();

      // Tell the user, the same way old Gaming Helper tells a user about his withdrawal (saved notice + live
      // pop-up; an offline user gets it when he next opens the app). Never throws.
      if (action === "warn") {
        notifyUser(id, "premium_warned", {
          month: logMonth,
          deposit_target: Number(settings.deposit_target),
          bet_target: Number(settings.bet_target),
          level_name: LEVEL_NAMES[member.level],
        });
      } else if (action === "demote" || action === "promote") {
        notifyUser(id, action === "demote" ? "premium_demoted" : "premium_promoted", {
          level: to,
          level_name: LEVEL_NAMES[to],
        });
      }
      return { userId: id, level: to, levelName: LEVEL_NAMES[to] };
    } catch (error) {
      await conn.rollback().catch(() => {});
      throw error;
    } finally {
      conn.release();
    }
  }
}

module.exports = new PremiumLevelService();
