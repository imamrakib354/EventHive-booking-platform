import type { ErrorRequestHandler } from "express";
import sendResponse from "../utils/sendResponse";

// The assignment requires an AppError class for centralized error handling.
export class AppError extends Error {
  constructor(public statusCode: number, message: string, public field?: string) {
    super(message);
  }
}

const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    if (err.field) {
      sendResponse(res, {
        statusCode: err.statusCode,
        success: false,
        message: "Validation Error",
        errors: [{ field: err.field, message: err.message }],
      });
      return;
    }
    sendResponse(res, { statusCode: err.statusCode, success: false, message: err.message });
    return;
  }
  if (err instanceof SyntaxError && "body" in err) {
    sendResponse(res, {
      statusCode: 400,
      success: false,
      message: "Validation Error",
      errors: [{ field: "body", message: "Invalid JSON" }],
    });
    return;
  }
  if (err?.code === "23505") {
    sendResponse(res, { statusCode: 409, success: false, message: "Email already registered" });
    return;
  }
  console.error(err);
  sendResponse(res, { statusCode: 500, success: false, message: "Internal Server Error" });
};

export default globalErrorHandler;
