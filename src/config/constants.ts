/**
 * Domain enum constants shared across Mongoose schemas, services, and validators.
 */
import type {
  TicketCategory,
  TicketHistoryField,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "../types/domain.js";

export const USER_ROLES: readonly UserRole[] = ["agent", "customer"];

export const PRIORITIES: readonly TicketPriority[] = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

export const STATUSES: readonly TicketStatus[] = [
  "Open",
  "In Progress",
  "Awaiting Customer",
  "Resolved",
  "Closed",
];

export const CATEGORIES: readonly TicketCategory[] = [
  "Billing",
  "Technical",
  "Account",
  "General",
];

export const HISTORY_FIELDS: readonly TicketHistoryField[] = [
  "status",
  "priority",
  "assignedAgent",
  "category",
];
