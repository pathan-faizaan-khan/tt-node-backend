/**
 * Express router defining authentication endpoints.
 */
import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import type { EnvConfig } from "../types/domain.js";

export function createAuthRouter(env: EnvConfig): Router {
  const router = Router();
  const controller = createAuthController(env);

  router.post("/signup", controller.signup);
  router.post("/login", controller.login);
  router.post("/refresh", controller.refresh);
  router.post("/logout", controller.logout);

  return router;
}
