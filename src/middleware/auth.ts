import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db/db";
import type { Role } from "../types";

const auth = (role?: Role) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authorization = req.headers.authorization;

    if (!authorization) {
      return res.status(401).json({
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
      decoded = jwt.verify(token as string, config.jwt_secret) as JwtPayload;
    } catch {
      return res.status(401).json({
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
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      if (role && user.role !== role) {
        return res.status(403).json({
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
