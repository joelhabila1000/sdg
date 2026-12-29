import type { Request, Response } from "express";
import fs from "fs/promises";
import path from "path";
import type { MediaKind, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { config } from "../../config/env";
import { body, params } from "../../middleware/validate";
import { badRequest, forbidden, notFound } from "../../utils/errors";
import { getPagination, paginationMeta } from "../../utils/pagination";
import { logRequestActivity } from "../../utils/audit";
import { persistUploadedFile } from "../../utils/fileStorage";
import { canPublish } from "../../services/contentAccess";

export async function uploadMedia(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  if (!req.file) throw badRequest("No file was uploaded. Use the 'file' form field.");

  const kindParam = typeof req.query.kind === "string" ? req.query.kind.toLowerCase() : "image";
  const expectedKind: MediaKind = kindParam === "pdf" ? "PDF" : "IMAGE";

  const stored = await persistUploadedFile(req.file, expectedKind);

  const media = await prisma.mediaUpload.create({
    data: {
      filename: stored.filename,
      originalName: stored.originalName,
      url: stored.url,
      mimeType: stored.mimeType,
      size: stored.size,
      kind: stored.kind,
      uploadedById: user.id,
    },
  });

  await logRequestActivity(req, "media.uploaded", "media", media.id, {
    kind: media.kind,
    filename: media.filename,
    size: media.size,
  });

  res.status(201).json({ data: media });
}

export async function listMedia(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 24, maxLimit: 100 });
  const where: Prisma.MediaUploadWhereInput = {};
  const kind = typeof query.kind === "string" ? query.kind.toUpperCase() : undefined;
  if (kind === "IMAGE" || kind === "PDF") where.kind = kind;

  const [total, media] = await Promise.all([
    prisma.mediaUpload.count({ where }),
    prisma.mediaUpload.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pg.skip,
      take: pg.limit,
      include: { uploadedBy: { select: { id: true, name: true } } },
    }),
  ]);

  res.json({ data: media, meta: paginationMeta(total, pg) });
}

export async function deleteMedia(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) {
    throw forbidden("Only administrators can delete media.");
  }
  const { id } = params<{ id: string }>(req);
  const media = await prisma.mediaUpload.findUnique({ where: { id } });
  if (!media) throw notFound("Media record not found");

  await prisma.mediaUpload.delete({ where: { id } });

  // Only remove files that live inside the configured upload directory.
  const safeName = path.basename(media.filename);
  await prisma.mediaFile.deleteMany({ where: { filename: safeName } });
  const fullPath = path.join(config.uploadDir, safeName);
  if (fullPath.startsWith(config.uploadDir)) {
    await fs.unlink(fullPath).catch(() => undefined);
  }

  await logRequestActivity(req, "media.deleted", "media", id, { filename: media.filename });
  res.json({ data: { success: true } });
}

// silence unused helpers if validator middleware is applied at route level
void body;
