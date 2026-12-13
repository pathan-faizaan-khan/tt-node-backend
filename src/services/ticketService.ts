/**
 * Ticket service encapsulating role-based queries, creation, workflow updates, and notes.
 */
import mongoose from "mongoose";
import { CATEGORIES, PRIORITIES, STATUSES } from "../config/constants.js";
import { getNextTicketCode } from "../db/models/Counter.js";
import { Ticket, type TicketDocument } from "../db/models/Ticket.js";
import { User } from "../db/models/User.js";
import type {
  AuthUser,
  CreateTicketBody,
  TicketCategory,
  TicketDto,
  TicketFilterQuery,
  TicketHistoryField,
  TicketPriority,
  TicketStatus,
  UpdateTicketBody,
} from "../types/domain.js";
import { ApiError } from "../utils/ApiError.js";
import { serializeTicket } from "../utils/serializers.js";

async function findTicketByIdentifier(
  identifier: string,
): Promise<TicketDocument | null> {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await Ticket.findById(identifier).populate(
      "assignedAgent",
      "name email role",
    );
    if (byId) {
      return byId;
    }
  }
  return Ticket.findOne({ code: identifier.toUpperCase() }).populate(
    "assignedAgent",
    "name email role",
  );
}

function canAccessTicket(ticket: TicketDocument, user: AuthUser): boolean {
  if (user.role === "agent") {
    return true;
  }
  return (
    ticket.customer.toString() === user.id ||
    ticket.customerEmail.toLowerCase() === user.email.toLowerCase()
  );
}

export async function listTickets(
  user: AuthUser,
  filters: TicketFilterQuery = {},
): Promise<TicketDto[]> {
  const query: Record<string, unknown> = {};

  if (user.role === "customer") {
    query.$or = [
      { customer: new mongoose.Types.ObjectId(user.id) },
      { customerEmail: user.email.toLowerCase() },
    ];
  }

  if (filters.status && filters.status !== "all") {
    query.status = filters.status;
  }

  if (filters.priority && filters.priority !== "all") {
    query.priority = filters.priority;
  }

  if (filters.category && filters.category !== "all") {
    query.category = filters.category;
  }

  if (filters.assignee === "unassigned") {
    query.assignedAgent = null;
  } else if (
    filters.assignee &&
    filters.assignee !== "all" &&
    mongoose.Types.ObjectId.isValid(filters.assignee)
  ) {
    query.assignedAgent = new mongoose.Types.ObjectId(filters.assignee);
  }

  const search = filters.search?.trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const searchFilter = {
      $or: [
        { code: regex },
        { title: regex },
        { customerName: regex },
        { customerEmail: regex },
      ],
    };
    if (query.$or) {
      query.$and = [{ $or: query.$or }, searchFilter];
      delete query.$or;
    } else {
      query.$or = searchFilter.$or;
    }
  }

  const tickets = await Ticket.find(query)
    .populate("assignedAgent", "name email role")
    .sort({ createdAt: -1 });

  return tickets.map((doc) => serializeTicket(doc));
}

export async function getTicketByIdentifier(
  identifier: string,
  user: AuthUser,
): Promise<TicketDto> {
  const ticket = await findTicketByIdentifier(identifier);
  if (!ticket || !canAccessTicket(ticket, user)) {
    throw new ApiError(404, "Ticket not found");
  }
  return serializeTicket(ticket);
}

export async function createTicket(
  payload: CreateTicketBody,
  user: AuthUser,
): Promise<TicketDto> {
  const title = payload.title?.trim() ?? "";
  const description = payload.description?.trim() ?? "";
  const priority = payload.priority ?? "Medium";
  const category = payload.category ?? "General";

  if (!title || !description) {
    throw new ApiError(400, "Title and description are required.");
  }

  if (!PRIORITIES.includes(priority)) {
    throw new ApiError(400, "Invalid priority value.");
  }

  if (!CATEGORIES.includes(category)) {
    throw new ApiError(400, "Invalid category value.");
  }

  let customerId = new mongoose.Types.ObjectId(user.id);
  let customerName = user.name;
  let customerEmail = user.email.toLowerCase();
  let assignedAgent: mongoose.Types.ObjectId | null = null;

  if (user.role === "agent") {
    customerName = payload.customerName?.trim() || user.name;
    customerEmail = payload.customerEmail?.trim().toLowerCase() || user.email;
    const existingCustomer = await User.findOne({ email: customerEmail });
    if (existingCustomer) {
      customerId = existingCustomer._id;
    }

    if (
      payload.assignedAgentId &&
      mongoose.Types.ObjectId.isValid(payload.assignedAgentId)
    ) {
      const agent = await User.findOne({
        _id: payload.assignedAgentId,
        role: "agent",
      });
      if (!agent) {
        throw new ApiError(400, "Assigned agent not found.");
      }
      assignedAgent = agent._id;
    }
  }

  const code = await getNextTicketCode();
  const created = await Ticket.create({
    code,
    title,
    description,
    customer: customerId,
    customerName,
    customerEmail,
    priority: priority as TicketPriority,
    status: STATUSES[0],
    category: category as TicketCategory,
    assignedAgent,
  });

  const populated = await Ticket.findById(created._id).populate(
    "assignedAgent",
    "name email role",
  );

  if (!populated) {
    throw new ApiError(500, "Ticket created but failed to reload.");
  }

  return serializeTicket(populated);
}

