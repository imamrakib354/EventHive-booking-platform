import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db/db";
import type { Role } from "../types";
import sendResponse from "../utils/sendResponse";

const auth = (role?: Role) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authorization = req.headers.authorization;

    if (!authorization) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Unauthorized access",
      });
    }

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : authorization;

    if (!config.jwt_secret) {
      return next(new Error("JWT_SECRET is not configured"));
    }

    let decoded: JwtPayload;
    try {
      const verified = jwt.verify(token, config.jwt_secret);
      if (typeof verified === "string" || !Number.isSafeInteger(verified.id) || verified.id <= 0 ||
          (verified.role !== "attendee" && verified.role !== "organizer")) {
        throw new Error("Invalid token payload");
      }
      decoded = verified;
    } catch {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Unauthorized access",
      });
    }

    try {
      const result = await pool.query(
        "SELECT id, role FROM users WHERE id = $1",
        [decoded.id],
      );
      const user = result.rows[0];

      if (!user) {
        return sendResponse(res, {
          statusCode: 404,
          success: false,
          message: "User not found",
        });
      }

      if (role && user.role !== role) {
        return sendResponse(res, {
          statusCode: 403,
          success: false,
          message: "Forbidden",
        });
      }

      req.user = { id: user.id, role: user.role };
      return next();
    } catch (error) {
      return next(error);
    }
  };
};

export default auth;
