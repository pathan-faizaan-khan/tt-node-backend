/**
 * Agent lookup service returning support agent accounts for ticket assignment.
 */
import { User } from "../db/models/User.js";
import type { AuthUser } from "../types/domain.js";
import { serializeUser } from "../utils/serializers.js";

export async function listAgents(): Promise<AuthUser[]> {
  const agents = await User.find({ role: "agent" }).sort({ name: 1 });
  return agents.map(serializeUser);
}
