/**
 * Express 404 and centralized error-handling middlewares.
 */
import type { ErrorRequestHandler, RequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new ApiError(404, "Endpoint not found"));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  const errObj = error as {
    name?: string;
    code?: number;
    message?: string;
  };

  if (errObj?.name === "ValidationError") {
    res.status(400).json({ message: errObj.message || "Validation error" });
    return;
  }

  if (errObj?.name === "CastError") {
    res.status(400).json({ message: "Invalid identifier format" });
    return;
  }

  if (errObj?.code === 11000) {
    res.status(409).json({ message: "Duplicate record conflict" });
    return;
  }

  res.status(500).json({
    message: errObj?.message || "Internal server error",
  });
};
