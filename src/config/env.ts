/**
 * Environment loader and validator reading root .env and src/.env.local configuration.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import type { EnvConfig } from "../types/domain.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(currentDir, "..");
const rootDir = path.resolve(srcDir, "..");

dotenv.config({ path: path.join(srcDir, ".env.local") });
dotenv.config({ path: path.join(rootDir, ".env.local") });
dotenv.config({ path: path.join(rootDir, ".env") });

function requireEnv(name: string, fallbackValue?: string): string {
  const value = fallbackValue ?? process.env[name];
  if (!value || !String(value).trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return String(value).trim();
}

export function loadEnv(): EnvConfig {
  const mongoUri = requireEnv(
    "MONGO_URL",
    process.env.MONGODB_URI || process.env.MONGO_URL,
  );
  const jwtAccessSecret = requireEnv("JWT_ACCESS_SECRET");
  const jwtRefreshSecret = requireEnv("JWT_REFRESH_SECRET");
  const adminEmail = requireEnv("ADMIN_EMAIL").toLowerCase();
  const adminPassword = requireEnv("ADMIN_PASSWORD");

  return {
    nodeEnv: process.env.NODE_ENV || "development",
    port: Number.parseInt(process.env.PORT || "5000", 10),
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
    mongoUri,
    dbName: process.env.MONGO_DB_NAME || "ticket-tracker",
    jwtAccessSecret,
    jwtRefreshSecret,
    adminName: process.env.ADMIN_NAME?.trim() || "Support Admin",
    adminEmail,
    adminPassword,
  };
}
