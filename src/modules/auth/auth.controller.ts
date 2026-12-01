import type { Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const loginUser = async (req: Request, res: Response) => {
  const { token, refreshToken, user } = await authService.loginUserIntoDB(req.body);
  const production = process.env.NODE_ENV === "production" || !!process.env.VERCEL;
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: production,
    sameSite: production ? "none" : "lax",
    maxAge: 10 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  sendResponse(res, { statusCode: 200, success: true, message: "Login successful", data: { token, user } });
};

const signupUser = async (req: Request, res: Response) => {
  const result = await authService.signupUserIntoDB(req.body);
  sendResponse(res, { statusCode: 201, success: true, message: "User registered successfully", data: result });
};

const generateToken = async (req: Request, res: Response) => {
  const result = await authService.generateAccessToken(req.cookies?.refreshToken);
  sendResponse(res, { statusCode: 200, success: true, message: "Access token generated successfully!", data: result });
};

export const authController = { loginUser, signupUser, generateToken };
