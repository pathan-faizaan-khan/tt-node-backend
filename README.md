# SupportDesk Backend (`tt-node-backend`)

Express 5 + TypeScript REST API for the Customer Support Ticket Tracker, backed by MongoDB and Mongoose. Handles authentication with JWT access tokens and rotating HTTP-only refresh tokens, role-based access control, ticket management, change history tracking, and ticket notes. Designed for deployment on Render.

## Tech Stack

- Node.js (ESM), TypeScript
- Express 5
- MongoDB with Mongoose
- `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `dotenv`

## Project Structure

```text
src/
  index.ts                 Single application entrypoint and Express setup
  config/
    constants.ts           Domain enums (roles, priorities, statuses, categories)
    env.ts                 Environment loading and validation
  db/
    connect.ts             Mongoose connection helper
    seedAdmin.ts           Idempotent startup seed for the single admin/agent
    models/
      User.ts              Users with unique email and single-agent partial index
      RefreshToken.ts      Hashed refresh tokens with TTL expiry and revocation
      Counter.ts           Atomic sequence generator for TKT-* ticket codes
      Ticket.ts            Tickets with customer/agent refs, history log, and notes
  middlewares/
    authMiddleware.ts      Bearer JWT verification and role guards
    errorMiddleware.ts     404 and centralized error formatting
  routes/                  Express routers (/api/auth, /api/agents, /api/tickets)
  controllers/             Request/response handlers
  services/                Business logic and MongoDB queries
  utils/                   Token helpers, DTO serializers, ApiError, asyncHandler
  types/                   Domain interfaces and Express Request augmentation
```

## Database Schema and Relationships

- **User**: `name`, `email` (unique), `passwordHash` (`select: false`), `role` (`"agent" | "customer"`). A partial unique index `{ role: 1 }` where `role === "agent"` enforces at the database level that only one admin/agent account can exist.
- **RefreshToken**: `user` (`ObjectId` ref `User`), `tokenHash` (SHA-256), `expiresAt` (TTL index for automatic cleanup), `revokedAt`.
- **Counter**: Atomic sequence counter producing sequential ticket codes (`TKT-1001`, `TKT-1002`, ...).
- **Ticket**: `code`, `title`, `description`, `customer` (`ObjectId` ref `User`), `customerName`, `customerEmail`, `priority`, `status`, `category`, `assignedAgent` (`ObjectId` ref `User` or `null`), plus embedded `history` (who changed what field, from/to values, timestamp) and `notes` (author, role, content, timestamp).

## API Endpoints

- `GET /health` - health check (`{ ok: true }`)
- `POST /api/auth/signup` - customer-only registration
- `POST /api/auth/login` - login for customers and the seeded admin/agent
- `POST /api/auth/refresh` - rotates refresh token cookie and issues a new access token
- `POST /api/auth/logout` - revokes active refresh token and clears cookie
- `GET /api/agents` - lists agent accounts (authenticated)
- `GET /api/tickets` - lists all tickets for agents, or only own tickets for customers
- `POST /api/tickets` - creates a ticket
- `GET /api/tickets/:id` - fetches a ticket by MongoDB `_id` or `TKT-*` code (ownership checked for customers)
- `PATCH /api/tickets/:id` - agent-only update of `status`, `priority`, `category`, or `assignedAgentId` (records history)
- `POST /api/tickets/:id/notes` - appends a timestamped note (agents or ticket-owning customer)

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` (or `.env`) from `.env.example`:

```bash
cp .env.example .env.local
```

Configure `MONGO_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

3. Run in development mode (`tsx watch`):

```bash
npm run dev
```

On startup, the server connects to MongoDB and seeds the single default admin/agent account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if no `agent` exists yet.

### Available Scripts

- `npm run dev` - watch and run TypeScript directly via `tsx`
- `npm run typecheck` - run `tsc --noEmit`
- `npm run build` - compile TypeScript to `dist/`
- `npm start` - run compiled `dist/index.js`

## Deploying to Render

1. Push `tt-node-backend` to GitHub (`.gitignore` excludes `node_modules/`, `dist/`, and `.env*`).
2. Create a new **Web Service** on Render connected to the repository:
   - **Runtime**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
3. Configure Environment Variables on Render:
   - `NODE_ENV=production`
   - `CORS_ORIGIN=https://<your-vercel-app>.vercel.app` (comma-separate multiple origins if needed)
   - `MONGO_URL` (MongoDB Atlas connection string)
   - `MONGO_DB_NAME=ticket-tracker`
   - `JWT_ACCESS_SECRET`
   - `JWT_REFRESH_SECRET`
   - `ADMIN_NAME`
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD`

Note: Render automatically injects `PORT`; `src/index.ts` binds to `0.0.0.0` on `env.port` and enables `trust proxy` for Render's TLS reverse proxy.

## Design Decisions and Trade-Offs

- **Single Seeded Admin/Agent Enforced at Schema + Service Levels**: Public sign-up always assigns `role: "customer"`, and MongoDB enforces at most one `agent` account via a partial unique index. The trade-off is that adding multiple support agents later requires removing that partial unique index and adding an admin invite/management flow.
- **Refresh Token Rotation with Reuse Detection**: Refresh tokens are stored as SHA-256 hashes in MongoDB and rotated on every `/api/auth/refresh` call. If a previously revoked refresh token is presented again, all active refresh tokens for that user are revoked.
- **Embedded History & Notes Subdocuments**: Storing `history` and `notes` inside the `Ticket` document makes ticket detail reads and atomic updates simple without extra joins. If tickets accumulate thousands of comments over time, moving `notes` and `history` to separate paginated collections would scale better.
- **Server-Side Startup Admin Seeding**: Seeding idempotently during server boot avoids requiring manual shell access on Render free-tier instances.

## What I Would Improve With More Time

- **Automated Test Suite**: Add Vitest + Supertest + `mongodb-memory-server` integration tests covering auth rotation, RBAC boundaries, and ticket lifecycle updates.
- **Schema Validation Middleware**: Add `zod` request schemas in middleware to return structured field-level validation errors.
- **Rate Limiting & Security Headers**: Add `helmet` and `express-rate-limit` on `/api/auth/*` endpoints to protect login and signup routes.
- **Multi-Agent Support & Pagination**: Support creating additional support agents via admin endpoints and add cursor/limit pagination to `GET /api/tickets`.
