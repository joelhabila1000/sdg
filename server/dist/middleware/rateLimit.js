"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadLimiter = exports.passwordResetLimiter = exports.formLimiter = exports.loginLimiter = exports.apiLimiter = void 0;
const express_rate_limit_1 = require("express-rate-limit");
const json429 = (message) => (_req, res) => {
    res.status(429).json({ error: { code: "RATE_LIMITED", message } });
};
const base = {
    standardHeaders: "draft-8",
    legacyHeaders: false,
};
/** General API limiter. */
exports.apiLimiter = (0, express_rate_limit_1.rateLimit)({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 600,
    handler: json429("Too many requests. Please slow down and try again shortly."),
});
/** Login limiter — tighter than the general limiter. */
exports.loginLimiter = (0, express_rate_limit_1.rateLimit)({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 12,
    skipSuccessfulRequests: true,
    handler: json429("Too many login attempts. Please wait 15 minutes and try again."),
});
/** Public form submissions (contact, newsletter). */
exports.formLimiter = (0, express_rate_limit_1.rateLimit)({
    ...base,
    windowMs: 10 * 60 * 1000,
    limit: 10,
    handler: json429("Too many submissions. Please try again later."),
});
/** Password reset requests. */
exports.passwordResetLimiter = (0, express_rate_limit_1.rateLimit)({
    ...base,
    windowMs: 60 * 60 * 1000,
    limit: 6,
    handler: json429("Too many password reset requests. Please try again later."),
});
/** Upload limiter. */
exports.uploadLimiter = (0, express_rate_limit_1.rateLimit)({
    ...base,
    windowMs: 15 * 60 * 1000,
    limit: 120,
    handler: json429("Too many uploads. Please try again later."),
});
//# sourceMappingURL=rateLimit.js.map