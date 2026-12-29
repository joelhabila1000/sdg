import type { Request, Response } from "express";
import type { ContentStatus, PartnershipType, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { forbidden, notFound } from "../../utils/errors";
import { getPagination, paginationMeta } from "../../utils/pagination";
import { ensureUniqueSlug } from "../../utils/slug";
import { logRequestActivity } from "../../utils/audit";
import { galleryInclude, mapGallery } from "../../utils/mappers";
import { canPublish } from "../../services/contentAccess";
import {
  asSlugDelegate,
  computeStatusAndDates,
  emptyToNull,
  parseStatusFilter,
  searchOr,
} from "../../services/contentHelpers";
import type { GalleryInput, PartnershipInput } from "../../validators/schemas";

const qs = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

const PARTNERSHIP_TYPES = [
  "GOVERNMENT",
  "NGO",
  "INTERNATIONAL",
  "RESEARCH",
  "PRIVATE_SECTOR",
  "UNIVERSITY",
  "OTHER",
];

// ═════════════════════════════ PARTNERSHIPS ═════════════════════════════

export async function listAdminPartnerships(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 10 });
  const where: Prisma.PartnershipWhereInput = { deletedAt: null };

  const status = parseStatusFilter(qs(query.status));
  if (status) where.status = status;
  const type = qs(query.type);
  if (type && PARTNERSHIP_TYPES.includes(type)) {
    where.type = type as PartnershipType;
  }
  const search = qs(query.search);
  if (search) where.OR = searchOr<Prisma.PartnershipWhereInput>(search, ["name", "description", "country"]);

  const [total, partnerships] = await Promise.all([
    prisma.partnership.count({ where }),
    prisma.partnership.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: partnerships, meta: paginationMeta(total, pg) });
}

export async function getAdminPartnership(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const partnership = await prisma.partnership.findFirst({ where: { id, deletedAt: null } });
  if (!partnership) throw notFound("Partnership not found");
  res.json({ data: partnership });
}

export async function createPartnership(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const input = body<PartnershipInput>(req);
  const { status, publishedAt } = computeStatusAndDates(user.role, input.status);

  const partnership = await prisma.partnership.create({
    data: {
      name: input.name,
      type: input.type,
      description: input.description,
      logoUrl: emptyToNull(input.logoUrl),
      website: emptyToNull(input.website),
      country: emptyToNull(input.country),
      sortOrder: input.sortOrder ?? 0,
      isDemo: input.isDemo ?? false,
      status,
      publishedAt,
    },
  });

  await logRequestActivity(req, "partnership.created", "partnership", partnership.id, {
    name: partnership.name,
    status: partnership.status,
  });
  res.status(201).json({ data: partnership });
}

export async function updatePartnership(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<PartnershipInput>(req);

  const existing = await prisma.partnership.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("Partnership not found");

  const { status, publishedAt } = computeStatusAndDates(user.role, input.status, existing);

  const partnership = await prisma.partnership.update({
    where: { id },
    data: {
      name: input.name,
      type: input.type,
      description: input.description,
      logoUrl: emptyToNull(input.logoUrl),
      website: emptyToNull(input.website),
      country: emptyToNull(input.country),
      sortOrder: input.sortOrder ?? existing.sortOrder,
      isDemo: input.isDemo ?? existing.isDemo,
      status,
      publishedAt,
    },
  });

  await logRequestActivity(req, "partnership.updated", "partnership", partnership.id, {
    name: partnership.name,
    status: partnership.status,
  });
  res.json({ data: partnership });
}

export async function deletePartnership(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) throw forbidden("Only administrators can delete content");
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.partnership.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("Partnership not found");

  await prisma.partnership.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await logRequestActivity(req, "partnership.deleted", "partnership", id, { name: existing.name });
  res.json({ data: { success: true } });
}

// ══════════════════════════════ GALLERIES ══════════════════════════════

const galleryImageCreates = (images: GalleryInput["images"]) =>
  images.map((img, index) => ({
    url: img.url,
    alt: img.alt ?? "",
    caption: emptyToNull(img.caption),
    sortOrder: index,
  }));

export async function listAdminGalleries(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 10 });
  const where: Prisma.GalleryWhereInput = { deletedAt: null };

  const status = parseStatusFilter(qs(query.status));
  if (status) where.status = status;
  const search = qs(query.search);
  if (search) where.OR = searchOr<Prisma.GalleryWhereInput>(search, ["title", "description"]);

  const [total, galleries] = await Promise.all([
    prisma.gallery.count({ where }),
    prisma.gallery.findMany({
      where,
      include: galleryInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: galleries.map(mapGallery), meta: paginationMeta(total, pg) });
}

export async function getAdminGallery(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const gallery = await prisma.gallery.findFirst({
    where: { id, deletedAt: null },
    include: galleryInclude,
  });
  if (!gallery) throw notFound("Gallery not found");
  res.json({ data: mapGallery(gallery) });
}

export async function createGallery(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const input = body<GalleryInput>(req);
  const { status, publishedAt } = computeStatusAndDates(user.role, input.status);

  const slug = input.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.gallery), input.slug)
    : await ensureUniqueSlug(asSlugDelegate(prisma.gallery), input.title);

  const gallery = await prisma.gallery.create({
    data: {
      title: input.title,
      slug,
      description: emptyToNull(input.description),
      isDemo: input.isDemo ?? false,
      status,
      publishedAt,
      createdById: user.id,
      images: { create: galleryImageCreates(input.images) },
    },
    include: galleryInclude,
  });

  await logRequestActivity(req, "gallery.created", "gallery", gallery.id, {
    title: gallery.title,
    status: gallery.status,
  });
  res.status(201).json({ data: mapGallery(gallery) });
}

export async function updateGallery(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<GalleryInput>(req);

  const existing = await prisma.gallery.findFirst({
    where: { id, deletedAt: null },
    include: galleryInclude,
  });
  if (!existing) throw notFound("Gallery not found");

  const { status, publishedAt } = computeStatusAndDates(user.role, input.status, existing);
  const slug = input.slug && input.slug !== existing.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.gallery), input.slug, existing.id)
    : existing.slug;

  const gallery = await prisma.gallery.update({
    where: { id },
    data: {
      title: input.title,
      slug,
      description: emptyToNull(input.description),
      isDemo: input.isDemo ?? existing.isDemo,
      status,
      publishedAt,
      images: { deleteMany: {}, create: galleryImageCreates(input.images) },
    },
    include: galleryInclude,
  });

  await logRequestActivity(req, "gallery.updated", "gallery", gallery.id, {
    title: gallery.title,
    status: gallery.status,
  });
  res.json({ data: mapGallery(gallery) });
}

export async function deleteGallery(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) throw forbidden("Only administrators can delete content");
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.gallery.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("Gallery not found");

  await prisma.gallery.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await logRequestActivity(req, "gallery.deleted", "gallery", id, { title: existing.title });
  res.json({ data: { success: true } });
}

export type MiscContentStatus = ContentStatus;
