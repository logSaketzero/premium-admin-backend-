const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const AppError = require("../errors/AppError");
const model = require("../models/premiumMemberModel");

const MOVE_ID = /^[0-9a-f-]{36}$/;
const FILE = /^(user|admin)\/([a-z_]+)\/([^/\\]+)$/;
const FOLDERS = {
  user: ["profile", "common", "deposit", "deposit_log", "tickets", "ticket"],
  admin: ["deposit", "add_wd_screenshots", "withdrawal", "tickets"],
};
// Never anything a browser would run, such as .html or .svg
const EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".pdf", ".mp4", ".m4v", ".mov", ".3gp", ".webm", ".mp3", ".m4a", ".ogg", ".wav"];

const roots = () => ({
  user: process.env.PREMIUM_USER_UPLOADS || path.join(__dirname, "../../user-api/uploads"),
  admin: path.join(__dirname, "../assets/uploads"),
});

function ids(source) {
  const userId = Number(source.userId);
  if (!Number.isInteger(userId) || userId <= 0 || !MOVE_ID.test(String(source.moveId))) {
    throw new AppError("A valid user and move are required.", 400);
  }
  return { userId, moveId: String(source.moveId) };
}

const isList = (value, max) => Array.isArray(value) && value.length > 0 && value.length <= max;

const handle = (work) => async (req, res, next) => {
  try {
    res.json((await work(req)) || { ok: true });
  } catch (error) {
    if (!(error instanceof AppError)) console.error("Premium move Controller Error =>", error);
    next(error);
  }
};

module.exports = {
  begin: handle((req) =>
    model.begin({
      ...ids(req.body),
      previousCategory: req.body.previousCategory ? String(req.body.previousCategory).slice(0, 20) : null,
      markedBy: req.body.markedBy ? String(req.body.markedBy).trim().slice(0, 100) || null : null,
    })
  ),

  rows: handle((req) => {
    const { table, columns, rows } = req.body;
    if (!isList(columns, 200) || !isList(rows, 500)) throw new AppError("Columns and rows are required.", 400);
    return model.saveRows({ ...ids(req.body), table, columns, rows });
  }),

  verify: handle((req) => model.verifyTable({ ...ids(req.body), table: req.body.table, columns: req.body.columns || [] })),

  activate: handle((req) => {
    const totals = req.body.totals || {};
    return model.activate({
      ...ids(req.body),
      totals: { rows: Number(totals.rows) || 0, files: Number(totals.files) || 0, missing: Number(totals.missing) || 0 },
    });
  }),

  abort: handle((req) => model.abort(ids(req.body))),

  file: handle(async (req) => {
    const move = ids({ userId: req.get("x-move-user"), moveId: req.get("x-move-id") });
    const match = FILE.exec(decodeURIComponent(req.get("x-move-file") || ""));
    if (!match || !FOLDERS[match[1]].includes(match[2]) || match[3].startsWith(".") || match[3].includes("\0")) {
      throw new AppError("This file name is not allowed.", 400);
    }
    const [, side, folder, name] = match;
    if (!EXTENSIONS.includes(path.extname(name).toLowerCase())) return { saved: false };
    if (!Buffer.isBuffer(req.body)) throw new AppError("The file is empty.", 400);
    await model.assertReceiving(move);

    const target = path.join(roots()[side], folder, name);
    const exists = await fs.access(target).then(() => true, () => false);
    if (!exists) {
      await fs.mkdir(path.dirname(target), { recursive: true });
      // Written under another name first, so a broken transfer never leaves half a file behind.
      const temporary = path.join(path.dirname(target), `.${crypto.randomUUID()}.part`);
      await fs.writeFile(temporary, req.body);
      await fs.rename(temporary, target);
    }
    return { saved: true };
  }),
};
