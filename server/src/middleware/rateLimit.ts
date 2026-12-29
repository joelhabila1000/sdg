import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";

const json429 = (message: string) => (_req: Request, res: Response) => {
  res.status(429).json({ error: { code: "RATE_LIMITED", message } });
};

const base = {
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
};

/** General API limiter. */
export const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 600,
  handler: json429("Too many requests. Please slow down and try again shortly."),
});

/** Login limiter — tighter than the general limiter. */
export const loginLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 12,
  skipSuccessfulRequests: true,
  handler: json429("Too many login attempts. Please wait 15 minutes and try again."),
});

/** Public form submissions (contact, newsletter). */
export const formLimiter = rateLimit({
  ...base,
  windowMs: 10 * 60 * 1000,
  limit: 10,
  handler: json429("Too many submissions. Please try again later."),
});

/** Password reset requests. */
export const passwordResetLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 6,
  handler: json429("Too many password reset requests. Please try again later."),
});

/** Upload limiter. */
export const uploadLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 120,
  handler: json429("Too many uploads. Please try again later."),
});
