import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/errors";

type Source = "body" | "query" | "params";

export function validate(schema: ZodType, source: Source = "body") {
  return (req: Request, res: Response, next: NextFunction): void => {
    const input = source === "body" ? req.body : source === "query" ? req.query : req.params;
    const result = schema.safeParse(input ?? {});

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      next(new AppError(400, "VALIDATION_ERROR", "Request validation failed", details));
      return;
    }

    if (!req.validated) req.validated = {};
    req.validated[source] = result.data;
    next();
  };
}

export function body<T>(req: Request): T {
  return (req.validated?.body ?? {}) as T;
}

export function query<T>(req: Request): T {
  return (req.validated?.query ?? req.query ?? {}) as T;
}

export function params<T>(req: Request): T {
  return (req.validated?.params ?? req.params ?? {}) as T;
}
