/**
 * JWT access token signing/verification and refresh token hashing/cookie helpers.
 */
import { createHash, randomBytes } from "node:crypto";
import type { Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { AuthUser, UserRole } from "../types/domain.js";

export const REFRESH_COOKIE_NAME = "tt_refresh_token";
const ACCESS_EXPIRES_IN = "15m";
export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AccessTokenClaims extends JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
}

export function signAccessToken(user: AuthUser, accessSecret: string): string {
  return jwt.sign(
    {
      email: user.email,
      name: user.name,
      role: user.role,
    },
    accessSecret,
    {
      subject: user.id,
      expiresIn: ACCESS_EXPIRES_IN,
    },
  );
}

export function verifyAccessToken(
  token: string,
  accessSecret: string,
): AccessTokenClaims {
  const decoded = jwt.verify(token, accessSecret);
  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.sub !== "string" ||
    typeof decoded.email !== "string" ||
    typeof decoded.name !== "string" ||
    (decoded.role !== "agent" && decoded.role !== "customer")
  ) {
    throw new Error("Invalid token payload");
  }
  return decoded as AccessTokenClaims;
}

export function generateRawRefreshToken(): string {
  return randomBytes(48).toString("hex");
}

export function hashRefreshToken(
  rawToken: string,
  refreshSecret: string,
): string {
  return createHash("sha256")
    .update(`${rawToken}:${refreshSecret}`)
    .digest("hex");
}

export function setRefreshCookie(
  res: Response,
  rawToken: string,
  nodeEnv: string,
): void {
  res.cookie(REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: nodeEnv === "production",
    maxAge: REFRESH_TTL_MS,
  });
}

export function clearRefreshCookie(res: Response, nodeEnv: string): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: nodeEnv === "production",
  });
}
