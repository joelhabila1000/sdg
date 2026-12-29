import type { Request, Response } from "express";
import type { User } from "@prisma/client";
import argon2 from "argon2";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { prisma } from "../config/prisma";
import { config } from "../config/env";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
} from "../middleware/auth";
import { clearCsrfCookie, setCsrfCookie } from "../middleware/csrf";
import { body, params } from "../middleware/validate";
import { AppError, badRequest, unauthorized } from "../utils/errors";
import { generateToken, safeEqual, sha256, signMfaChallenge, verifyMfaChallenge } from "../utils/tokens";
import { logActivity, logRequestActivity } from "../utils/audit";
import { toSafeUser, type SafeUser } from "../types/models";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  mfaDisableSchema,
  resetPasswordSchema,
  updateProfileSchema,
  type LoginInput,
} from "../validators/schemas";
import { getCoordinatorSdgIds } from "../services/contentAccess";

const ARGON_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export const hashPassword = (password: string): Promise<string> =>
  argon2.hash(password, ARGON_OPTIONS);

export const verifyPassword = (hash: string, password: string): Promise<boolean> =>
  argon2.verify(hash, password);

let dummyHashPromise: Promise<string> | null = null;
const getDummyHash = (): Promise<string> => {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword("dummy-password-for-timing-equalisation");
  }
  return dummyHashPromise;
};

const MFA_COOKIE_NAME = "acu_sdg_mfa_challenge";
const MFA_ISSUER = "ACU SDG Portal";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const mfaCookieOptions = () => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: "lax" as const,
  path: "/",
});

async function sessionPayload(user: User, csrfToken: string) {
  const sdgIds = user.role === "SDG_COORDINATOR" ? await getCoordinatorSdgIds(user.id) : [];
  return { user: toSafeUser(user), csrfToken, sdgIds };
}

async function finalizeLogin(req: Request, res: Response, user: User) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.sessionTtlMs);
  const rawToken = generateToken(32);
  const csrfToken = generateToken(24);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: now,
    },
  });

  // Opportunistic cleanup of expired sessions for this user
  await prisma.session
    .deleteMany({ where: { userId: user.id, expiresAt: { lt: now } } })
    .catch(() => undefined);

  await prisma.session.create({
    data: {
      tokenHash: sha256(rawToken),
      csrfToken,
      userId: user.id,
      ip: req.ip ?? null,
      userAgent: req.get("user-agent")?.slice(0, 500) ?? null,
      expiresAt,
    },
  });

  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  setCsrfCookie(res, csrfToken);

  // Clear any pending MFA challenge
  res.clearCookie(MFA_COOKIE_NAME, mfaCookieOptions());

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "auth.login",
    entity: "session",
    ip: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  });

  const data = await sessionPayload(user, csrfToken);
  res.json({ data: { mfaRequired: false, ...data } });
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = body<LoginInput>(req);

  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (!user || user.deletedAt || !user.isActive) {
    // Equalise timing with a dummy verification
    await verifyPassword(await getDummyHash(), input.password).catch(() => false);
    await logActivity({
      actorEmail: input.email,
      action: "auth.login_failed",
      entity: "session",
      details: { reason: "unknown_account" },
      ip: req.ip ?? null,
      userAgent: req.get("user-agent") ?? null,
    });
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000));
    throw new AppError(
      423,
      "ACCOUNT_LOCKED",
      `Too many failed login attempts. Your account is locked for ${minutes} more minute(s).`
    );
  }

  const valid = await verifyPassword(user.passwordHash, input.password);

  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: shouldLock ? 0 : attempts,
        lockedUntil: shouldLock
          ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
          : user.lockedUntil,
      },
    });
    await logActivity({
      userId: user.id,
      actorEmail: user.email,
      action: "auth.login_failed",
      entity: "session",
      details: { reason: "bad_password", attempts, locked: shouldLock },
      ip: req.ip ?? null,
      userAgent: req.get("user-agent") ?? null,
    });
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  if (user.mfaEnabled) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
    const challenge = signMfaChallenge(user.id);
    res.cookie(MFA_COOKIE_NAME, challenge, {
      ...mfaCookieOptions(),
      maxAge: config.mfaChallengeTtlMs,
    });
    res.json({ data: { mfaRequired: true } });
    return;
  }

  await finalizeLogin(req, res, user);
}

