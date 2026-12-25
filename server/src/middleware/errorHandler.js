export function errorHandler(error, _req, res, _next) {
  if (error.name === "ZodError")
    return res
      .status(400)
      .json({
        error: "Invalid request",
        details: error.issues.map(({ path, message }) => ({
          path: path.join("."),
          message,
        })),
      });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res
    .status(status)
    .json({
      error: status >= 500 ? "Internal server error" : error.message,
      ...(error.product ? { product: error.product } : {}),
    });
}
