/**
 * Authentication service handling customer-only signup, login, refresh rotation, and logout.
 */
import bcrypt from "bcryptjs";
import { RefreshToken } from "../db/models/RefreshToken.js";
import { User, type UserDocument } from "../db/models/User.js";
import type { AuthUser, EnvConfig } from "../types/domain.js";
import { ApiError } from "../utils/ApiError.js";
import { serializeUser } from "../utils/serializers.js";
import {
  REFRESH_TTL_MS,
  generateRawRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from "../utils/tokens.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthSessionResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

async function issueSessionTokens(
  userDoc: UserDocument,
  env: EnvConfig,
): Promise<AuthSessionResult> {
  const user = serializeUser(userDoc);
  const accessToken = signAccessToken(user, env.jwtAccessSecret);
  const rawRefreshToken = generateRawRefreshToken();
  const tokenHash = hashRefreshToken(rawRefreshToken, env.jwtRefreshSecret);

  await RefreshToken.create({
    user: userDoc._id,
    tokenHash,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  return { user, accessToken, refreshToken: rawRefreshToken };
}

export async function signupCustomer(
  input: { name?: string; email?: string; password?: string },
  env: EnvConfig,
): Promise<AuthSessionResult> {
  const trimmedName = input.name?.trim() ?? "";
  const normalizedEmail = input.email?.trim().toLowerCase() ?? "";
  const rawPassword = input.password ?? "";

  if (!trimmedName || !EMAIL_REGEX.test(normalizedEmail) || rawPassword.length < 6) {
    throw new ApiError(
      400,
      "Valid name, email address, and password (at least 6 characters) are required.",
    );
  }

  if (normalizedEmail === env.adminEmail) {
    throw new ApiError(403, "Admin accounts cannot be registered via signup.");
  }

  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(rawPassword, 12);
  const created = await User.create({
    name: trimmedName,
    email: normalizedEmail,
    passwordHash,
    role: "customer",
  });

  return issueSessionTokens(created, env);
}

export async function loginUser(
  input: { email?: string; password?: string },
  env: EnvConfig,
): Promise<AuthSessionResult> {
  const normalizedEmail = input.email?.trim().toLowerCase() ?? "";
  const rawPassword = input.password ?? "";

  if (!normalizedEmail || !rawPassword) {
    throw new ApiError(400, "Email and password are required.");
  }

  const userDoc = await User.findOne({ email: normalizedEmail }).select(
    "+passwordHash",
  );
  if (!userDoc) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isMatch = await bcrypt.compare(rawPassword, userDoc.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password.");
  }

  return issueSessionTokens(userDoc, env);
}

export async function refreshSession(
  rawToken: string | undefined,
  env: EnvConfig,
): Promise<AuthSessionResult> {
  if (!rawToken) {
    throw new ApiError(401, "No refresh session found.");
  }

  const tokenHash = hashRefreshToken(rawToken, env.jwtRefreshSecret);
  const existing = await RefreshToken.findOne({ tokenHash });

  if (!existing) {
    throw new ApiError(401, "Refresh token expired or invalid.");
  }

  if (existing.revokedAt) {
    await RefreshToken.updateMany(
      { user: existing.user, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new ApiError(401, "Refresh token has already been used.");
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(401, "Refresh token expired.");
  }

  const userDoc = await User.findById(existing.user);
  if (!userDoc) {
    throw new ApiError(401, "User account no longer exists.");
  }

  existing.revokedAt = new Date();
  await existing.save();

  return issueSessionTokens(userDoc, env);
}

export async function logoutUser(
  rawToken: string | undefined,
  env: EnvConfig,
): Promise<void> {
  if (!rawToken) {
    return;
  }
  const tokenHash = hashRefreshToken(rawToken, env.jwtRefreshSecret);
  await RefreshToken.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}
