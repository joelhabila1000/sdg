"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPrivileged = exports.isAdmin = exports.isSuperAdmin = exports.SESSION_COOKIE_NAME = void 0;
exports.parseCookiesHeader = parseCookiesHeader;
exports.sessionCookieOptions = sessionCookieOptions;
exports.clearSessionCookie = clearSessionCookie;
exports.setSessionCookie = setSessionCookie;
exports.attachSession = attachSession;
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
const errors_1 = require("../utils/errors");
const tokens_1 = require("../utils/tokens");
const models_1 = require("../types/models");
exports.SESSION_COOKIE_NAME = env_1.config.SESSION_COOKIE_NAME;
function parseCookiesHeader(header) {
    const out = {};
    if (!header)
        return out;
    for (const part of header.split(";")) {
        const idx = part.indexOf("=");
        if (idx === -1)
            continue;
        const key = part.slice(0, idx).trim();
        const val = part.slice(idx + 1).trim();
        try {
            out[key] = decodeURIComponent(val);
        }
        catch {
            out[key] = val;
        }
    }
    return out;
}
function sessionCookieOptions(expires) {
    return {
        httpOnly: true,
        secure: env_1.config.isProd,
        sameSite: "lax",
        path: "/",
        ...(expires ? { expires } : {}),
    };
}
function clearSessionCookie(res) {
    res.clearCookie(exports.SESSION_COOKIE_NAME, sessionCookieOptions());
}
function setSessionCookie(res, token, expires) {
    res.cookie(exports.SESSION_COOKIE_NAME, token, sessionCookieOptions(expires));
}
/**
 * Attaches req.auth when a valid, unexpired session cookie is present.
 * Never rejects the request on its own.
 */
async function attachSession(req, res, next) {
    const raw = req.cookies?.[exports.SESSION_COOKIE_NAME];
    if (!raw || typeof raw !== "string") {
        next();
        return;
    }
    const session = await prisma_1.prisma.session.findUnique({
        where: { tokenHash: (0, tokens_1.sha256)(raw) },
        include: { user: true },
    });
    if (!session) {
        clearSessionCookie(res);
        next();
        return;
    }
    if (session.expiresAt.getTime() <= Date.now()) {
        await prisma_1.prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
        clearSessionCookie(res);
        next();
        return;
    }
    const user = session.user;
    if (!user.isActive || user.deletedAt) {
        await prisma_1.prisma.session.deleteMany({ where: { userId: user.id } }).catch(() => undefined);
        clearSessionCookie(res);
        next();
        return;
    }
    req.auth = {
        user: (0, models_1.toSafeUser)(user),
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
function requireAuth(req, _res, next) {
    if (!req.auth) {
        next((0, errors_1.unauthorized)());
        return;
    }
    next();
}
function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.auth) {
            next((0, errors_1.unauthorized)());
            return;
        }
        if (!roles.includes(req.auth.user.role)) {
            next((0, errors_1.forbidden)());
            return;
        }
        next();
    };
}
const isSuperAdmin = (role) => role === "SUPER_ADMIN";
exports.isSuperAdmin = isSuperAdmin;
const isAdmin = (role) => role === "ADMIN" || role === "SUPER_ADMIN";
exports.isAdmin = isAdmin;
const isPrivileged = (role) => role === "SUPER_ADMIN" || role === "ADMIN";
exports.isPrivileged = isPrivileged;
//# sourceMappingURL=auth.js.map