export async function verifyMfaLogin(req: Request, res: Response): Promise<void> {
  const { code } = body<{ code: string }>(req);
  const challengeToken = req.cookies?.[MFA_COOKIE_NAME];
  const userId = verifyMfaChallenge(challengeToken);

  if (!userId) {
    throw new AppError(401, "MFA_CHALLENGE_EXPIRED", "Your verification session has expired. Please sign in again.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt || !user.isActive || !user.mfaEnabled || !user.mfaSecret) {
    throw unauthorized();
  }

  const verified = authenticator.verify({ token: code, secret: user.mfaSecret });
  if (!verified) {
    await logActivity({
      userId: user.id,
      actorEmail: user.email,
      action: "auth.mfa_failed",
      entity: "session",
      ip: req.ip ?? null,
      userAgent: req.get("user-agent") ?? null,
    });
    throw new AppError(401, "INVALID_MFA_CODE", "Invalid authenticator code");
  }

  await finalizeLogin(req, res, user);
}

export async function logout(req: Request, res: Response): Promise<void> {
  if (req.auth) {
    await prisma.session
      .deleteMany({ where: { id: req.auth.session.id } })
      .catch(() => undefined);
    await logRequestActivity(req, "auth.logout", "session", req.auth.session.id);
  }
  clearSessionCookie(res);
  clearCsrfCookie(res);
  res.clearCookie(MFA_COOKIE_NAME, mfaCookieOptions());
  res.json({ data: { success: true } });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    res.json({ data: { authenticated: false, user: null, csrfToken: null, sdgIds: [] } });
    return;
  }
  const sdgIds =
    req.auth.user.role === "SDG_COORDINATOR"
      ? await getCoordinatorSdgIds(req.auth.user.id)
      : [];
  res.json({
    data: {
      authenticated: true,
      user: req.auth.user,
      csrfToken: req.auth.session.csrfToken,
      sdgIds,
    },
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const { name } = body<{ name: string }>(req);
  if (!req.auth) throw unauthorized();
  const user = await prisma.user.update({
    where: { id: req.auth.user.id },
    data: { name },
  });
  await logRequestActivity(req, "auth.profile_updated", "user", user.id);
  res.json({ data: { user: toSafeUser(user) } });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  if (!req.auth) throw unauthorized();
  const input = body<{ currentPassword: string; newPassword: string }>(req);

  const user = await prisma.user.findUnique({ where: { id: req.auth.user.id } });
  if (!user) throw unauthorized();

  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) {
    throw badRequest("Current password is incorrect");
  }

  const passwordHash = await hashPassword(input.newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  // Invalidate all sessions after a password change.
  await prisma.session.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  await logActivity({
    userId: user.id,
    actorEmail: user.email,
    action: "auth.password_changed",
    entity: "user",
    entityId: user.id,
    ip: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  });

  clearSessionCookie(res);
  clearCsrfCookie(res);
  res.json({ data: { success: true } });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = body<{ email: string }>(req);
  const generic = {
    message: "If an account exists for that email address, password reset instructions have been generated.",
  };

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive && !user.deletedAt) {
    const rawToken = generateToken(32);
    await prisma.passwordResetToken.create({
      data: {
        tokenHash: sha256(rawToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const clientOrigin = config.CLIENT_ORIGIN.replace(/\/+$/, "");
    const resetUrl = `${clientOrigin}/reset-password?token=${rawToken}`;

    // NOTE: Email delivery is intentionally not wired to a third-party provider
    // in this codebase. In development the link is printed to the server log.
    // In production, configure an email provider and send `resetUrl` to the
    // user's email address. Administrators can also reset passwords directly
    // from the admin dashboard.
    if (!config.isProd) {
      console.log(`[auth] Password reset link for ${user.email}: ${resetUrl}`);
    } else {
      console.log(`[auth] Password reset requested for ${user.email} (configure email delivery to send the link)`);
    }

    await logActivity({
      userId: user.id,
      actorEmail: user.email,
      action: "auth.password_reset_requested",
      entity: "user",
      entityId: user.id,
      ip: req.ip ?? null,
      userAgent: req.get("user-agent") ?? null,
    });
  }

  res.json({ data: generic });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const input = body<{ token: string; newPassword: string }>(req);
  const tokenHash = sha256(input.token);

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !record ||
    record.usedAt ||
    record.expiresAt.getTime() < Date.now() ||
    !record.user.isActive ||
    record.user.deletedAt
  ) {
    throw badRequest("This password reset link is invalid or has expired.");
  }

  const passwordHash = await hashPassword(input.newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.session.deleteMany({ where: { userId: record.userId } }),
  ]);

  await logActivity({
    userId: record.userId,
    actorEmail: record.user.email,
    action: "auth.password_reset",
    entity: "user",
    entityId: record.userId,
    ip: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  });

  clearSessionCookie(res);
  clearCsrfCookie(res);
  res.json({ data: { success: true } });
}

// ───────────────────────────── MFA management ─────────────────────────────

export async function mfaSetup(req: Request, res: Response): Promise<void> {
  if (!req.auth) throw unauthorized();
  if (req.auth.user.mfaEnabled) {
    throw badRequest("Multi-factor authentication is already enabled. Disable it before setting up again.");
  }

  const user = await prisma.user.findUnique({ where: { id: req.auth.user.id } });
  if (!user) throw unauthorized();

  const secret = authenticator.generateSecret();
  const otpauthUrl = authenticator.keyuri(user.email, MFA_ISSUER, secret);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { width: 240, margin: 1 });

  await prisma.user.update({
    where: { id: user.id },
    data: { mfaSecret: secret, mfaEnabled: false },
  });

  res.json({ data: { secret, otpauthUrl, qrDataUrl } });
}

export async function mfaEnable(req: Request, res: Response): Promise<void> {
  if (!req.auth) throw unauthorized();
  const { code } = body<{ code: string }>(req);

  const user = await prisma.user.findUnique({ where: { id: req.auth.user.id } });
  if (!user || !user.mfaSecret) {
    throw badRequest("Start multi-factor setup before enabling it.");
  }

  const verified = authenticator.verify({ token: code, secret: user.mfaSecret });
  if (!verified) {
    throw new AppError(400, "INVALID_MFA_CODE", "The authenticator code is incorrect. Check your device clock and try again.");
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: true },
  });

  await logRequestActivity(req, "auth.mfa_enabled", "user", user.id);
  res.json({ data: { user: toSafeUser(updated) } });
}

export async function mfaDisable(req: Request, res: Response): Promise<void> {
  if (!req.auth) throw unauthorized();
  const { password } = body<{ password: string }>(req);

  const user = await prisma.user.findUnique({ where: { id: req.auth.user.id } });
  if (!user) throw unauthorized();

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) throw badRequest("Password is incorrect");

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: false, mfaSecret: null },
  });

  await logRequestActivity(req, "auth.mfa_disabled", "user", user.id);
  res.json({ data: { user: toSafeUser(updated) } });
}

// Silence unused import warnings for helpers referenced only by types
void safeEqual;
void params;
void mfaCodeSchema;
void mfaDisableSchema;
void loginSchema;
void changePasswordSchema;
void forgotPasswordSchema;
void resetPasswordSchema;
void updateProfileSchema;
