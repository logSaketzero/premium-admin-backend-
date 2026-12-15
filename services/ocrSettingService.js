const ocrSettingModel = require("../models/ocrSettingModel");
const AppError = require("../errors/AppError");

const ENGINES = ["python", "google"];

// What the user backend uses when the row is missing or unreadable
const DEFAULT_ENGINE = "python";

// Thrown by MySQL/MariaDB while migrations/20261013-ocr-engine-setting.sql has not been run yet.
const guardMissingTable = (error) => {
  if (error && error.code === "ER_NO_SUCH_TABLE") {
    throw new AppError(
      "The OCR engine setting is not set up on this database yet. Run migrations/20261013-ocr-engine-setting.sql first.",
      503
    );
  }
  throw error;
};

// The migration seeds the row, so it normally exists. If it was deleted by hand, the user
// backend uses the default engine - report the same thing here.
const toData = (row) => ({
  engine: row && ENGINES.includes(row.engine) ? row.engine : DEFAULT_ENGINE,
  engines: ENGINES,
  updatedBy: row ? row.updated_by_name || null : null,
  updatedAt: row ? row.updated_at : null,
});

class OcrSettingService {
  async get() {
    const row = await ocrSettingModel.get().catch(guardMissingTable);
    return {
      success: true,
      message: "OCR engine setting fetched successfully",
      data: toData(row),
    };
  }

  async set(engine, adminId) {
    await ocrSettingModel.set(engine, adminId).catch(guardMissingTable);
    const row = await ocrSettingModel.get();
    return {
      success: true,
      message: `OCR engine set to ${engine === "google" ? "Google" : "Python"}`,
      data: toData(row),
    };
  }
}

module.exports = new OcrSettingService();
