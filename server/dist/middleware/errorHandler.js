"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = notFoundHandler;
exports.errorHandler = errorHandler;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
const multer_1 = __importDefault(require("multer"));
const errors_1 = require("../utils/errors");
const env_1 = require("../config/env");
function notFoundHandler(req, res) {
    res.status(404).json({
        error: { code: "NOT_FOUND", message: `Route ${req.method} ${req.path} not found` },
    });
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        next(err);
        return;
    }
    if (err instanceof errors_1.AppError) {
        res.status(err.status).json({
            error: {
                code: err.code,
                message: err.message,
                ...(err.details !== undefined ? { details: err.details } : {}),
            },
        });
        return;
    }
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({
            error: {
                code: "VALIDATION_ERROR",
                message: "Request validation failed",
                details: err.issues.map((issue) => ({
                    path: issue.path.join("."),
                    message: issue.message,
                })),
            },
        });
        return;
    }
    if (err instanceof multer_1.default.MulterError) {
        const isSize = err.code === "LIMIT_FILE_SIZE";
        res.status(isSize ? 413 : 400).json({
            error: {
                code: isSize ? "FILE_TOO_LARGE" : "UPLOAD_ERROR",
                message: isSize ? "Uploaded file exceeds the size limit" : err.message,
            },
        });
        return;
    }
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
            res.status(409).json({
                error: { code: "CONFLICT", message: "A record with these details already exists" },
            });
            return;
        }
        if (err.code === "P2025") {
            res.status(404).json({ error: { code: "NOT_FOUND", message: "Resource not found" } });
            return;
        }
    }
    const httpStatus = err?.status;
    if (typeof httpStatus === "number" && httpStatus >= 400 && httpStatus < 500) {
        res.status(httpStatus).json({
            error: {
                code: "NOT_FOUND",
                message: httpStatus === 404 ? "Resource not found" : "Request could not be completed",
            },
        });
        return;
    }
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
    res.status(500).json({
        error: {
            code: "INTERNAL_ERROR",
            message: "An unexpected error occurred. Please try again later.",
            ...(env_1.config.isDev && err instanceof Error ? { details: err.message } : {}),
        },
    });
}
//# sourceMappingURL=errorHandler.js.map