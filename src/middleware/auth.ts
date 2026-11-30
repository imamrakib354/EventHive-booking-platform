import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config";

const auth = () => {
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

    try {
      jwt.verify(token, config.jwt_secret);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }

    return next();
  };
};

export default auth;
