// What moves with a user. This file and digest.js are the same in Gaming Helper and Premium: keep them identical.
//
// USER_TABLES       the user's own rows. Premium's copy is wiped and sent again when a move is retried.
//   where           finds the rows of one user (one "?" = the user id), the same on both sides
//   owner           column that must hold the user id in every row sent
// REFERENCE_TABLES  rows other users share (matches, results, teams, sites, referrals). They are added or
//                   refreshed by id and never wiped.
//   keepExisting    Premium has its own copy that its admins may have changed: only missing rows are added
//
// Not moved, on purpose: passwords, sessions, OTP and Authenticator secrets, trusted devices, login logs and
// temporary logs. They stay in the Gaming Helper archive.
const USER_TABLES = [
  { name: "tbl_transaction_history", pk: "trans_id", owner: "user_id" },
  { name: "tbl_archive_trans_his", pk: "trans_id", owner: "user_id" },
  { name: "tbl_transaction_request", pk: "transaction_pk", owner: "user_id" },
  { name: "tbl_with_dep", pk: "tid", owner: "user_id" },
  { name: "tbl_deposit_list", pk: "id", owner: "user_id" },
  { name: "tbl_deposit_log", pk: "id", owner: "user_id" },
  { name: "tbl_withdrawal", pk: "id", owner: "user_id" },
  { name: "tbl_user_account", pk: "ac_id", owner: "user_id" },
  { name: "tbl_bet", pk: "bet_id", owner: "user_id" },
  { name: "tbl_coin_bet", pk: "bet_id", owner: "user_id" },
  // No index on user_id in the report tables: they are reached through the bet, which has one.
  { name: "tbl_report", pk: "report_id", owner: "user_id", viaBets: "tbl_bet" },
  { name: "tbl_coin_report", pk: "report_id", owner: "user_id", viaBets: "tbl_coin_bet" },
  { name: "tbl_limbo", pk: "id", owner: "user_id" },
  { name: "tbl_prediction", pk: "id", owner: "user_id" },
  { name: "tbl_bonus", pk: "bid", owner: "user_id" },
  { name: "tbl_bonus_history", pk: "bonus_id", owner: "user_id" },
  { name: "tbl_trans_bonus_his", pk: "id", owner: "user_id" },
  { name: "tbl_match_id_reqs", pk: "id", owner: "user_id" },
  { name: "tbl_user_match_ids", pk: "id", owner: "user_id" },
  { name: "tbl_transfer_requests", pk: "id", owner: "user_id" },
  { name: "tbl_match_id_password_change_req", pk: "id", owner: "user_id" },
  { name: "tbl_support_ticket", pk: "id", owner: "userBy" },
  { name: "tbl_support_chats", pk: "id", owner: "user_id" },
  { name: "tbl_notification_user", pk: "id", owner: "user_id" },
  { name: "tbl_user_activity_category", pk: "user_id", owner: "user_id" },
  { name: "tbl_new_user_gate_unlock", pk: "user_id", owner: "user_id" },
  { name: "tbl_deposit_approval", pk: "id", where: "deposit_id IN (SELECT d.id FROM tbl_deposit_list d WHERE d.user_id = ?)" },
  { name: "tbl_withdrawal_approval", pk: "id", where: "withdrawal_id IN (SELECT w.id FROM tbl_withdrawal w WHERE w.user_id = ?)" },
].map((t) => {
  if (t.viaBets) {
    return { ...t, where: `bet_id IN (SELECT b.bet_id FROM ${t.viaBets} b WHERE b.user_id = ?) AND user_id = ?` };
  }
  return t.where ? t : { ...t, where: `${t.owner} = ?` };
});

const REFERENCE_TABLES = [
  { name: "tbl_upcoming_match", pk: "id", where: "id IN (SELECT b.match_id FROM tbl_bet b WHERE b.user_id = ? UNION SELECT p.match_id FROM tbl_prediction p WHERE p.user_id = ?)" },
  { name: "tbl_winner", pk: "wid", where: "match_id IN (SELECT b.match_id FROM tbl_bet b WHERE b.user_id = ?)" },
  // `repeat` is cleared so that Premium never starts its own rounds from a Gaming Helper round.
  { name: "tbl_upcoming_match_coinflip", pk: "id", where: "id IN (SELECT b.match_id FROM tbl_coin_bet b WHERE b.user_id = ?)", set: { repeat: 0 } },
  { name: "tbl_coin_winner", pk: "wid", where: "match_id IN (SELECT b.match_id FROM tbl_coin_bet b WHERE b.user_id = ?)" },
  { name: "tbl_team", pk: "id", keepExisting: true, where: "id IN (SELECT b.team_id FROM tbl_bet b WHERE b.user_id = ? UNION SELECT m.team_one_name FROM tbl_bet b JOIN tbl_upcoming_match m ON m.id = b.match_id WHERE b.user_id = ? UNION SELECT m.team_two_name FROM tbl_bet b JOIN tbl_upcoming_match m ON m.id = b.match_id WHERE b.user_id = ?)" },
  { name: "tbl_demo_sites", pk: "id", keepExisting: true, where: "id IN (SELECT r.site_id FROM tbl_match_id_reqs r WHERE r.user_id = ? UNION SELECT u.site_id FROM tbl_user_match_ids u WHERE u.user_id = ? UNION SELECT t.site_id FROM tbl_transfer_requests t WHERE t.user_id = ?)" },
  { name: "tbl_notification", pk: "id", keepExisting: true, where: "id IN (SELECT n.notification_id FROM tbl_notification_user n WHERE n.user_id = ?)" },
  { name: "tbl_referral_history", pk: "rid", where: "referal_uid = ? OR referto_uid = ?" },
];

// The profile. Nothing that could log someone in is sent: Premium has its own login (phone and SMS code).
const PROFILE_TABLE = {
  name: "tbl_registration",
  pk: "id",
  owner: "id",
  where: "id = ?",
  set: { password: "", session_token: null, refresh_token: null, google_id: null, must_change_password: 0, is_premium: 1 },
};

const paramsFor = (table, userId) => Array((table.where.match(/\?/g) || []).length).fill(userId);

module.exports = { USER_TABLES, REFERENCE_TABLES, PROFILE_TABLE, paramsFor };
