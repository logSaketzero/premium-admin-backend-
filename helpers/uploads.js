const multer = require("multer");
const path = require("path");

const allowedExtensions = new Set([
    ".jpeg",
    ".jpg",
    ".png",
    ".webp",
    ".mp3",
    ".wav",
    ".webm",
    ".m4a"
]);

const allowedMimeTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/webm",
    "audio/mp4",
    "audio/x-m4a",
]);

const storage = multer.diskStorage({

    destination: (req, file, cb) => {

        cb(null, "assets/uploads/tickets");
    },

    filename: (req, file, cb) => {

        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({

    storage,
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (allowedExtensions.has(extension) && allowedMimeTypes.has(file.mimetype)) {
            return cb(null, true);
        }

        const error = new Error("Only JPG, JPEG, PNG, WEBP, MP3, WAV, WEBM, M4A files are allowed");
        error.statusCode = 400;
        return cb(error);
    }
});

module.exports = upload;
