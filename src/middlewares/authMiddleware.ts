/**
 * Express JWT authentication and role-based access control middlewares.
 */
import type { RequestHandler } from "express";
import { User } from "../db/models/User.js";
import type { EnvConfig } from "../types/domain.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { serializeUser } from "../utils/serializers.js";
import { verifyAccessToken } from "../utils/tokens.js";

export interface AuthMiddlewares {
  requireAuth: RequestHandler;
  requireAgent: RequestHandler;
}

export function createAuthMiddleware(env: EnvConfig): AuthMiddlewares {
  const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Unauthorized");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, "Unauthorized");
    }

    let sub: string;
    try {
      const payload = verifyAccessToken(token, env.jwtAccessSecret);
      sub = payload.sub;
    } catch {
      throw new ApiError(401, "Invalid or expired access token");
    }

    const userDoc = await User.findById(sub);
    if (!userDoc) {
      throw new ApiError(401, "User account not found");
    }

    req.user = serializeUser(userDoc);
    next();
  });

  const requireAgent: RequestHandler = (req, _res, next) => {
    if (!req.user || req.user.role !== "agent") {
      throw new ApiError(403, "Admin or agent permissions required");
    }
    next();
  };

  return { requireAuth, requireAgent };
}
