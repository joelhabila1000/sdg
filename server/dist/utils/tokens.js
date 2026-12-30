"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hmacSha256 = exports.sha256 = exports.generateToken = void 0;
exports.safeEqual = safeEqual;
exports.signMfaChallenge = signMfaChallenge;
exports.verifyMfaChallenge = verifyMfaChallenge;
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../config/env");
const generateToken = (bytes = 32) => crypto_1.default.randomBytes(bytes).toString("hex");
exports.generateToken = generateToken;
const sha256 = (value) => crypto_1.default.createHash("sha256").update(value).digest("hex");
exports.sha256 = sha256;
const hmacSha256 = (value) => crypto_1.default.createHmac("sha256", env_1.config.SESSION_SECRET).update(value).digest("hex");
exports.hmacSha256 = hmacSha256;
function safeEqual(a, b) {
    const ab = Buffer.from(a, "utf8");
    const bb = Buffer.from(b, "utf8");
    if (ab.length !== bb.length)
        return false;
    return crypto_1.default.timingSafeEqual(ab, bb);
}
/**
 * Short-lived signed challenge token used between the password step and the
 * MFA (TOTP) step of login. Format: `payload.signature` (base64url).
 */
function signMfaChallenge(userId) {
    const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + env_1.config.mfaChallengeTtlMs })).toString("base64url");
    const sig = crypto_1.default
        .createHmac("sha256", env_1.config.SESSION_SECRET)
        .update(`mfa:${payload}`)
        .digest("base64url");
    return `${payload}.${sig}`;
}
function verifyMfaChallenge(token) {
    if (!token)
        return null;
    const parts = token.split(".");
    if (parts.length !== 2)
        return null;
    const [payload, sig] = parts;
    const expected = crypto_1.default
        .createHmac("sha256", env_1.config.SESSION_SECRET)
        .update(`mfa:${payload}`)
        .digest("base64url");
    if (!safeEqual(sig, expected))
        return null;
    try {
        const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (!data.sub || !data.exp || Date.now() > data.exp)
            return null;
        return data.sub;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=tokens.js.map