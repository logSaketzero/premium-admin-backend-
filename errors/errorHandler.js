module.exports = (error, _req, res, _next) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Internal server error";

  if (error.name === "MulterError") {
    statusCode = 400;

    if (error.code === "LIMIT_FILE_SIZE") {
      message = "File size must be less than 2MB";
    } else if (error.code === "LIMIT_UNEXPECTED_FILE") {
      message = "Invalid upload field";
    } else {
      message = error.message || "File upload error";
    }
  }

  // Handle custom file filter errors from multer
  if (error.message && error.message.includes("file") && error.statusCode === 400) {
    statusCode = 400;
    message = error.message;
  }

  if (statusCode === 500) {
    console.error(error);
    message = "Internal server error";
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data: {}
  });
};
