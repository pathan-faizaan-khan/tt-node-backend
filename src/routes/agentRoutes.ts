/**
 * Express router defining authenticated agent listing endpoints.
 */
import { Router, type RequestHandler } from "express";
import { getAgents } from "../controllers/agentController.js";

export function createAgentRouter(requireAuth: RequestHandler): Router {
  const router = Router();
  router.use(requireAuth);
  router.get("/", getAgents);
  return router;
}
