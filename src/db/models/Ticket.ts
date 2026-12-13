/**
 * Mongoose Ticket schema with user relationships, status/field change history log, and timestamped notes.
 */
import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";
import {
  CATEGORIES,
  HISTORY_FIELDS,
  PRIORITIES,
  STATUSES,
  USER_ROLES,
} from "../../config/constants.js";
import type {
  TicketCategory,
  TicketHistoryField,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "../../types/domain.js";

export interface ITicketHistoryEntry {
  _id: Types.ObjectId;
  changedBy: Types.ObjectId;
  changedByName: string;
  changedByRole: UserRole;
  field: TicketHistoryField;
  fromValue: string;
  toValue: string;
  changedAt: Date;
}

export interface ITicketNote {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: Date;
}

export interface ITicket {
  code: string;
  title: string;
  description: string;
  customer: Types.ObjectId;
  customerName: string;
  customerEmail: string;
  priority: TicketPriority;
  status: TicketStatus;
  category: TicketCategory;
  assignedAgent: Types.ObjectId | null;
  history: ITicketHistoryEntry[];
  notes: ITicketNote[];
  createdAt: Date;
  updatedAt: Date;
}

export type TicketDocument = HydratedDocument<ITicket>;

const ticketHistorySchema = new Schema<ITicketHistoryEntry>(
  {
    changedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changedByName: {
      type: String,
      required: true,
    },
    changedByRole: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    field: {
      type: String,
      enum: HISTORY_FIELDS,
      required: true,
    },
    fromValue: {
      type: String,
      required: true,
    },
    toValue: {
      type: String,
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

const ticketNoteSchema = new Schema<ITicketNote>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
    },
    authorRole: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

const ticketSchema = new Schema<ITicket>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      required: true,
      default: "Medium",
      index: true,
    },
    status: {
      type: String,
      enum: STATUSES,
      required: true,
      default: "Open",
      index: true,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
      default: "General",
      index: true,
    },
    assignedAgent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    history: {
      type: [ticketHistorySchema],
      default: [],
    },
    notes: {
      type: [ticketNoteSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

export const Ticket: Model<ITicket> =
  mongoose.models.Ticket ?? mongoose.model<ITicket>("Ticket", ticketSchema);
