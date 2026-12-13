/**
 * Idempotent startup seed ensuring a single default admin/agent account exists.
 */
import bcrypt from "bcryptjs";
import type { EnvConfig } from "../types/domain.js";
import { User } from "./models/User.js";

export async function seedDefaultAdmin(
  env: Pick<EnvConfig, "adminName" | "adminEmail" | "adminPassword">,
): Promise<void> {
  const existingAdmin = await User.findOne({ role: "agent" }).lean();
  if (existingAdmin) {
    return;
  }

  const passwordHash = await bcrypt.hash(env.adminPassword, 12);

  try {
    await User.create({
      name: env.adminName,
      email: env.adminEmail,
      passwordHash,
      role: "agent",
    });
  } catch (error) {
    const isDuplicate =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000;
    if (!isDuplicate) {
      throw error;
    }
  }
}