export async function updateTicket(
  identifier: string,
  payload: UpdateTicketBody,
  user: AuthUser,
): Promise<TicketDto> {
  if (user.role !== "agent") {
    throw new ApiError(403, "Only agents can update ticket workflow fields.");
  }

  const ticket = await findTicketByIdentifier(identifier);
  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  const actorId = new mongoose.Types.ObjectId(user.id);
  const recordChange = (
    field: TicketHistoryField,
    fromValue: string,
    toValue: string,
  ) => {
    if (fromValue !== toValue) {
      ticket.history.unshift({
        _id: new mongoose.Types.ObjectId(),
        changedBy: actorId,
        changedByName: user.name,
        changedByRole: user.role,
        field,
        fromValue,
        toValue,
        changedAt: new Date(),
      });
    }
  };

  if (payload.status !== undefined) {
    if (!STATUSES.includes(payload.status as TicketStatus)) {
      throw new ApiError(400, "Invalid status value.");
    }
    recordChange("status", ticket.status, payload.status);
    ticket.status = payload.status;
  }

  if (payload.priority !== undefined) {
    if (!PRIORITIES.includes(payload.priority as TicketPriority)) {
      throw new ApiError(400, "Invalid priority value.");
    }
    recordChange("priority", ticket.priority, payload.priority);
    ticket.priority = payload.priority;
  }

  if (payload.category !== undefined) {
    if (!CATEGORIES.includes(payload.category as TicketCategory)) {
      throw new ApiError(400, "Invalid category value.");
    }
    recordChange("category", ticket.category, payload.category);
    ticket.category = payload.category;
  }

  if (payload.assignedAgentId !== undefined) {
    const populatedAgent = ticket.assignedAgent as
      | { _id: mongoose.Types.ObjectId; name: string }
      | null;
    const fromName = populatedAgent?.name ?? "Unassigned";

    if (payload.assignedAgentId === null || payload.assignedAgentId === "") {
      recordChange("assignedAgent", fromName, "Unassigned");
      ticket.assignedAgent = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(payload.assignedAgentId)) {
        throw new ApiError(400, "Invalid assigned agent identifier.");
      }
      const agent = await User.findOne({
        _id: payload.assignedAgentId,
        role: "agent",
      });
      if (!agent) {
        throw new ApiError(400, "Assigned agent not found.");
      }
      recordChange("assignedAgent", fromName, agent.name);
      ticket.assignedAgent = agent._id;
    }
  }

  await ticket.save();
  const updated = await Ticket.findById(ticket._id).populate(
    "assignedAgent",
    "name email role",
  );

  if (!updated) {
    throw new ApiError(404, "Ticket not found");
  }

  return serializeTicket(updated);
}

export async function addTicketNote(
  identifier: string,
  content: string | undefined,
  user: AuthUser,
): Promise<TicketDto> {
  const ticket = await findTicketByIdentifier(identifier);
  if (!ticket || !canAccessTicket(ticket, user)) {
    throw new ApiError(404, "Ticket not found");
  }

  const trimmed = content?.trim() ?? "";
  if (!trimmed) {
    throw new ApiError(400, "Note content is required.");
  }

  ticket.notes.push({
    _id: new mongoose.Types.ObjectId(),
    author: new mongoose.Types.ObjectId(user.id),
    authorName: user.name,
    authorRole: user.role,
    content: trimmed,
    createdAt: new Date(),
  });

  await ticket.save();
  const updated = await Ticket.findById(ticket._id).populate(
    "assignedAgent",
    "name email role",
  );

  if (!updated) {
    throw new ApiError(404, "Ticket not found");
  }

  return serializeTicket(updated);
}
