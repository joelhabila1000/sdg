import type { Request, Response } from "express";
import type { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { forbidden, notFound } from "../../utils/errors";
import { getPagination, paginationMeta } from "../../utils/pagination";
import { ensureUniqueSlug } from "../../utils/slug";
import { logRequestActivity } from "../../utils/audit";
import {
  eventInclude,
  mapEvent,
  mapNews,
  mapProject,
  mapPublication,
  newsInclude,
  projectInclude,
  publicationInclude,
} from "../../utils/mappers";
import {
  assertCoordinatorCanAccessItem,
  assertCoordinatorSdgScope,
  canPublish,
  getCoordinatorSdgIds,
} from "../../services/contentAccess";
import {
  asSlugDelegate,
  computeStatusAndDates,
  emptyToNull,
  extractSdgIds,
  parseStatusFilter,
  resolveAuthors,
  sdgLinkCreates,
  searchOr,
  toDateOrNull,
} from "../../services/contentHelpers";
import type {
  EventInput,
  NewsInput,
  ProjectInput,
  PublicationInput,
} from "../../validators/schemas";

const qs = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
const qBool = (v: unknown): boolean | undefined => {
  if (v === "true" || v === "1") return true;
  if (v === "false" || v === "0") return false;
  return undefined;
};

async function resolveSdgFilterId(sdgParam?: string): Promise<{ id: string } | null | undefined> {
  if (!sdgParam) return undefined;
  const asNumber = Number(sdgParam);
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 17) {
    return prisma.sdg.findUnique({ where: { number: asNumber }, select: { id: true } });
  }
  return prisma.sdg.findUnique({ where: { slug: sdgParam }, select: { id: true } });
}

async function coordinatorSdgIds(req: Request): Promise<string[] | null> {
  if (req.auth!.user.role !== "SDG_COORDINATOR") return null;
  return getCoordinatorSdgIds(req.auth!.user.id);
}

// ═══════════════════════════════ PROJECTS ═══════════════════════════════

export async function listAdminProjects(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 10 });
  const where: Prisma.ProjectWhereInput = { deletedAt: null };
  const conditions: Prisma.ProjectWhereInput[] = [];

  const status = parseStatusFilter(qs(query.status));
  if (status) where.status = status;
  const stage = qs(query.stage);
  if (stage && ["PLANNED", "ONGOING", "COMPLETED"].includes(stage)) {
    where.stage = stage as "PLANNED" | "ONGOING" | "COMPLETED";
  }
  const sdgParam = qs(query.sdg);
  if (sdgParam) {
    const sdg = await resolveSdgFilterId(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
  }
  const coordIds = await coordinatorSdgIds(req);
  if (coordIds) conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
  if (conditions.length) where.AND = conditions;

  const search = qs(query.search);
  if (search) where.OR = searchOr<Prisma.ProjectWhereInput>(search, ["title", "summary", "department"]);

  const [total, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      include: projectInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: projects.map(mapProject), meta: paginationMeta(total, pg) });
}

export async function getAdminProject(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const project = await prisma.project.findFirst({
    where: { id, deletedAt: null },
    include: projectInclude,
  });
  if (!project) throw notFound("Project not found");
  if (req.auth!.user.role === "SDG_COORDINATOR") {
    await assertCoordinatorCanAccessItem(req.auth!.user, extractSdgIds(project.sdgs));
  }
  res.json({ data: mapProject(project) });
}

