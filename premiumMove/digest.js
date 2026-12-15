// Fingerprint of a set of rows, worked out separately by Gaming Helper and by Premium and then compared: one
// changed, missing or extra value anywhere gives a different fingerprint. Same file on both sides.
const crypto = require("crypto");

const CHUNK = 500;

function createDigest(columns) {
  const hash = crypto.createHash("sha256");
  let count = 0;
  return {
    add(rows) {
      for (const row of rows) {
        hash.update(JSON.stringify(columns.map((c) => (row[c] === null || row[c] === undefined ? null : String(row[c])))));
        hash.update("\n");
        count += 1;
      }
    },
    result: () => ({ count, hash: hash.digest("hex") }),
  };
}

// The real (stored) columns of a table, always in the same order.
async function columnsOf(conn, tableName) {
  const [rows] = await conn.query(
    `SELECT column_name AS name FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND extra NOT LIKE '%GENERATED%'`,
    [tableName]
  );
  return rows.map((r) => r.name).sort();
}

const applySet = (rows, set) => (set ? rows.map((row) => ({ ...row, ...set })) : rows);

async function idsOf(conn, table, params) {
  const [rows] = await conn.query(
    `SELECT \`${table.pk}\` AS id FROM \`${table.name}\` WHERE ${table.where} ORDER BY \`${table.pk}\``,
    params
  );
  return rows.map((r) => r.id);
}

async function rowsByIds(conn, table, columns, ids) {
  if (!ids.length) return [];
  const [rows] = await conn.query(
    `SELECT ${columns.map((c) => `\`${c}\``).join(", ")} FROM \`${table.name}\` WHERE \`${table.pk}\` IN (?) ORDER BY \`${table.pk}\``,
    [ids]
  );
  return applySet(rows, table.set);
}

async function tableDigest(conn, table, columns, params) {
  const ids = await idsOf(conn, table, params);
  const digest = createDigest(columns);
  for (let i = 0; i < ids.length; i += CHUNK) {
    digest.add(await rowsByIds(conn, table, columns, ids.slice(i, i + CHUNK)));
  }
  return digest.result();
}

module.exports = { CHUNK, createDigest, columnsOf, idsOf, rowsByIds, tableDigest };
