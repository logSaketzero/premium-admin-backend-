const moment = require("moment-timezone");
const AppError = require("../errors/AppError");
const ticketEventModel = require("../models/ticketEventModel");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 366;
const TOKEN_CHUNK = 500;

const toSeconds = (text) => Date.parse(`${text.replace(" ", "T")}Z`) / 1000;

function average(values) {
  if (!values.length) return null;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2);
}

/*
| A "response" is an admin reply that answers a user who was waiting: the wait starts at the first user message after the
| last admin reply (or after the ticket was created) and ends at the next admin reply. A second admin reply in a row is a
| follow-up, not a response, so it is not timed (it still counts as a reply for that admin). Replies in the range are timed
| even when the wait began before it. Events with an approximate time are skipped.
*/
function collectResponses(events, start, end) {
  const startSeconds = toSeconds(start);
  const endSeconds = toSeconds(end);
  const responses = [];
  let currentToken = null;
  let waitingSince = null;
  let waitingApprox = false;

  for (const event of events) {
    if (event.token_no !== currentToken) {
      currentToken = event.token_no;
      waitingSince = null;
      waitingApprox = false;
    }
    const at = toSeconds(event.event_at);

    if (event.event_type !== "admin_reply") {
      if (waitingSince === null) {
        waitingSince = at;
        waitingApprox = Boolean(event.approx);
      }
      continue;
    }

    if (waitingSince !== null) {
      if (at >= startSeconds && at < endSeconds && !waitingApprox && !event.approx && event.admin_id) {
        responses.push({ adminId: Number(event.admin_id), seconds: Math.max(0, at - waitingSince) });
      }
      waitingSince = null;
      waitingApprox = false;
    }
  }
  return responses;
}

class TicketStatisticsService {
  // from / to: IST calendar dates "YYYY-MM-DD", both included. Today when left out.
  async getStatistics({ from, to }) {
    const today = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");
    const fromDate = from || to || today;
    const toDate = to || from || today;

    if (!DATE_PATTERN.test(fromDate) || !DATE_PATTERN.test(toDate) || !moment(fromDate, "YYYY-MM-DD", true).isValid() || !moment(toDate, "YYYY-MM-DD", true).isValid()) {
      throw new AppError("Dates must be given as YYYY-MM-DD.", 400);
    }
    if (fromDate > toDate) {
      throw new AppError("The start date cannot be after the end date.", 400);
    }
    const days = moment(toDate).diff(moment(fromDate), "days") + 1;
    if (days > MAX_RANGE_DAYS) {
      throw new AppError(`Choose a range of at most ${MAX_RANGE_DAYS} days.`, 400);
    }

    const start = `${fromDate} 00:00:00`;
    const end = `${moment(toDate).add(1, "day").format("YYYY-MM-DD")} 00:00:00`;

    const [summary, unanswered, dailyRows, adminCounts, tokens] = await Promise.all([
      ticketEventModel.getSummary(start, end),
      ticketEventModel.getUnansweredNewTickets(start, end),
      ticketEventModel.getDaily(start, end),
      ticketEventModel.getAdminReplyCounts(start, end),
      ticketEventModel.getTokensWithAdminReply(start, end),
    ]);

    const events = [];
    for (let i = 0; i < tokens.length; i += TOKEN_CHUNK) {
      events.push(...(await ticketEventModel.getEventsOfTickets(tokens.slice(i, i + TOKEN_CHUNK))));
    }
    const responses = collectResponses(events, start, end);

    const secondsByAdmin = new Map();
    for (const { adminId, seconds } of responses) {
      if (!secondsByAdmin.has(adminId)) secondsByAdmin.set(adminId, []);
      secondsByAdmin.get(adminId).push(seconds);
    }

    const adminIds = adminCounts.map((row) => Number(row.admin_id));
    const names = await ticketEventModel.getAdminNames(adminIds);
    const activeTickets = Number(summary.active_tickets) || 0;

    const admins = adminCounts
      .map((row) => {
        const adminId = Number(row.admin_id);
        const seconds = secondsByAdmin.get(adminId) || [];
        const tickets = Number(row.tickets) || 0;
        return {
          adminId,
          name: names.get(adminId) || `Admin #${adminId}`,
          ticketsReplied: tickets,
          replies: Number(row.replies) || 0,
          // share of all the tickets that had any activity in the range
          shareOfTickets: activeTickets ? tickets / activeTickets : null,
          responses: seconds.length,
          avgResponseSeconds: average(seconds),
          medianResponseSeconds: median(seconds),
        };
      })
      .sort((a, b) => b.ticketsReplied - a.ticketsReplied || a.name.localeCompare(b.name));

    // every day of the range, also the ones without a ticket
    const byDay = new Map(dailyRows.map((row) => [row.day, row]));
    const daily = [];
    for (let i = 0; i < days; i += 1) {
      const day = moment(fromDate).add(i, "days").format("YYYY-MM-DD");
      const row = byDay.get(day);
      daily.push({
        date: day,
        newTickets: row ? Number(row.new_tickets) || 0 : 0,
        repliedTickets: row ? Number(row.replied_tickets) || 0 : 0,
      });
    }

    const allSeconds = responses.map((response) => response.seconds);
    return {
      from: fromDate,
      to: toDate,
      newTickets: Number(summary.new_tickets) || 0,
      ticketsWithActivity: activeTickets,
      ticketsReplied: Number(summary.replied_tickets) || 0,
      newTicketsWithoutReply: unanswered,
      approximateEvents: Number(summary.approximate_events) || 0,
      overall: {
        responses: allSeconds.length,
        avgResponseSeconds: average(allSeconds),
        medianResponseSeconds: median(allSeconds),
      },
      admins,
      daily,
    };
  }
}

module.exports = new TicketStatisticsService();
module.exports.collectResponses = collectResponses;