export async function createProject(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const input = body<ProjectInput>(req);

  await assertCoordinatorSdgScope(user, input.sdgIds);
  const { status, publishedAt } = computeStatusAndDates(user.role, input.status);
  const slug = input.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.project), input.slug)
    : await ensureUniqueSlug(asSlugDelegate(prisma.project), input.title);

  const project = await prisma.project.create({
    data: {
      title: input.title,
      slug,
      summary: input.summary,
      description: input.description,
      imageUrl: emptyToNull(input.imageUrl),
      location: emptyToNull(input.location),
      department: emptyToNull(input.department),
      coordinator: emptyToNull(input.coordinator),
      startDate: toDateOrNull(input.startDate),
      endDate: toDateOrNull(input.endDate),
      stage: input.stage,
      status,
      outcomes: emptyToNull(input.outcomes),
      impact: emptyToNull(input.impact),
      impactStats: input.impactStats ?? undefined,
      featured: input.featured ?? false,
      isDemo: input.isDemo ?? false,
      publishedAt,
      createdById: user.id,
      sdgs: { create: sdgLinkCreates(input.sdgIds) },
      images: input.imageUrl
        ? { create: [{ url: input.imageUrl, alt: input.title, sortOrder: 0 }] }
        : undefined,
    },
    include: projectInclude,
  });

  await logRequestActivity(req, "project.created", "project", project.id, {
    title: project.title,
    status: project.status,
  });
  res.status(201).json({ data: mapProject(project) });
}

export async function updateProject(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<ProjectInput>(req);

  const existing = await prisma.project.findFirst({
    where: { id, deletedAt: null },
    include: projectInclude,
  });
  if (!existing) throw notFound("Project not found");

  await assertCoordinatorCanAccessItem(user, extractSdgIds(existing.sdgs));
  await assertCoordinatorSdgScope(user, input.sdgIds);

  const { status, publishedAt } = computeStatusAndDates(user.role, input.status, existing);
  const slug = input.slug && input.slug !== existing.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.project), input.slug, existing.id)
    : existing.slug;

  const imageUrl = emptyToNull(input.imageUrl);
  const hadImage = existing.images.length > 0;

  const project = await prisma.project.update({
    where: { id },
    data: {
      title: input.title,
      slug,
      summary: input.summary,
      description: input.description,
      imageUrl,
      location: emptyToNull(input.location),
      department: emptyToNull(input.department),
      coordinator: emptyToNull(input.coordinator),
      startDate: toDateOrNull(input.startDate),
      endDate: toDateOrNull(input.endDate),
      stage: input.stage,
      status,
      outcomes: emptyToNull(input.outcomes),
      impact: emptyToNull(input.impact),
      impactStats: input.impactStats ?? undefined,
      featured: input.featured ?? existing.featured,
      isDemo: input.isDemo ?? existing.isDemo,
      publishedAt,
      sdgs: { deleteMany: {}, create: sdgLinkCreates(input.sdgIds) },
      ...(imageUrl && !hadImage
        ? { images: { create: [{ url: imageUrl, alt: input.title, sortOrder: 0 }] } }
        : {}),
    },
    include: projectInclude,
  });

  await logRequestActivity(req, "project.updated", "project", project.id, {
    title: project.title,
    status: project.status,
  });
  res.json({ data: mapProject(project) });
}

export async function deleteProject(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) throw forbidden("Only administrators can delete content");
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.project.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("Project not found");

  await prisma.project.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await logRequestActivity(req, "project.deleted", "project", id, { title: existing.title });
  res.json({ data: { success: true } });
}

// ═════════════════════════════ PUBLICATIONS ═════════════════════════════

