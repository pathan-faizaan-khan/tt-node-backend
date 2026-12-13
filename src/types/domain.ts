/**
 * Shared TypeScript interfaces, union types, and configuration contracts for the backend.
 */

export type UserRole = "agent" | "customer";

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export type TicketStatus =
  | "Open"
  | "In Progress"
  | "Awaiting Customer"
  | "Resolved"
  | "Closed";

export type TicketCategory = "Billing" | "Technical" | "Account" | "General";

export type TicketHistoryField =
  | "status"
  | "priority"
  | "assignedAgent"
  | "category";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface TicketHistoryEntryDto {
  id: string;
  changedBy: string;
  changedByRole: UserRole;
  field: TicketHistoryField;
  fromValue: string;
  toValue: string;
  changedAt: string;
}

export interface TicketNoteDto {
  id: string;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
}

export interface TicketDto {
  id: string;
  code: string;
  title: string;
  description: string;
  customerName: string;
  customerEmail: string;
  priority: TicketPriority;
  status: TicketStatus;
  category: TicketCategory;
  assignedAgent: AuthUser | null;
  createdAt: string;
  updatedAt: string;
  history: TicketHistoryEntryDto[];
  notes: TicketNoteDto[];
}

export interface EnvConfig {
  nodeEnv: string;
  port: number;
  corsOrigin: string;
  mongoUri: string;
  dbName: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export interface TicketFilterQuery {
  search?: string;
  status?: string;
  priority?: string;
  category?: string;
  assignee?: string;
}

export interface CreateTicketBody {
  title?: string;
  description?: string;
  customerName?: string;
  customerEmail?: string;
  priority?: TicketPriority;
  category?: TicketCategory;
  assignedAgentId?: string | null;
}

export interface UpdateTicketBody {
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assignedAgentId?: string | null;
}
