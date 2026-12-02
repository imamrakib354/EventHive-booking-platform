import type { ErrorRequestHandler } from "express";

export class AppError extends Error {
  constructor(public statusCode: number, message: string, public field?: string) {
    super(message);
  }
}

const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    if (err.field) {
      res.status(err.statusCode).json({
        success: false,
        message: "Validation Error",
        errors: [{ field: err.field, message: err.message }],
      });
      return;
    }
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: [{ field: "body", message: "Invalid JSON" }],
    });
    return;
  }
  if (err?.code === "23505") {
    res.status(409).json({ success: false, message: "Email already registered" });
    return;
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Internal Server Error" });
};

export default globalErrorHandler;
