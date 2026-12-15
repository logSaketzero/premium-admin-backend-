const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// "gh-" marks every file this system writes, so a filename generated here
// can never collide with one Playcode's uploader generates (it prefixes
// its own with "pc-") even if both land in the same synced folder. The
// random suffix also rules out two uploads on this same system colliding
// within the same millisecond.
const UPLOAD_SYSTEM_PREFIX = "gh";

const createUploader = (folderName) => {
  const uploadPath = `./assets/uploads/${folderName}/`;

  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
      cb(null, `${UPLOAD_SYSTEM_PREFIX}-${unique}${path.extname(file.originalname)}`);
    }
  });

  const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;

    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );

    const mimetype =
      file.mimetype === "image/jpeg" ||
      file.mimetype === "image/png" ||
      file.mimetype === "image/webp";

    if (extname && mimetype) {
      return cb(null, true);
    }

    cb(new Error("Only JPG, JPEG, PNG, WEBP files are allowed"));
  };

  return multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }
  , fileFilter });
};

module.exports = createUploader;