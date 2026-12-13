/**
 * Express Request augmentation attaching the authenticated user profile.
 */
import type { AuthUser } from "./domain.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