export async function listAdminPublications(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 10 });
  const where: Prisma.PublicationWhereInput = { deletedAt: null };
  const conditions: Prisma.PublicationWhereInput[] = [];

  const status = parseStatusFilter(qs(query.status));
  if (status) where.status = status;
  if (qBool(query.featured) !== undefined) where.featured = qBool(query.featured);

  const sdgParam = qs(query.sdg);
  if (sdgParam) {
    const sdg = await resolveSdgFilterId(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
  }
  const coordIds = await coordinatorSdgIds(req);
  if (coordIds) conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
  if (conditions.length) where.AND = conditions;

  const search = qs(query.search);
  if (search) {
    where.OR = searchOr<Prisma.PublicationWhereInput>(search, ["title", "abstract", "journal"]);
  }

  const [total, publications] = await Promise.all([
    prisma.publication.count({ where }),
    prisma.publication.findMany({
      where,
      include: publicationInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: publications.map(mapPublication), meta: paginationMeta(total, pg) });
}

export async function getAdminPublication(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const publication = await prisma.publication.findFirst({
    where: { id, deletedAt: null },
    include: publicationInclude,
  });
  if (!publication) throw notFound("Publication not found");
  if (req.auth!.user.role === "SDG_COORDINATOR") {
    await assertCoordinatorCanAccessItem(req.auth!.user, extractSdgIds(publication.sdgs));
  }
  res.json({ data: mapPublication(publication) });
}

export async function createPublication(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const input = body<PublicationInput>(req);

  await assertCoordinatorSdgScope(user, input.sdgIds);
  const { status, publishedAt } = computeStatusAndDates(user.role, input.status);
  const authors = await resolveAuthors(input.authors);

  const publication = await prisma.publication.create({
    data: {
      title: input.title,
      abstract: input.abstract,
      journal: emptyToNull(input.journal),
      publicationDate: toDateOrNull(input.publicationDate),
      pdfUrl: emptyToNull(input.pdfUrl),
      doi: emptyToNull(input.doi),
      featured: input.featured ?? false,
      isDemo: input.isDemo ?? false,
      status,
      publishedAt,
      createdById: user.id,
      sdgs: { create: sdgLinkCreates(input.sdgIds) },
      authors: { create: authors },
    },
    include: publicationInclude,
  });

  await logRequestActivity(req, "publication.created", "publication", publication.id, {
    title: publication.title,
    status: publication.status,
  });
  res.status(201).json({ data: mapPublication(publication) });
}

export async function updatePublication(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<PublicationInput>(req);

  const existing = await prisma.publication.findFirst({
    where: { id, deletedAt: null },
    include: publicationInclude,
  });
  if (!existing) throw notFound("Publication not found");

  await assertCoordinatorCanAccessItem(user, extractSdgIds(existing.sdgs));
  await assertCoordinatorSdgScope(user, input.sdgIds);

  const { status, publishedAt } = computeStatusAndDates(user.role, input.status, existing);
  const authors = await resolveAuthors(input.authors);

  const publication = await prisma.publication.update({
    where: { id },
    data: {
      title: input.title,
      abstract: input.abstract,
      journal: emptyToNull(input.journal),
      publicationDate: toDateOrNull(input.publicationDate),
      pdfUrl: emptyToNull(input.pdfUrl),
      doi: emptyToNull(input.doi),
      featured: input.featured ?? existing.featured,
      isDemo: input.isDemo ?? existing.isDemo,
      status,
      publishedAt,
      sdgs: { deleteMany: {}, create: sdgLinkCreates(input.sdgIds) },
      authors: { deleteMany: {}, create: authors },
    },
    include: publicationInclude,
  });

  await logRequestActivity(req, "publication.updated", "publication", publication.id, {
    title: publication.title,
    status: publication.status,
  });
  res.json({ data: mapPublication(publication) });
}

export async function deletePublication(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) throw forbidden("Only administrators can delete content");
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.publication.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("Publication not found");

  await prisma.publication.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await logRequestActivity(req, "publication.deleted", "publication", id, { title: existing.title });
  res.json({ data: { success: true } });
}

// ═════════════════════════════════ NEWS ═════════════════════════════════

export async function listAdminNews(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 10 });
  const where: Prisma.NewsArticleWhereInput = { deletedAt: null };
  const conditions: Prisma.NewsArticleWhereInput[] = [];

  const status = parseStatusFilter(qs(query.status));
  if (status) where.status = status;
  const category = qs(query.category);
  if (category) where.category = category;

  const sdgParam = qs(query.sdg);
  if (sdgParam) {
    const sdg = await resolveSdgFilterId(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
  }
  const coordIds = await coordinatorSdgIds(req);
  if (coordIds) conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
  if (conditions.length) where.AND = conditions;

  const search = qs(query.search);
  if (search) where.OR = searchOr<Prisma.NewsArticleWhereInput>(search, ["title", "excerpt", "category"]);

  const [total, articles] = await Promise.all([
    prisma.newsArticle.count({ where }),
    prisma.newsArticle.findMany({
      where,
      include: newsInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: articles.map(mapNews), meta: paginationMeta(total, pg) });
}

export async function getAdminNews(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const article = await prisma.newsArticle.findFirst({
    where: { id, deletedAt: null },
    include: newsInclude,
  });
  if (!article) throw notFound("News article not found");
  if (req.auth!.user.role === "SDG_COORDINATOR") {
    await assertCoordinatorCanAccessItem(req.auth!.user, extractSdgIds(article.sdgs));
  }
  res.json({ data: mapNews(article) });
}

export async function createNews(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const input = body<NewsInput>(req);

  await assertCoordinatorSdgScope(user, input.sdgIds);
  const { status, publishedAt } = computeStatusAndDates(user.role, input.status);
  const slug = input.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.newsArticle), input.slug)
    : await ensureUniqueSlug(asSlugDelegate(prisma.newsArticle), input.title);

  const article = await prisma.newsArticle.create({
    data: {
      title: input.title,
      slug,
      excerpt: input.excerpt,
      content: input.content,
      imageUrl: emptyToNull(input.imageUrl),
      category: emptyToNull(input.category),
      featured: input.featured ?? false,
      isDemo: input.isDemo ?? false,
      status,
      publishedAt,
      createdById: user.id,
      sdgs: { create: sdgLinkCreates(input.sdgIds) },
    },
    include: newsInclude,
  });

  await logRequestActivity(req, "news.created", "news", article.id, {
    title: article.title,
    status: article.status,
  });
  res.status(201).json({ data: mapNews(article) });
}

