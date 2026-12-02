import bcrypt from "bcrypt";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { pool } from "../../db/db";
import config from "../../config";
import { AppError } from "../../middleware/globalErrorHandler";

function accessToken(user: { id: number; role: string }) {
  if (!config.jwt_secret) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({ id: user.id, role: user.role }, config.jwt_secret, {
    expiresIn: config.jwt_expires_in,
  } as SignOptions);
}

const loginUserIntoDB = async (payload: unknown) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Invalid request body", "body");
  }
  
  const { email, password } = payload as { email: unknown; password: unknown };

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new AppError(400, "Valid email is required", "email");

  if (typeof password !== "string" || !password)
    throw new AppError(400, "Password is required", "password");

  const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, "Invalid email or password");
  }
  if (!config.refresh_secret) throw new Error("JWT_REFRESH_SECRET is not configured");
  
  const token = accessToken(user);
  const refreshToken = jwt.sign({ id: user.id, role: user.role }, config.refresh_secret, {
    expiresIn: "10d",
  });

  return {
    token,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

const signupUserIntoDB = async (payload: unknown) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Invalid request body", "body");
  }
  const { name, email, password, role = "attendee" } = payload as {
    name: unknown;
    email: unknown;
    password: unknown;
    role?: unknown;
  };

  if (typeof name !== "string" || !name.trim() || name.length > 255)
    throw new AppError(400, "Valid name is required", "name");
  if (typeof email !== "string" || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new AppError(400, "Valid email is required", "email");
  if (typeof password !== "string" || !password)
    throw new AppError(400, "Password is required", "password");
  if (role !== "attendee" && role !== "organizer")
    throw new AppError(400, "Role must be attendee or organizer", "role");

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );
  return result.rows[0];
};

const generateAccessToken = async (token: unknown) => {
  if (typeof token !== "string" || !token) throw new AppError(401, "Unauthorized access");
  if (!config.refresh_secret) throw new Error("JWT_REFRESH_SECRET is not configured");
  let decoded: JwtPayload;

  try {
    const verified = jwt.verify(token, config.refresh_secret);
    if (typeof verified === "string" || !Number.isSafeInteger(verified.id) || verified.id <= 0) {
      throw new Error("Invalid payload");
    }
    decoded = verified;
  } catch {
    throw new AppError(401, "Unauthorized access");
  }

  const result = await pool.query("SELECT id, role FROM users WHERE id = $1", [decoded.id]);
  if (!result.rows[0]) throw new AppError(401, "Unauthorized access");
  return { accessToken: accessToken(result.rows[0]) };
};

export const authService = { loginUserIntoDB, signupUserIntoDB, generateAccessToken };
