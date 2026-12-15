require("dotenv").config({ quiet: true });
const fs = require("node:fs");
const assert = require("node:assert/strict");
const mysql = require("mysql2/promise");

async function main() {
  const mappingPath = process.argv[2];
  const apply = process.argv.includes("--apply");
  assert(mappingPath && !mappingPath.startsWith("--"), "Usage: node scripts/repair-playcode-match-mappings.js verified-mappings.json [--apply]");
  const mappings = JSON.parse(fs.readFileSync(mappingPath, "utf8"));
  assert(Array.isArray(mappings) && mappings.length > 0, "Provide a nonempty array of verified mappings");
  const localIds = new Set();
  const sourceIds = new Set();
  for (const mapping of mappings) {
    for (const key of ["gaming_helper_match_id", "playcode_match_id", "team_one_name", "team_two_name"]) {
      assert(Number.isSafeInteger(mapping[key]) && mapping[key] > 0, `Invalid ${key}`);
    }
    assert(typeof mapping.match_name === "string" && mapping.match_name.trim(), "match_name is required");
    assert(/^\d{4}-\d{2}-\d{2}$/.test(mapping.match_date), "match_date must be YYYY-MM-DD");
    assert(typeof mapping.evidence === "string" && mapping.evidence.trim(), "Describe the verified source record or sync-log evidence");
    assert(!localIds.has(mapping.gaming_helper_match_id) && !sourceIds.has(mapping.playcode_match_id), "Duplicate IDs in mapping file");
    localIds.add(mapping.gaming_helper_match_id);
    sourceIds.add(mapping.playcode_match_id);
  }
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "gaming_rewamp",
    dateStrings: true,
    connectTimeout: 10000
  });
  const audit = [];
  try {
    await connection.beginTransaction();
    for (const mapping of mappings) {
      const [rows] = await connection.execute(
        "SELECT id, match_name, match_date, team_one_name, team_two_name, playcode_match_id FROM tbl_upcoming_match WHERE id = ? FOR UPDATE",
        [mapping.gaming_helper_match_id]
      );
      const row = rows[0];
      assert(row, `Local match ${mapping.gaming_helper_match_id} not found`);
      assert(row.match_name === mapping.match_name && String(row.match_date).slice(0, 10) === mapping.match_date && Number(row.team_one_name) === mapping.team_one_name && Number(row.team_two_name) === mapping.team_two_name,
        `Record identity mismatch for local match ${row.id}; no repair applied`);
      assert(row.playcode_match_id == null || Number(row.playcode_match_id) === mapping.playcode_match_id, `Local match ${row.id} already has a different mapping`);
      const [conflicts] = await connection.execute(
        "SELECT id FROM tbl_upcoming_match WHERE playcode_match_id = ? AND id != ? FOR UPDATE",
        [mapping.playcode_match_id, row.id]
      );
      assert(conflicts.length === 0, `Playcode match ${mapping.playcode_match_id} is already mapped elsewhere`);
      audit.push({ ...mapping, previous_playcode_match_id: row.playcode_match_id, action: row.playcode_match_id == null ? "backfill" : "already-mapped" });
      if (apply && row.playcode_match_id == null) {
        await connection.execute(
          "UPDATE tbl_upcoming_match SET playcode_match_id = ? WHERE id = ? AND playcode_match_id IS NULL",
          [mapping.playcode_match_id, row.id]
        );
      }
    }
    if (apply) {
      const auditPath = `${mappingPath}.${Date.now()}.audit.json`;
      fs.writeFileSync(auditPath, JSON.stringify({ status: "prepared", audit }, null, 2), { flag: "wx" });
      await connection.commit();
      fs.writeFileSync(auditPath, JSON.stringify({ status: "committed", audit }, null, 2));
      console.log(`Committed mapping repair. Audit: ${auditPath}`);
    } else {
      await connection.rollback();
      console.log(JSON.stringify({ mode: "dry-run", audit }, null, 2));
    }
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
  if (apply) {
    const { connectRedis } = require("../config/redis");
    const { clearUpcomingMatchesCache } = require("../utils/cacheHelper");
    const client = await connectRedis();
    try { await clearUpcomingMatchesCache(); }
    finally { if (client?.isOpen) await client.quit(); }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
