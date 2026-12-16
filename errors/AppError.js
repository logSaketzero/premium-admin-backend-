// This is a custom error class
class AppError extends Error {

  // This runs when we create a new error
  constructor(message, statusCode = 500) {

    // Set the error message
    super(message);

    // Set the error name
    this.name = "AppError";

    // Set the status code (like 404, 401, 500)
    this.statusCode = statusCode;
  }
}

// Export so we can use it in other files
module.exports = AppError;