export async function updateNews(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<NewsInput>(req);

  const existing = await prisma.newsArticle.findFirst({
    where: { id, deletedAt: null },
    include: newsInclude,
  });
  if (!existing) throw notFound("News article not found");

  await assertCoordinatorCanAccessItem(user, extractSdgIds(existing.sdgs));
  await assertCoordinatorSdgScope(user, input.sdgIds);

  const { status, publishedAt } = computeStatusAndDates(user.role, input.status, existing);
  const slug = input.slug && input.slug !== existing.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.newsArticle), input.slug, existing.id)
    : existing.slug;

  const article = await prisma.newsArticle.update({
    where: { id },
    data: {
      title: input.title,
      slug,
      excerpt: input.excerpt,
      content: input.content,
      imageUrl: emptyToNull(input.imageUrl),
      category: emptyToNull(input.category),
      featured: input.featured ?? existing.featured,
      isDemo: input.isDemo ?? existing.isDemo,
      status,
      publishedAt,
      sdgs: { deleteMany: {}, create: sdgLinkCreates(input.sdgIds) },
    },
    include: newsInclude,
  });

  await logRequestActivity(req, "news.updated", "news", article.id, {
    title: article.title,
    status: article.status,
  });
  res.json({ data: mapNews(article) });
}

export async function deleteNews(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) throw forbidden("Only administrators can delete content");
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.newsArticle.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("News article not found");

  await prisma.newsArticle.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await logRequestActivity(req, "news.deleted", "news", id, { title: existing.title });
  res.json({ data: { success: true } });
}

// ═════════════════════════════════ EVENTS ═══════════════════════════════

export async function listAdminEvents(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 10 });
  const where: Prisma.EventWhereInput = { deletedAt: null };
  const conditions: Prisma.EventWhereInput[] = [];

  const status = parseStatusFilter(qs(query.status));
  if (status) where.status = status;
  const when = qs(query.when);
  const now = new Date();
  if (when === "upcoming") where.startDate = { gte: now };
  if (when === "past") where.startDate = { lt: now };

  const sdgParam = qs(query.sdg);
  if (sdgParam) {
    const sdg = await resolveSdgFilterId(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
  }
  const coordIds = await coordinatorSdgIds(req);
  if (coordIds) conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
  if (conditions.length) where.AND = conditions;

  const search = qs(query.search);
  if (search) where.OR = searchOr<Prisma.EventWhereInput>(search, ["title", "description", "location"]);

  const [total, events] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.findMany({
      where,
      include: eventInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: events.map(mapEvent), meta: paginationMeta(total, pg) });
}

