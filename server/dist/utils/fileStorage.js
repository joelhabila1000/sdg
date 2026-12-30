"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectFileType = detectFileType;
exports.sanitizeOriginalName = sanitizeOriginalName;
exports.persistUploadedFile = persistUploadedFile;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
const errors_1 = require("./errors");
function detectFileType(buffer) {
    if (buffer.length < 12)
        return null;
    // PDF: "%PDF-"
    if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") {
        return { ext: "pdf", mimeType: "application/pdf", kind: "PDF" };
    }
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { ext: "jpg", mimeType: "image/jpeg", kind: "IMAGE" };
    }
    // PNG signature
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buffer.subarray(0, 8).equals(png)) {
        return { ext: "png", mimeType: "image/png", kind: "IMAGE" };
    }
    // WEBP: RIFF....WEBP
    if (buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
        buffer.subarray(8, 12).toString("latin1") === "WEBP") {
        return { ext: "webp", mimeType: "image/webp", kind: "IMAGE" };
    }
    return null;
}
function sanitizeOriginalName(name) {
    return (name
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .replace(/[\\/]/g, "_")
        .trim()
        .slice(0, 180) || "upload");
}
/**
 * Validates the uploaded file by magic bytes (never trusting the client's
 * declared MIME type), enforces size limits per kind, and stores the bytes in
 * the database with a random filename.
 */
async function persistUploadedFile(file, expectedKind) {
    const detected = detectFileType(file.buffer);
    if (!detected) {
        throw (0, errors_1.badRequest)("Unsupported or invalid file type. Allowed: JPG, PNG, WebP images and PDF documents.");
    }
    if (expectedKind === "IMAGE" && detected.kind !== "IMAGE") {
        throw (0, errors_1.badRequest)("Only JPG, PNG or WebP images are allowed for image uploads.");
    }
    if (expectedKind === "PDF" && detected.kind !== "PDF") {
        throw (0, errors_1.badRequest)("Only PDF files are allowed for document uploads.");
    }
    if (detected.kind === "IMAGE" && file.size > env_1.config.maxImageBytes) {
        throw new errors_1.AppError(413, "FILE_TOO_LARGE", `Images must be ${env_1.config.MAX_IMAGE_MB} MB or smaller.`);
    }
    if (detected.kind === "PDF" && file.size > env_1.config.maxPdfBytes) {
        throw new errors_1.AppError(413, "FILE_TOO_LARGE", `PDF documents must be ${env_1.config.MAX_PDF_MB} MB or smaller.`);
    }
    const filename = `${Date.now()}-${crypto_1.default.randomBytes(10).toString("hex")}.${detected.ext}`;
    await prisma_1.prisma.mediaFile.create({
        data: {
            filename,
            mimeType: detected.mimeType,
            size: file.size,
            data: new Uint8Array(file.buffer),
        },
    });
    return {
        filename,
        originalName: sanitizeOriginalName(file.originalname),
        url: `/uploads/${filename}`,
        mimeType: detected.mimeType,
        size: file.size,
        kind: detected.kind,
    };
}
//# sourceMappingURL=fileStorage.js.map