import crypto from "crypto";
import { config } from "../config/env";

export const generateToken = (bytes = 32): string =>
  crypto.randomBytes(bytes).toString("hex");

export const sha256 = (value: string): string =>
  crypto.createHash("sha256").update(value).digest("hex");

export const hmacSha256 = (value: string): string =>
  crypto.createHmac("sha256", config.SESSION_SECRET).update(value).digest("hex");

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

/**
 * Short-lived signed challenge token used between the password step and the
 * MFA (TOTP) step of login. Format: `payload.signature` (base64url).
 */
export function signMfaChallenge(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Date.now() + config.mfaChallengeTtlMs })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", config.SESSION_SECRET)
    .update(`mfa:${payload}`)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyMfaChallenge(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", config.SESSION_SECRET)
    .update(`mfa:${payload}`)
    .digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      exp?: number;
    };
    if (!data.sub || !data.exp || Date.now() > data.exp) return null;
    return data.sub;
  } catch {
    return null;
  }
}