export async function getAdminEvent(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const event = await prisma.event.findFirst({
    where: { id, deletedAt: null },
    include: eventInclude,
  });
  if (!event) throw notFound("Event not found");
  if (req.auth!.user.role === "SDG_COORDINATOR") {
    await assertCoordinatorCanAccessItem(req.auth!.user, extractSdgIds(event.sdgs));
  }
  res.json({ data: mapEvent(event) });
}

export async function createEvent(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const input = body<EventInput>(req);

  await assertCoordinatorSdgScope(user, input.sdgIds);
  const { status, publishedAt } = computeStatusAndDates(user.role, input.status);
  const slug = input.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.event), input.slug)
    : await ensureUniqueSlug(asSlugDelegate(prisma.event), input.title);

  const event = await prisma.event.create({
    data: {
      title: input.title,
      slug,
      description: input.description,
      location: emptyToNull(input.location),
      startDate: new Date(input.startDate),
      endDate: toDateOrNull(input.endDate),
      imageUrl: emptyToNull(input.imageUrl),
      category: emptyToNull(input.category),
      isDemo: input.isDemo ?? false,
      status,
      publishedAt,
      createdById: user.id,
      sdgs: { create: sdgLinkCreates(input.sdgIds) },
    },
    include: eventInclude,
  });

  await logRequestActivity(req, "event.created", "event", event.id, {
    title: event.title,
    status: event.status,
  });
  res.status(201).json({ data: mapEvent(event) });
}

export async function updateEvent(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<EventInput>(req);

  const existing = await prisma.event.findFirst({
    where: { id, deletedAt: null },
    include: eventInclude,
  });
  if (!existing) throw notFound("Event not found");

  await assertCoordinatorCanAccessItem(user, extractSdgIds(existing.sdgs));
  await assertCoordinatorSdgScope(user, input.sdgIds);

  const { status, publishedAt } = computeStatusAndDates(user.role, input.status, existing);
  const slug = input.slug && input.slug !== existing.slug
    ? await ensureUniqueSlug(asSlugDelegate(prisma.event), input.slug, existing.id)
    : existing.slug;

  const event = await prisma.event.update({
    where: { id },
    data: {
      title: input.title,
      slug,
      description: input.description,
      location: emptyToNull(input.location),
      startDate: new Date(input.startDate),
      endDate: toDateOrNull(input.endDate),
      imageUrl: emptyToNull(input.imageUrl),
      category: emptyToNull(input.category),
      isDemo: input.isDemo ?? existing.isDemo,
      status,
      publishedAt,
      sdgs: { deleteMany: {}, create: sdgLinkCreates(input.sdgIds) },
    },
    include: eventInclude,
  });

  await logRequestActivity(req, "event.updated", "event", event.id, {
    title: event.title,
    status: event.status,
  });
  res.json({ data: mapEvent(event) });
}

export async function deleteEvent(req: Request, res: Response): Promise<void> {
  if (!canPublish(req.auth!.user.role)) throw forbidden("Only administrators can delete content");
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.event.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("Event not found");

  await prisma.event.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  });
  await logRequestActivity(req, "event.deleted", "event", id, { title: existing.title });
  res.json({ data: { success: true } });
}

// convenience for edit forms: full SDG list for selects
export async function listAdminSdgOptions(_req: Request, res: Response): Promise<void> {
  const sdgs = await prisma.sdg.findMany({
    orderBy: { number: "asc" },
    select: { id: true, number: true, slug: true, title: true, color: true },
  });
  res.json({ data: sdgs });
}

// re-export type helper for compile-time visibility
export type AdminContentStatus = ContentStatus;
