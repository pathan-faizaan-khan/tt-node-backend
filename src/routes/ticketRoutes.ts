/**
 * Express router defining role-protected ticket and note endpoints.
 */
import { Router, type RequestHandler } from "express";
import {
  createTicket,
  getTicket,
  getTickets,
  postTicketNote,
  updateTicket,
} from "../controllers/ticketController.js";

export function createTicketRouter(
  requireAuth: RequestHandler,
  requireAgent: RequestHandler,
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get("/", getTickets);
  router.post("/", createTicket);
  router.get("/:id", getTicket);
  router.patch("/:id", requireAgent, updateTicket);
  router.post("/:id/notes", postTicketNote);

  return router;
}
