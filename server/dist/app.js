"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const compression_1 = __importDefault(require("compression"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const env_1 = require("./config/env");
const prisma_1 = require("./config/prisma");
const auth_1 = require("./middleware/auth");
const csrf_1 = require("./middleware/csrf");
const rateLimit_1 = require("./middleware/rateLimit");
const errorHandler_1 = require("./middleware/errorHandler");
const authRoutes_1 = require("./routes/authRoutes");
const publicRoutes_1 = require("./routes/publicRoutes");
const adminRoutes_1 = require("./routes/adminRoutes");
const seoRoutes_1 = require("./routes/seoRoutes");
function createApp() {
    const app = (0, express_1.default)();
    app.disable("x-powered-by");
    // Behind Cloudflare and/or a reverse proxy on Hostinger
    app.set("trust proxy", 1);
    // ───────────────────────── Security headers ─────────────────────────
    const cspDirectives = {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        scriptSrc: ["'self'", "https://www.googletagmanager.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        imgSrc: ["'self'", "data:", "https:"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        connectSrc: [
            "'self'",
            "https://www.google-analytics.com",
            "https://*.google-analytics.com",
            "https://*.analytics.google.com",
            "https://www.googletagmanager.com",
        ],
        frameSrc: ["https://www.google.com", "https://maps.google.com"],
        objectSrc: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
    };
    if (env_1.config.isProd)
        cspDirectives.upgradeInsecureRequests = [];
    app.use((0, helmet_1.default)({
        contentSecurityPolicy: {
            directives: cspDirectives,
        },
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: { policy: "same-origin" },
        referrerPolicy: { policy: "strict-origin-when-cross-origin" },
        hsts: env_1.config.isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
        frameguard: { action: "deny" },
    }));
    // ──────────────────────────── CORS ────────────────────────────
    const allowedOrigins = new Set([env_1.config.CLIENT_ORIGIN, env_1.config.PUBLIC_URL]
        .filter(Boolean)
        .map((o) => o.replace(/\/+$/, "")));
    app.use((0, cors_1.default)({
        origin(origin, cb) {
            if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ""))) {
                cb(null, true);
            }
            else {
                cb(null, false);
            }
        },
        credentials: true,
    }));
    // ─────────────────────────── Parsers ───────────────────────────
    app.use(express_1.default.json({ limit: "1mb" }));
    app.use(express_1.default.urlencoded({ extended: false, limit: "1mb" }));
    app.use((0, cookie_parser_1.default)());
    app.use((0, compression_1.default)());
    // ───────────────────────── Uploads ─────────────────────────
    fs_1.default.mkdirSync(env_1.config.uploadDir, { recursive: true });
    app.use("/uploads", (req, res, next) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (req.path.toLowerCase().endsWith(".pdf")) {
            res.setHeader("Content-Disposition", `attachment; filename="${path_1.default.basename(req.path).replace(/["\\]/g, "_")}"`);
        }
        next();
    });
    app.get("/uploads/:filename", async (req, res, next) => {
        const filename = path_1.default.basename(String(req.params.filename));
        const file = await prisma_1.prisma.mediaFile.findUnique({ where: { filename } });
        if (!file) {
            next();
            return;
        }
        res.setHeader("Content-Type", file.mimeType);
        res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
        res.send(Buffer.from(file.data));
    });
    app.use("/uploads", express_1.default.static(env_1.config.uploadDir, {
        index: false,
        dotfiles: "deny",
        maxAge: "30d",
        fallthrough: true,
    }));
    // ─────────────────────────── SEO files ───────────────────────────
    app.use(seoRoutes_1.seoRouter);
    // ───────────────────────────── API ─────────────────────────────
    const api = express_1.default.Router();
    api.get("/health", async (_req, res) => {
        try {
            await prisma_1.prisma.$queryRaw `SELECT 1`;
            res.json({ data: { status: "ok", database: "connected" } });
        }
        catch {
            res.status(503).json({
                error: { code: "DATABASE_UNAVAILABLE", message: "Database is not reachable" },
            });
        }
    });
    api.use(rateLimit_1.apiLimiter);
    api.use(auth_1.attachSession);
    api.use(csrf_1.ensureCsrfCookie);
    api.use(csrf_1.csrfProtection);
    api.use("/auth", authRoutes_1.authRouter);
    api.use("/public", publicRoutes_1.publicRouter);
    api.use("/admin", adminRoutes_1.adminRouter);
    api.use(errorHandler_1.notFoundHandler);
    app.use("/api", api);
    // ───────────────── Production SPA serving ─────────────────
    const indexHtmlPath = path_1.default.join(env_1.config.clientDistDir, "index.html");
    if (fs_1.default.existsSync(indexHtmlPath)) {
        app.use(express_1.default.static(env_1.config.clientDistDir, {
            index: false,
            maxAge: "1h",
            setHeaders(res, filePath) {
                if (filePath.includes(`${path_1.default.sep}assets${path_1.default.sep}`)) {
                    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
                }
                else if (filePath.includes(`${path_1.default.sep}media${path_1.default.sep}`)) {
                    res.setHeader("Cache-Control", "public, max-age=604800");
                }
            },
        }));
        app.use((req, res, next) => {
            if (req.method !== "GET" && req.method !== "HEAD")
                return next();
            if (req.path.startsWith("/api") || req.path.startsWith("/uploads"))
                return next();
            res.setHeader("Cache-Control", "no-cache");
            res.sendFile(indexHtmlPath);
        });
    }
    app.use(errorHandler_1.notFoundHandler);
    app.use(errorHandler_1.errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map