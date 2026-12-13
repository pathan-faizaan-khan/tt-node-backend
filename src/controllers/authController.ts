/**
 * Express authentication controllers handling signup, login, refresh rotation, and logout.
 */
import type { RequestHandler } from "express";
import * as authService from "../services/authService.js";
import type { EnvConfig } from "../types/domain.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  REFRESH_COOKIE_NAME,
  clearRefreshCookie,
  setRefreshCookie,
} from "../utils/tokens.js";

interface AuthController {
  signup: RequestHandler;
  login: RequestHandler;
  refresh: RequestHandler;
  logout: RequestHandler;
}

export function createAuthController(env: EnvConfig): AuthController {
  return {
    signup: asyncHandler(async (req, res) => {
      const { user, accessToken, refreshToken } =
        await authService.signupCustomer(req.body ?? {}, env);
      setRefreshCookie(res, refreshToken, env.nodeEnv);
      res.status(201).json({ user, accessToken });
    }),

    login: asyncHandler(async (req, res) => {
      const { user, accessToken, refreshToken } = await authService.loginUser(
        req.body ?? {},
        env,
      );
      setRefreshCookie(res, refreshToken, env.nodeEnv);
      res.status(200).json({ user, accessToken });
    }),

    refresh: asyncHandler(async (req, res) => {
      const rawToken =
        (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
        (req.body?.refreshToken as string | undefined);
      try {
        const { user, accessToken, refreshToken } =
          await authService.refreshSession(rawToken, env);
        setRefreshCookie(res, refreshToken, env.nodeEnv);
        res.status(200).json({ user, accessToken });
      } catch (error) {
        clearRefreshCookie(res, env.nodeEnv);
        throw error;
      }
    }),

    logout: asyncHandler(async (req, res) => {
      const rawToken =
        (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
        (req.body?.refreshToken as string | undefined);
      await authService.logoutUser(rawToken, env);
      clearRefreshCookie(res, env.nodeEnv);
      res.status(200).json({ ok: true });
    }),
  };
}
