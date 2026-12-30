"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CSRF_HEADER_NAME = exports.CSRF_COOKIE_NAME = void 0;
exports.csrfCookieOptions = csrfCookieOptions;
exports.setCsrfCookie = setCsrfCookie;
exports.clearCsrfCookie = clearCsrfCookie;
exports.ensureCsrfCookie = ensureCsrfCookie;
exports.csrfProtection = csrfProtection;
const env_1 = require("../config/env");
const errors_1 = require("../utils/errors");
const tokens_1 = require("../utils/tokens");
exports.CSRF_COOKIE_NAME = env_1.config.CSRF_COOKIE_NAME;
exports.CSRF_HEADER_NAME = "x-csrf-token";
function csrfCookieOptions() {
    return {
        httpOnly: false, // readable by the SPA to send in the X-CSRF-Token header
        secure: env_1.config.isProd,
        sameSite: "lax",
        path: "/",
        maxAge: env_1.config.sessionTtlMs,
    };
}
function setCsrfCookie(res, token) {
    res.cookie(exports.CSRF_COOKIE_NAME, token, csrfCookieOptions());
}
function clearCsrfCookie(res) {
    res.clearCookie(exports.CSRF_COOKIE_NAME, csrfCookieOptions());
}
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
/**
 * Issues a CSRF cookie to visitors who do not have one yet so the SPA can
 * perform safe form submissions (contact / newsletter / login).
 */
function ensureCsrfCookie(req, res, next) {
    const existing = req.cookies?.[exports.CSRF_COOKIE_NAME];
    if (!existing || typeof existing !== "string" || existing.length < 16) {
        const token = (0, tokens_1.generateToken)(24);
        setCsrfCookie(res, token);
        if (!req.cookies)
            req.cookies = {};
        req.cookies[exports.CSRF_COOKIE_NAME] = token;
    }
    next();
}
/**
 * Double-submit cookie CSRF protection. For state-changing requests the
 * `X-CSRF-Token` header must match the CSRF cookie. When a session exists,
 * the cookie must also match the token bound to that session (rotated on
 * every login).
 */
function csrfProtection(req, _res, next) {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
        next();
        return;
    }
    const cookieToken = req.cookies?.[exports.CSRF_COOKIE_NAME];
    const headerToken = req.get(exports.CSRF_HEADER_NAME);
    if (!cookieToken ||
        typeof cookieToken !== "string" ||
        !headerToken ||
        !(0, tokens_1.safeEqual)(String(cookieToken), headerToken)) {
        next(new errors_1.AppError(403, "CSRF_FAILED", "Invalid or missing CSRF token. Refresh the page and try again."));
        return;
    }
    if (req.auth && !(0, tokens_1.safeEqual)(req.auth.session.csrfToken, headerToken)) {
        next(new errors_1.AppError(403, "CSRF_FAILED", "Session CSRF token mismatch. Refresh the page and try again."));
        return;
    }
    next();
}
//# sourceMappingURL=csrf.js.map