import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import type { MediaKind } from "@prisma/client";
import { config } from "../config/env";
import { AppError, badRequest } from "./errors";

export interface DetectedFile {
  ext: string;
  mimeType: string;
  kind: MediaKind;
}

export function detectFileType(buffer: Buffer): DetectedFile | null {
  if (buffer.length < 12) return null;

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
  if (
    buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
    buffer.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return { ext: "webp", mimeType: "image/webp", kind: "IMAGE" };
  }

  return null;
}

export function sanitizeOriginalName(name: string): string {
  return (
    name
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/[\\/]/g, "_")
      .trim()
      .slice(0, 180) || "upload"
  );
}

/**
 * Validates the uploaded file by magic bytes (never trusting the client's
 * declared MIME type), enforces size limits per kind, and writes it to the
 * uploads directory with a random filename.
 */
export async function persistUploadedFile(
  file: Express.Multer.File,
  expectedKind: MediaKind
): Promise<{
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  kind: MediaKind;
}> {
  const detected = detectFileType(file.buffer);
  if (!detected) {
    throw badRequest("Unsupported or invalid file type. Allowed: JPG, PNG, WebP images and PDF documents.");
  }

  if (expectedKind === "IMAGE" && detected.kind !== "IMAGE") {
    throw badRequest("Only JPG, PNG or WebP images are allowed for image uploads.");
  }
  if (expectedKind === "PDF" && detected.kind !== "PDF") {
    throw badRequest("Only PDF files are allowed for document uploads.");
  }

  if (detected.kind === "IMAGE" && file.size > config.maxImageBytes) {
    throw new AppError(
      413,
      "FILE_TOO_LARGE",
      `Images must be ${config.MAX_IMAGE_MB} MB or smaller.`
    );
  }
  if (detected.kind === "PDF" && file.size > config.maxPdfBytes) {
    throw new AppError(
      413,
      "FILE_TOO_LARGE",
      `PDF documents must be ${config.MAX_PDF_MB} MB or smaller.`
    );
  }

  await fs.mkdir(config.uploadDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(10).toString("hex")}.${detected.ext}`;
  const fullPath = path.join(config.uploadDir, filename);
  await fs.writeFile(fullPath, file.buffer, { flag: "wx" });

  return {
    filename,
    originalName: sanitizeOriginalName(file.originalname),
    url: `/uploads/${filename}`,
    mimeType: detected.mimeType,
    size: file.size,
    kind: detected.kind,
  };
}
