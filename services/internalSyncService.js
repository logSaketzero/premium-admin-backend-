const AppError = require("../errors/AppError");
const syncModel = require("../models/internalSyncModel");
const { clearUpcomingMatchesCache } = require("../utils/cacheHelper");
const fs = require("fs/promises");
const path = require("path");

const idOf = (value, label) => {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError(`${label} must be a valid positive integer`, 400);
  return id;
};

const required = (value, label) => {
  if (value === undefined || value === null || value === "") throw new AppError(`${label} is required`, 400);
};

const validateEnvelope = (payload, entity, operations) => {
  if (payload?.source !== "playcode-admin") throw new AppError("source must equal playcode-admin", 400);
  if (!operations.includes(payload.operation)) throw new AppError(`Invalid ${entity} operation`, 400);
  required(payload.entity_id, `${entity} entity_id`);
  required(payload[entity], `${entity} payload`);
};

async function downloadTeamLogo(team) {
  if (!team.team_logo || !team.team_logo_url) return;

  const filename = path.basename(String(team.team_logo));
  if (!filename || filename === "." || filename === "..") {
    throw new AppError("team.team_logo must be a valid filename", 400);
  }

  const uploadDir = path.join(process.cwd(), "assets", "uploads", "team");
  const target = path.join(uploadDir, filename);
  await fs.mkdir(uploadDir, { recursive: true });

  try {
    await fs.access(target);
    return;
  } catch (_) {
    // The logo is missing locally, so fetch it from Playcode below.
  }

  const response = await fetch(String(team.team_logo_url));
  if (!response.ok) {
    throw new AppError(`Unable to download team logo (HTTP ${response.status})`, 502);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(target, buffer, { flag: "wx" }).catch(async (error) => {
    if (error.code !== "EEXIST") throw error;
  });
}

class InternalSyncService {
  async syncTeam(payload = {}) {
    validateEnvelope(payload, "team", ["create", "update", "status", "archive"]);
    const id = idOf(payload.entity_id, "Team ID");
    const team = payload.team;
    if (team.id !== undefined && idOf(team.id, "Team ID") !== id) throw new AppError("entity_id and team.id must match", 400);

    let localId;
    if (payload.operation === "create" || payload.operation === "update") {
      required(team.team_name, "team.team_name");
      if (!String(team.team_name).trim()) throw new AppError("team.team_name cannot be empty", 400);
      await downloadTeamLogo(team);
      const result = await syncModel.upsertTeam({ ...team, id });
      localId = result.id;
    } else {
      const value = payload.operation === "status" ? team.status : team.archive;
      required(value, `team.${payload.operation === "status" ? "status" : "archive"}`);
      const existing = await syncModel.getTeam(id);
      if (!existing) throw new AppError("Team not found", 404);
      localId = existing.id;
      await syncModel.updateTeamField(id, payload.operation === "status" ? "status" : "archive", Number(value), team.userBy);
    }
    return { id: localId, gaming_helper_team_id: localId, playcode_team_id: id, operation: payload.operation };
  }

  async syncMatch(payload = {}) {
    validateEnvelope(payload, "match", ["create", "update", "status", "live-status", "mark-past"]);
    const id = idOf(payload.entity_id, "Match ID");
    const match = payload.match;
    let localId;
    let linkedExisting = false;
    if (match.id !== undefined && idOf(match.id, "Match ID") !== id) throw new AppError("entity_id and match.id must match", 400);

    if (payload.operation === "create" || payload.operation === "update") {
      ["match_name", "team_one_name", "team_two_name", "match_date", "match_time"].forEach((key) => required(match[key], `match.${key}`));
      const first = idOf(match.team_one_name, "team_one_name");
      const second = idOf(match.team_two_name, "team_two_name");
      if (first === second) throw new AppError("team_one_name and team_two_name must be different", 400);
      const teams = await syncModel.resolveTeamIds(
        first,
        second,
        match.team_one_name_text,
        match.team_two_name_text
      );
      if (!teams.firstId || !teams.secondId) throw new AppError("Both Playcode match teams must be synchronized first", 400);
      const result = await syncModel.upsertMatch({ ...match, id, team_one_name: teams.firstId, team_two_name: teams.secondId }, payload.operation);
      localId = result.id;
      linkedExisting = Boolean(result.linked_existing);
    } else {
      const existing = await syncModel.getMatch(id);
      if (!existing) throw new AppError("Playcode match mapping not found; reconcile this match before updating", 404);
      localId = existing.id;
      const fields = { status: "status", "live-status": "isLive" };
      if (payload.operation === "mark-past") await syncModel.updateMatchField(localId, "status", 2, match.userBy);
      else {
        const field = fields[payload.operation];
        const value = match[field];
        required(value, `match.${field}`);
        await syncModel.updateMatchField(localId, field, Number(value), match.userBy);
      }
    }
    await clearUpcomingMatchesCache();
    return { id, gaming_helper_match_id: localId, playcode_match_id: id, operation: payload.operation, linked_existing: linkedExisting };
  }
}

module.exports = new InternalSyncService();
