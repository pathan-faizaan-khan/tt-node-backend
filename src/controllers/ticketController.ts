/**
 * Express ticket controllers handling listing, lookup, creation, updates, and notes.
 */
import * as ticketService from "../services/ticketService.js";
import type { TicketFilterQuery } from "../types/domain.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function readQueryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export const getTickets = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized");
  }
  const filters: TicketFilterQuery = {
    search: readQueryString(req.query.search),
    status: readQueryString(req.query.status),
    priority: readQueryString(req.query.priority),
    category: readQueryString(req.query.category),
    assignee: readQueryString(req.query.assignee),
  };
  const tickets = await ticketService.listTickets(req.user, filters);
  res.status(200).json({ tickets });
});

export const getTicket = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized");
  }
  const ticket = await ticketService.getTicketByIdentifier(
    readParam(req.params.id),
    req.user,
  );
  res.status(200).json({ ticket });
});

export const createTicket = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized");
  }
  const ticket = await ticketService.createTicket(req.body ?? {}, req.user);
  res.status(201).json({ ticket });
});

export const updateTicket = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized");
  }
  const ticket = await ticketService.updateTicket(
    readParam(req.params.id),
    req.body ?? {},
    req.user,
  );
  res.status(200).json({ ticket });
});

export const postTicketNote = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized");
  }
  const ticket = await ticketService.addTicketNote(
    readParam(req.params.id),
    req.body?.content as string | undefined,
    req.user,
  );
  res.status(201).json({ ticket });
});
