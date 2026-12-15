const moment = require("moment-timezone");

const getISTTime = () => moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss");

/*
| Dashboard date-range boundaries.
|
| The DB server's own timezone is not IST, but every timestamp written into
| any table already IS an IST wall-clock value (writers use getISTTime()/
| moment-tz "Asia/Kolkata"). So there is no CONVERT_TZ/UTC conversion here:
| we compute the boundary in IST and hand it to MySQL as a plain literal
| string, compared directly against the stored value.
|
| DATETIME_FMT bounds are half-open [start, end) for use with `>= start AND
| < end` against DATETIME columns. DATE_FMT bounds are calendar dates for
| use with `>= start AND <= end` against DATE-typed columns (tbl_upcoming_
| match.match_date has no time component).
*/
const DATETIME_FMT = "YYYY-MM-DD HH:mm:ss";
const DATE_FMT = "YYYY-MM-DD";

const RANGE_VALUES = ["today", "yesterday", "7days", "custom"];
const MAX_CUSTOM_RANGE_DAYS = 7;

const istNow = () => moment().tz("Asia/Kolkata");
const istStartOfDay = (m) => m.clone().startOf("day");

/*
| getDashboardDateRange(range, from, to)
|
| Returns:
|   {
|     startDateTime, endDateTime,          -- half-open DATETIME bounds, current period
|     prevStartDateTime, prevEndDateTime,  -- half-open DATETIME bounds, immediately preceding equivalent period
|     startDate, endDate,                  -- inclusive DATE bounds, current period (for DATE columns)
|   }
|
| Callers (validators) are responsible for rejecting bad range/from/to
| combinations before calling this; this function assumes already-validated
| input and will throw a plain Error on unreachable/contradictory input as a
| last-resort guard.
*/
const getDashboardDateRange = (range, from, to) => {
  const now = istNow();
  const today = istStartOfDay(now);

  let start; // moment, inclusive start of current period (IST midnight)
  let end; // moment, exclusive end of current period (IST midnight of the day AFTER the period)

  if (range === "today") {
    start = today.clone();
    end = today.clone().add(1, "day");
  } else if (range === "yesterday") {
    start = today.clone().subtract(1, "day");
    end = today.clone();
  } else if (range === "7days") {
    // "latest seven calendar days" inclusive of today
    start = today.clone().subtract(6, "days");
    end = today.clone().add(1, "day");
  } else if (range === "custom") {
    if (!from || !to) {
      throw new Error("Custom range requires both from and to dates");
    }
    start = moment.tz(from, "YYYY-MM-DD", "Asia/Kolkata").startOf("day");
    end = moment.tz(to, "YYYY-MM-DD", "Asia/Kolkata").startOf("day").add(1, "day");
    if (end.isSameOrBefore(start)) {
      throw new Error("to date must be on or after from date");
    }
    const inclusiveDays = end.diff(start, "days");
    if (inclusiveDays > MAX_CUSTOM_RANGE_DAYS) {
      throw new Error(`Custom range cannot exceed ${MAX_CUSTOM_RANGE_DAYS} calendar days`);
    }
  } else {
    throw new Error(`Unknown dashboard range: ${range}`);
  }

  const periodLengthDays = end.diff(start, "days");
  const prevEnd = start.clone();
  const prevStart = start.clone().subtract(periodLengthDays, "days");

  return {
    startDateTime: start.format(DATETIME_FMT),
    endDateTime: end.format(DATETIME_FMT),
    prevStartDateTime: prevStart.format(DATETIME_FMT),
    prevEndDateTime: prevEnd.format(DATETIME_FMT),
    startDate: start.format(DATE_FMT),
    endDate: end.clone().subtract(1, "day").format(DATE_FMT),
  };
};

/*
| Fixed last-7-calendar-days window (IST), independent of any filter -- used
| by the deposit/withdrawal line chart. `dates` is the 7 calendar-date
| strings in order -- callers must build the per-day series from this array
| rather than re-deriving dates via `new Date(dateString)` + `toISOString()`:
| that parses as local time and converts to UTC, which silently shifts every
| date back a day whenever the server's local timezone is ahead of UTC (IST
| included).
*/
const getFixedSevenDayWindow = () => {
  const now = istNow();
  const today = istStartOfDay(now);
  const start = today.clone().subtract(6, "days");
  const end = today.clone().add(1, "day");
  const dates = Array.from({ length: 7 }, (_, i) => start.clone().add(i, "days").format(DATE_FMT));
  return {
    startDateTime: start.format(DATETIME_FMT),
    endDateTime: end.format(DATETIME_FMT),
    startDate: start.format(DATE_FMT),
    endDate: today.format(DATE_FMT),
    dates,
  };
};

module.exports = {
  getISTTime,
  istNow,
  getDashboardDateRange,
  getFixedSevenDayWindow,
  RANGE_VALUES,
  MAX_CUSTOM_RANGE_DAYS,
};
