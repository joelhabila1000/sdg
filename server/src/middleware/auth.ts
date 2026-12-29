import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { config } from "../config/env";
import { forbidden, unauthorized } from "../utils/errors";
import { sha256 } from "../utils/tokens";
import { toSafeUser } from "../types/models";

export const SESSION_COOKIE_NAME = config.SESSION_COOKIE_NAME;

export function parseCookiesHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function sessionCookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    secure: config.isProd,
    sameSite: "lax" as const,
    path: "/",
    ...(expires ? { expires } : {}),
  };
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
}

export function setSessionCookie(res: Response, token: string, expires: Date): void {
  res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions(expires));
}

/**
 * Attaches req.auth when a valid, unexpired session cookie is present.
 * Never rejects the request on its own.
 */
export async function attachSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const raw = req.cookies?.[SESSION_COOKIE_NAME];
  if (!raw || typeof raw !== "string") {
    next();
    return;
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(raw) },
    include: { user: true },
  });

  if (!session) {
    clearSessionCookie(res);
    next();
    return;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    clearSessionCookie(res);
    next();
    return;
  }

  const user = session.user;
  if (!user.isActive || user.deletedAt) {
    await prisma.session.deleteMany({ where: { userId: user.id } }).catch(() => undefined);
    clearSessionCookie(res);
    next();
    return;
  }

  req.auth = {
    user: toSafeUser(user),
    session: {
      id: session.id,
      tokenHash: session.tokenHash,
      csrfToken: session.csrfToken,
      userId: session.userId,
      ip: session.ip,
      userAgent: session.userAgent,
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
    },
  };
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(unauthorized());
    return;
  }
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(unauthorized());
      return;
    }
    if (!roles.includes(req.auth.user.role)) {
      next(forbidden());
      return;
    }
    next();
  };
}

export const isSuperAdmin = (role: Role): boolean => role === "SUPER_ADMIN";
export const isAdmin = (role: Role): boolean => role === "ADMIN" || role === "SUPER_ADMIN";
export const isPrivileged = (role: Role): boolean => role === "SUPER_ADMIN" || role === "ADMIN";
