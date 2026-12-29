import type { NextFunction, Request, Response } from "express";
import { config } from "../config/env";
import { AppError } from "../utils/errors";
import { generateToken, safeEqual } from "../utils/tokens";

export const CSRF_COOKIE_NAME = config.CSRF_COOKIE_NAME;
export const CSRF_HEADER_NAME = "x-csrf-token";

export function csrfCookieOptions() {
  return {
    httpOnly: false, // readable by the SPA to send in the X-CSRF-Token header
    secure: config.isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge: config.sessionTtlMs,
  };
}

export function setCsrfCookie(res: Response, token: string): void {
  res.cookie(CSRF_COOKIE_NAME, token, csrfCookieOptions());
}

export function clearCsrfCookie(res: Response): void {
  res.clearCookie(CSRF_COOKIE_NAME, csrfCookieOptions());
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Issues a CSRF cookie to visitors who do not have one yet so the SPA can
 * perform safe form submissions (contact / newsletter / login).
 */
export function ensureCsrfCookie(req: Request, res: Response, next: NextFunction): void {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (!existing || typeof existing !== "string" || existing.length < 16) {
    const token = generateToken(24);
    setCsrfCookie(res, token);
    if (!req.cookies) req.cookies = {};
    req.cookies[CSRF_COOKIE_NAME] = token;
  }
  next();
}

/**
 * Double-submit cookie CSRF protection. For state-changing requests the
 * `X-CSRF-Token` header must match the CSRF cookie. When a session exists,
 * the cookie must also match the token bound to that session (rotated on
 * every login).
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (
    !cookieToken ||
    typeof cookieToken !== "string" ||
    !headerToken ||
    !safeEqual(String(cookieToken), headerToken)
  ) {
    next(
      new AppError(403, "CSRF_FAILED", "Invalid or missing CSRF token. Refresh the page and try again.")
    );
    return;
  }

  if (req.auth && !safeEqual(req.auth.session.csrfToken, headerToken)) {
    next(new AppError(403, "CSRF_FAILED", "Session CSRF token mismatch. Refresh the page and try again."));
    return;
  }

  next();
}
