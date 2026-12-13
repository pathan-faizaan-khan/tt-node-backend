/**
 * Response serializers converting Mongoose User and Ticket documents into typed API DTOs.
 */
import type { Types } from "mongoose";
import type {
  ITicket,
  ITicketHistoryEntry,
  ITicketNote,
  TicketDocument,
} from "../db/models/Ticket.js";
import type { IUser, UserDocument } from "../db/models/User.js";
import type { AuthUser, TicketDto, UserRole } from "../types/domain.js";

interface PopulatedUserLike {
  _id: Types.ObjectId | string;
  name: string;
  email: string;
  role: UserRole;
}

type SerializableTicket =
  | TicketDocument
  | (Omit<ITicket, "assignedAgent"> & {
      _id: Types.ObjectId | string;
      assignedAgent?: PopulatedUserLike | Types.ObjectId | null;
      history?: ITicketHistoryEntry[];
      notes?: ITicketNote[];
    });

function isPopulatedUser(
  value: PopulatedUserLike | Types.ObjectId | null | undefined,
): value is PopulatedUserLike {
  return Boolean(
    value &&
    typeof value === "object" &&
    "name" in value &&
    "email" in value &&
    "role" in value,
  );
}

export function serializeUser(
  doc: UserDocument | (IUser & { _id: Types.ObjectId | string }) | PopulatedUserLike,
): AuthUser {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: doc.role,
  };
}

export function serializeTicket(doc: SerializableTicket): TicketDto {
  return {
    id: doc._id.toString(),
    code: doc.code,
    title: doc.title,
    description: doc.description,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail,
    priority: doc.priority,
    status: doc.status,
    category: doc.category,
    assignedAgent: isPopulatedUser(doc.assignedAgent)
      ? serializeUser(doc.assignedAgent)
      : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    history: (doc.history ?? []).map((entry) => ({
      id: entry._id.toString(),
      changedBy: entry.changedByName,
      changedByRole: entry.changedByRole,
      field: entry.field,
      fromValue: entry.fromValue,
      toValue: entry.toValue,
      changedAt: entry.changedAt.toISOString(),
    })),
    notes: (doc.notes ?? []).map((note) => ({
      id: note._id.toString(),
      authorName: note.authorName,
      authorRole: note.authorRole,
      content: note.content,
      createdAt: note.createdAt.toISOString(),
    })),
  };
}
