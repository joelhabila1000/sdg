import "dotenv/config";
import path from "path";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  PUBLIC_URL: z.string().default("http://localhost:4000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z.string().min(16, "SESSION_SECRET must be at least 16 characters"),
  SESSION_COOKIE_NAME: z.string().default("acu_sdg_session"),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(12),
  CSRF_COOKIE_NAME: z.string().default("acu_sdg_csrf"),
  UPLOAD_DIR: z.string().default("storage/uploads"),
  MAX_IMAGE_MB: z.coerce.number().positive().default(5),
  MAX_PDF_MB: z.coerce.number().positive().default(15),
  GA_MEASUREMENT_ID: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const env = parsed.data;

// Resolve the server root from this file's location so behaviour does not
// depend on the process working directory.
// src/config/env.ts -> server/ ; dist/config/env.js -> server/
const serverRoot = path.resolve(__dirname, "..", "..");

export const config = {
  ...env,
  isProd: env.NODE_ENV === "production",
  isDev: env.NODE_ENV !== "production",
  serverRoot,
  uploadDir: path.isAbsolute(env.UPLOAD_DIR)
    ? env.UPLOAD_DIR
    : path.resolve(serverRoot, env.UPLOAD_DIR),
  clientDistDir: path.resolve(serverRoot, "..", "client", "dist"),
  // Session cookie lifetime in milliseconds
  sessionTtlMs: env.SESSION_TTL_HOURS * 60 * 60 * 1000,
  maxImageBytes: Math.round(env.MAX_IMAGE_MB * 1024 * 1024),
  maxPdfBytes: Math.round(env.MAX_PDF_MB * 1024 * 1024),
  mfaChallengeTtlMs: 5 * 60 * 1000,
} as const;

export type Config = typeof config;
