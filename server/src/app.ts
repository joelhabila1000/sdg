import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import fs from "fs";
import path from "path";
import { config } from "./config/env";
import { prisma } from "./config/prisma";
import { attachSession } from "./middleware/auth";
import { csrfProtection, ensureCsrfCookie } from "./middleware/csrf";
import { apiLimiter } from "./middleware/rateLimit";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { authRouter } from "./routes/authRoutes";
import { publicRouter } from "./routes/publicRoutes";
import { adminRouter } from "./routes/adminRoutes";
import { seoRouter } from "./routes/seoRoutes";

export function createApp(): express.Express {
  const app = express();

  app.disable("x-powered-by");
  // Behind Cloudflare and/or a reverse proxy on Hostinger
  app.set("trust proxy", 1);

  // ───────────────────────── Security headers ─────────────────────────
  const cspDirectives: Record<string, string[]> = {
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
  if (config.isProd) cspDirectives.upgradeInsecureRequests = [];

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: cspDirectives,
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "same-origin" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      hsts: config.isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
      frameguard: { action: "deny" },
    })
  );

  // ──────────────────────────── CORS ────────────────────────────
  const allowedOrigins = new Set(
    [config.CLIENT_ORIGIN, config.PUBLIC_URL]
      .filter(Boolean)
      .map((o) => o.replace(/\/+$/, ""))
  );

  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ""))) {
          cb(null, true);
        } else {
          cb(null, false);
        }
      },
      credentials: true,
    })
  );

  // ─────────────────────────── Parsers ───────────────────────────
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(cookieParser());
  app.use(compression());

  // ───────────────────────── Uploads ─────────────────────────
  fs.mkdirSync(config.uploadDir, { recursive: true });

  app.use("/uploads", (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.path.toLowerCase().endsWith(".pdf")) {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${path.basename(req.path).replace(/["\\]/g, "_")}"`
      );
    }
    next();
  });

  app.get("/uploads/:filename", async (req, res, next) => {
    const filename = path.basename(String(req.params.filename));
    const file = await prisma.mediaFile.findUnique({ where: { filename } });
    if (!file) {
      next();
      return;
    }
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
    res.send(Buffer.from(file.data));
  });

  app.use(
    "/uploads",
    express.static(config.uploadDir, {
      index: false,
      dotfiles: "deny",
      maxAge: "30d",
      fallthrough: true,
    })
  );

  // ─────────────────────────── SEO files ───────────────────────────
  app.use(seoRouter);

  // ───────────────────────────── API ─────────────────────────────
  const api = express.Router();

  api.get("/health", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ data: { status: "ok", database: "connected" } });
    } catch {
      res.status(503).json({
        error: { code: "DATABASE_UNAVAILABLE", message: "Database is not reachable" },
      });
    }
  });

  api.use(apiLimiter);
  api.use(attachSession);
  api.use(ensureCsrfCookie);
  api.use(csrfProtection);

  api.use("/auth", authRouter);
  api.use("/public", publicRouter);
  api.use("/admin", adminRouter);

  api.use(notFoundHandler);
  app.use("/api", api);

  // ───────────────── Production SPA serving ─────────────────
  const indexHtmlPath = path.join(config.clientDistDir, "index.html");
  if (fs.existsSync(indexHtmlPath)) {
    app.use(
      express.static(config.clientDistDir, {
        index: false,
        maxAge: "1h",
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else if (filePath.includes(`${path.sep}media${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=604800");
          }
        },
      })
    );

    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
