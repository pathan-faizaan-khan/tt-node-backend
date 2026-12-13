/**
 * Single backend entrypoint configuring Express middleware, routes, MongoDB, admin seed, and HTTP server.
 */
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { loadEnv } from "./config/env.js";
import { connectToDatabase } from "./db/connect.js";
import { seedDefaultAdmin } from "./db/seedAdmin.js";
import { createAuthMiddleware } from "./middlewares/authMiddleware.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorMiddleware.js";
import { createAgentRouter } from "./routes/agentRoutes.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createTicketRouter } from "./routes/ticketRoutes.js";

async function startServer(): Promise<void> {
  const env = loadEnv();
  await connectToDatabase(env.mongoUri, env.dbName);
  await seedDefaultAdmin(env);

  const app = express();
  const { requireAuth, requireAgent } = createAuthMiddleware(env);
  const allowedOrigins = env.corsOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.set("trust proxy", 1);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Not allowed by CORS"));
      },
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use("/api/auth", createAuthRouter(env));
  app.use("/api/agents", createAgentRouter(requireAuth));
  app.use("/api/tickets", createTicketRouter(requireAuth, requireAgent));

  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = app.listen(env.port, "0.0.0.0", () => {
    console.log(`tt-node-backend listening on port ${env.port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("Failed to start tt-node-backend:", error);
  process.exit(1);
});
