"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPassword = exports.hashPassword = void 0;
exports.login = login;
exports.verifyMfaLogin = verifyMfaLogin;
exports.logout = logout;
exports.me = me;
exports.updateProfile = updateProfile;
exports.changePassword = changePassword;
exports.forgotPassword = forgotPassword;
exports.resetPassword = resetPassword;
exports.mfaSetup = mfaSetup;
exports.mfaEnable = mfaEnable;
exports.mfaDisable = mfaDisable;
const argon2_1 = __importDefault(require("argon2"));
const otplib_1 = require("otplib");
const qrcode_1 = __importDefault(require("qrcode"));
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
const auth_1 = require("../middleware/auth");
const csrf_1 = require("../middleware/csrf");
const validate_1 = require("../middleware/validate");
const errors_1 = require("../utils/errors");
const tokens_1 = require("../utils/tokens");
const audit_1 = require("../utils/audit");
const models_1 = require("../types/models");
const schemas_1 = require("../validators/schemas");
const contentAccess_1 = require("../services/contentAccess");
const ARGON_OPTIONS = {
    type: argon2_1.default.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
};
const hashPassword = (password) => argon2_1.default.hash(password, ARGON_OPTIONS);
exports.hashPassword = hashPassword;
const verifyPassword = (hash, password) => argon2_1.default.verify(hash, password);
exports.verifyPassword = verifyPassword;
let dummyHashPromise = null;
const getDummyHash = () => {
    if (!dummyHashPromise) {
        dummyHashPromise = (0, exports.hashPassword)("dummy-password-for-timing-equalisation");
    }
    return dummyHashPromise;
};
const MFA_COOKIE_NAME = "acu_sdg_mfa_challenge";
const MFA_ISSUER = "ACU SDG Portal";
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const mfaCookieOptions = () => ({
    httpOnly: true,
    secure: env_1.config.isProd,
    sameSite: "lax",
    path: "/",
});
async function sessionPayload(user, csrfToken) {
    const sdgIds = user.role === "SDG_COORDINATOR" ? await (0, contentAccess_1.getCoordinatorSdgIds)(user.id) : [];
    return { user: (0, models_1.toSafeUser)(user), csrfToken, sdgIds };
}
async function finalizeLogin(req, res, user) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + env_1.config.sessionTtlMs);
    const rawToken = (0, tokens_1.generateToken)(32);
    const csrfToken = (0, tokens_1.generateToken)(24);
    await prisma_1.prisma.user.update({
        where: { id: user.id },
        data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginAt: now,
        },
    });
    // Opportunistic cleanup of expired sessions for this user
    await prisma_1.prisma.session
        .deleteMany({ where: { userId: user.id, expiresAt: { lt: now } } })
        .catch(() => undefined);
    await prisma_1.prisma.session.create({
        data: {
            tokenHash: (0, tokens_1.sha256)(rawToken),
            csrfToken,
            userId: user.id,
            ip: req.ip ?? null,
            userAgent: req.get("user-agent")?.slice(0, 500) ?? null,
            expiresAt,
        },
    });
    res.cookie(auth_1.SESSION_COOKIE_NAME, rawToken, {
        httpOnly: true,
        secure: env_1.config.isProd,
        sameSite: "lax",
        path: "/",
        expires: expiresAt,
    });
    (0, csrf_1.setCsrfCookie)(res, csrfToken);
    // Clear any pending MFA challenge
    res.clearCookie(MFA_COOKIE_NAME, mfaCookieOptions());
    await (0, audit_1.logActivity)({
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
async function login(req, res) {
    const input = (0, validate_1.body)(req);
    const user = await prisma_1.prisma.user.findUnique({ where: { email: input.email } });
    if (!user || user.deletedAt || !user.isActive) {
        // Equalise timing with a dummy verification
        await (0, exports.verifyPassword)(await getDummyHash(), input.password).catch(() => false);
        await (0, audit_1.logActivity)({
            actorEmail: input.email,
            action: "auth.login_failed",
            entity: "session",
            details: { reason: "unknown_account" },
            ip: req.ip ?? null,
            userAgent: req.get("user-agent") ?? null,
        });
        throw new errors_1.AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        const minutes = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000));
        throw new errors_1.AppError(423, "ACCOUNT_LOCKED", `Too many failed login attempts. Your account is locked for ${minutes} more minute(s).`);
    }
    const valid = await (0, exports.verifyPassword)(user.passwordHash, input.password);
    if (!valid) {
        const attempts = user.failedLoginAttempts + 1;
        const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                failedLoginAttempts: shouldLock ? 0 : attempts,
                lockedUntil: shouldLock
                    ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
                    : user.lockedUntil,
            },
        });
        await (0, audit_1.logActivity)({
            userId: user.id,
            actorEmail: user.email,
            action: "auth.login_failed",
            entity: "session",
            details: { reason: "bad_password", attempts, locked: shouldLock },
            ip: req.ip ?? null,
            userAgent: req.get("user-agent") ?? null,
        });
        throw new errors_1.AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }
    if (user.mfaEnabled) {
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { failedLoginAttempts: 0, lockedUntil: null },
        });
        const challenge = (0, tokens_1.signMfaChallenge)(user.id);
        res.cookie(MFA_COOKIE_NAME, challenge, {
            ...mfaCookieOptions(),
            maxAge: env_1.config.mfaChallengeTtlMs,
        });
        res.json({ data: { mfaRequired: true } });
        return;
    }
    await finalizeLogin(req, res, user);
}
async function verifyMfaLogin(req, res) {
    const { code } = (0, validate_1.body)(req);
    const challengeToken = req.cookies?.[MFA_COOKIE_NAME];
    const userId = (0, tokens_1.verifyMfaChallenge)(challengeToken);
    if (!userId) {
        throw new errors_1.AppError(401, "MFA_CHALLENGE_EXPIRED", "Your verification session has expired. Please sign in again.");
    }
    const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt || !user.isActive || !user.mfaEnabled || !user.mfaSecret) {
        throw (0, errors_1.unauthorized)();
    }
    const verified = otplib_1.authenticator.verify({ token: code, secret: user.mfaSecret });
    if (!verified) {
        await (0, audit_1.logActivity)({
            userId: user.id,
            actorEmail: user.email,
            action: "auth.mfa_failed",
            entity: "session",
            ip: req.ip ?? null,
            userAgent: req.get("user-agent") ?? null,
        });
        throw new errors_1.AppError(401, "INVALID_MFA_CODE", "Invalid authenticator code");
    }
    await finalizeLogin(req, res, user);
}
async function logout(req, res) {
    if (req.auth) {
        await prisma_1.prisma.session
            .deleteMany({ where: { id: req.auth.session.id } })
            .catch(() => undefined);
        await (0, audit_1.logRequestActivity)(req, "auth.logout", "session", req.auth.session.id);
    }
    (0, auth_1.clearSessionCookie)(res);
    (0, csrf_1.clearCsrfCookie)(res);
    res.clearCookie(MFA_COOKIE_NAME, mfaCookieOptions());
    res.json({ data: { success: true } });
}
async function me(req, res) {
    if (!req.auth) {
        res.json({ data: { authenticated: false, user: null, csrfToken: null, sdgIds: [] } });
        return;
    }
    const sdgIds = req.auth.user.role === "SDG_COORDINATOR"
        ? await (0, contentAccess_1.getCoordinatorSdgIds)(req.auth.user.id)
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
async function updateProfile(req, res) {
    const { name } = (0, validate_1.body)(req);
    if (!req.auth)
        throw (0, errors_1.unauthorized)();
    const user = await prisma_1.prisma.user.update({
        where: { id: req.auth.user.id },
        data: { name },
    });
    await (0, audit_1.logRequestActivity)(req, "auth.profile_updated", "user", user.id);
    res.json({ data: { user: (0, models_1.toSafeUser)(user) } });
}
async function changePassword(req, res) {
    if (!req.auth)
        throw (0, errors_1.unauthorized)();
    const input = (0, validate_1.body)(req);
    const user = await prisma_1.prisma.user.findUnique({ where: { id: req.auth.user.id } });
    if (!user)
        throw (0, errors_1.unauthorized)();
    const valid = await (0, exports.verifyPassword)(user.passwordHash, input.currentPassword);
    if (!valid) {
        throw (0, errors_1.badRequest)("Current password is incorrect");
    }
    const passwordHash = await (0, exports.hashPassword)(input.newPassword);
    await prisma_1.prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    // Invalidate all sessions after a password change.
    await prisma_1.prisma.session.deleteMany({ where: { userId: user.id } });
    await prisma_1.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
    });
    await (0, audit_1.logActivity)({
        userId: user.id,
        actorEmail: user.email,
        action: "auth.password_changed",
        entity: "user",
        entityId: user.id,
        ip: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
    });
    (0, auth_1.clearSessionCookie)(res);
    (0, csrf_1.clearCsrfCookie)(res);
    res.json({ data: { success: true } });
}
async function forgotPassword(req, res) {
    const { email } = (0, validate_1.body)(req);
    const generic = {
        message: "If an account exists for that email address, password reset instructions have been generated.",
    };
    const user = await prisma_1.prisma.user.findUnique({ where: { email } });
    if (user && user.isActive && !user.deletedAt) {
        const rawToken = (0, tokens_1.generateToken)(32);
        await prisma_1.prisma.passwordResetToken.create({
            data: {
                tokenHash: (0, tokens_1.sha256)(rawToken),
                userId: user.id,
                expiresAt: new Date(Date.now() + 60 * 60 * 1000),
            },
        });
        const clientOrigin = env_1.config.CLIENT_ORIGIN.replace(/\/+$/, "");
        const resetUrl = `${clientOrigin}/reset-password?token=${rawToken}`;
        // NOTE: Email delivery is intentionally not wired to a third-party provider
        // in this codebase. In development the link is printed to the server log.
        // In production, configure an email provider and send `resetUrl` to the
        // user's email address. Administrators can also reset passwords directly
        // from the admin dashboard.
        if (!env_1.config.isProd) {
            console.log(`[auth] Password reset link for ${user.email}: ${resetUrl}`);
        }
        else {
            console.log(`[auth] Password reset requested for ${user.email} (configure email delivery to send the link)`);
        }
        await (0, audit_1.logActivity)({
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
async function resetPassword(req, res) {
    const input = (0, validate_1.body)(req);
    const tokenHash = (0, tokens_1.sha256)(input.token);
    const record = await prisma_1.prisma.passwordResetToken.findUnique({
        where: { tokenHash },
        include: { user: true },
    });
    if (!record ||
        record.usedAt ||
        record.expiresAt.getTime() < Date.now() ||
        !record.user.isActive ||
        record.user.deletedAt) {
        throw (0, errors_1.badRequest)("This password reset link is invalid or has expired.");
    }
    const passwordHash = await (0, exports.hashPassword)(input.newPassword);
    await prisma_1.prisma.$transaction([
        prisma_1.prisma.user.update({
            where: { id: record.userId },
            data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
        }),
        prisma_1.prisma.passwordResetToken.update({
            where: { id: record.id },
            data: { usedAt: new Date() },
        }),
        prisma_1.prisma.passwordResetToken.updateMany({
            where: { userId: record.userId, usedAt: null },
            data: { usedAt: new Date() },
        }),
        prisma_1.prisma.session.deleteMany({ where: { userId: record.userId } }),
    ]);
    await (0, audit_1.logActivity)({
        userId: record.userId,
        actorEmail: record.user.email,
        action: "auth.password_reset",
        entity: "user",
        entityId: record.userId,
        ip: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
    });
    (0, auth_1.clearSessionCookie)(res);
    (0, csrf_1.clearCsrfCookie)(res);
    res.json({ data: { success: true } });
}
// ───────────────────────────── MFA management ─────────────────────────────
async function mfaSetup(req, res) {
    if (!req.auth)
        throw (0, errors_1.unauthorized)();
    if (req.auth.user.mfaEnabled) {
        throw (0, errors_1.badRequest)("Multi-factor authentication is already enabled. Disable it before setting up again.");
    }
    const user = await prisma_1.prisma.user.findUnique({ where: { id: req.auth.user.id } });
    if (!user)
        throw (0, errors_1.unauthorized)();
    const secret = otplib_1.authenticator.generateSecret();
    const otpauthUrl = otplib_1.authenticator.keyuri(user.email, MFA_ISSUER, secret);
    const qrDataUrl = await qrcode_1.default.toDataURL(otpauthUrl, { width: 240, margin: 1 });
    await prisma_1.prisma.user.update({
        where: { id: user.id },
        data: { mfaSecret: secret, mfaEnabled: false },
    });
    res.json({ data: { secret, otpauthUrl, qrDataUrl } });
}
async function mfaEnable(req, res) {
    if (!req.auth)
        throw (0, errors_1.unauthorized)();
    const { code } = (0, validate_1.body)(req);
    const user = await prisma_1.prisma.user.findUnique({ where: { id: req.auth.user.id } });
    if (!user || !user.mfaSecret) {
        throw (0, errors_1.badRequest)("Start multi-factor setup before enabling it.");
    }
    const verified = otplib_1.authenticator.verify({ token: code, secret: user.mfaSecret });
    if (!verified) {
        throw new errors_1.AppError(400, "INVALID_MFA_CODE", "The authenticator code is incorrect. Check your device clock and try again.");
    }
    const updated = await prisma_1.prisma.user.update({
        where: { id: user.id },
        data: { mfaEnabled: true },
    });
    await (0, audit_1.logRequestActivity)(req, "auth.mfa_enabled", "user", user.id);
    res.json({ data: { user: (0, models_1.toSafeUser)(updated) } });
}
async function mfaDisable(req, res) {
    if (!req.auth)
        throw (0, errors_1.unauthorized)();
    const { password } = (0, validate_1.body)(req);
    const user = await prisma_1.prisma.user.findUnique({ where: { id: req.auth.user.id } });
    if (!user)
        throw (0, errors_1.unauthorized)();
    const valid = await (0, exports.verifyPassword)(user.passwordHash, password);
    if (!valid)
        throw (0, errors_1.badRequest)("Password is incorrect");
    const updated = await prisma_1.prisma.user.update({
        where: { id: user.id },
        data: { mfaEnabled: false, mfaSecret: null },
    });
    await (0, audit_1.logRequestActivity)(req, "auth.mfa_disabled", "user", user.id);
    res.json({ data: { user: (0, models_1.toSafeUser)(updated) } });
}
// Silence unused import warnings for helpers referenced only by types
void tokens_1.safeEqual;
void validate_1.params;
void schemas_1.mfaCodeSchema;
void schemas_1.mfaDisableSchema;
void schemas_1.loginSchema;
void schemas_1.changePasswordSchema;
void schemas_1.forgotPasswordSchema;
void schemas_1.resetPasswordSchema;
void schemas_1.updateProfileSchema;
//# sourceMappingURL=authController.js.map