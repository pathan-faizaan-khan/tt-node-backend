/**
 * Express controller returning agent accounts for ticket assignment.
 */
import * as agentService from "../services/agentService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getAgents = asyncHandler(async (_req, res) => {
  const agents = await agentService.listAgents();
  res.status(200).json({ agents });
});
