"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tooManyRequests = exports.conflict = exports.notFound = exports.forbidden = exports.unauthorized = exports.badRequest = exports.AppError = void 0;
class AppError extends Error {
    status;
    code;
    details;
    constructor(status, code, message, details) {
        super(message);
        this.name = "AppError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
exports.AppError = AppError;
const badRequest = (message, details) => new AppError(400, "BAD_REQUEST", message, details);
exports.badRequest = badRequest;
const unauthorized = (message = "Authentication required") => new AppError(401, "UNAUTHENTICATED", message);
exports.unauthorized = unauthorized;
const forbidden = (message = "You do not have permission to perform this action") => new AppError(403, "FORBIDDEN", message);
exports.forbidden = forbidden;
const notFound = (message = "Resource not found") => new AppError(404, "NOT_FOUND", message);
exports.notFound = notFound;
const conflict = (message) => new AppError(409, "CONFLICT", message);
exports.conflict = conflict;
const tooManyRequests = (message = "Too many requests. Please try again later.") => new AppError(429, "RATE_LIMITED", message);
exports.tooManyRequests = tooManyRequests;
//# sourceMappingURL=errors.js.map