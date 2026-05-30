const AppError = require("./AppError.js");

exports.catchError = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      console.error(err);

      return next(
        err instanceof AppError
          ? err
          : new AppError(err?.message || String(err) || "Unexpected error", err?.statusCode || 500)
      );
    });
  };
};