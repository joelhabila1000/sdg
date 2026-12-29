import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import multer from "multer";
import { AppError } from "../utils/errors";
import { config } from "../config/env";

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: `Route ${req.method} ${req.path} not found` },
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const isSize = err.code === "LIMIT_FILE_SIZE";
    res.status(isSize ? 413 : 400).json({
      error: {
        code: isSize ? "FILE_TOO_LARGE" : "UPLOAD_ERROR",
        message: isSize ? "Uploaded file exceeds the size limit" : err.message,
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        error: { code: "CONFLICT", message: "A record with these details already exists" },
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "Resource not found" } });
      return;
    }
  }

  const httpStatus = (err as { status?: unknown } | null)?.status;
  if (typeof httpStatus === "number" && httpStatus >= 400 && httpStatus < 500) {
    res.status(httpStatus).json({
      error: {
        code: "NOT_FOUND",
        message: httpStatus === 404 ? "Resource not found" : "Request could not be completed",
      },
    });
    return;
  }

  console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred. Please try again later.",
      ...(config.isDev && err instanceof Error ? { details: err.message } : {}),
    },
  });
}
