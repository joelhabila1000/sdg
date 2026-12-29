import type { Request, Response } from "express";
import { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { body } from "../middleware/validate";
import { notFound } from "../utils/errors";
import { getPagination, paginationMeta } from "../utils/pagination";
import {
  eventInclude,
  galleryInclude,
  mapEvent,
  mapGallery,
  mapNews,
  mapProject,
  mapPublication,
  newsInclude,
  projectInclude,
  publicationInclude,
  sdgPublicSelect,
} from "../utils/mappers";
import { getAllSettings } from "../services/settings";
import { logActivity } from "../utils/audit";
import { contactSchema, newsletterSchema } from "../validators/schemas";

const qs = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

const qBool = (v: unknown): boolean | undefined => {
  if (v === "true" || v === "1") return true;
  if (v === "false" || v === "0") return false;
  return undefined;
};

const PUBLISHED = { status: ContentStatus.PUBLISHED, deletedAt: null } as const;

async function resolveSdg(sdgParam: string) {
  const asNumber = Number(sdgParam);
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 17) {
    return prisma.sdg.findUnique({ where: { number: asNumber }, select: sdgRefWhere() });
  }
  return prisma.sdg.findUnique({ where: { slug: sdgParam }, select: sdgRefWhere() });
}

function sdgRefWhere() {
  return { id: true, number: true, slug: true, title: true, color: true } as const;
}

// ─────────────────────────────── site ───────────────────────────────

export async function getSite(_req: Request, res: Response): Promise<void> {
  const settings = await getAllSettings();
  res.json({ data: settings });
}

export async function getHome(_req: Request, res: Response): Promise<void> {
  const now = new Date();
  const [settings, sdgs, featuredProjects, latestNews, featuredPublications, upcomingEvents, partnerships] =
    await Promise.all([
      getAllSettings(),
      prisma.sdg.findMany({
        orderBy: { number: "asc" },
        select: {
          ...sdgPublicSelect,
          _count: {
            select: {
              projects: { where: { project: { status: ContentStatus.PUBLISHED, deletedAt: null } } },
            },
          },
        },
      }),
      prisma.project.findMany({
        where: { ...PUBLISHED, featured: true },
        include: projectInclude,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: 3,
      }),
      prisma.newsArticle.findMany({
        where: PUBLISHED,
        include: newsInclude,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: 3,
      }),
      prisma.publication.findMany({
        where: { ...PUBLISHED, featured: true },
        include: publicationInclude,
        orderBy: [{ publicationDate: "desc" }, { createdAt: "desc" }],
        take: 2,
      }),
      prisma.event.findMany({
        where: { ...PUBLISHED, startDate: { gte: now } },
        include: eventInclude,
        orderBy: { startDate: "asc" },
        take: 3,
      }),
      prisma.partnership.findMany({
        where: PUBLISHED,
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
    ]);

  let projects = featuredProjects;
  if (projects.length === 0) {
    projects = await prisma.project.findMany({
      where: PUBLISHED,
      include: projectInclude,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 3,
    });
  }

  const [projectCount, publicationCount, newsCount, eventCount] = await Promise.all([
    prisma.project.count({ where: PUBLISHED }),
    prisma.publication.count({ where: PUBLISHED }),
    prisma.newsArticle.count({ where: PUBLISHED }),
    prisma.event.count({ where: PUBLISHED }),
  ]);

  res.json({
    data: {
      settings,
      sdgs,
      featuredProjects: projects.map(mapProject),
      latestNews: latestNews.map(mapNews),
      featuredPublications: featuredPublications.map(mapPublication),
      upcomingEvents: upcomingEvents.map(mapEvent),
      partnerships,
      counts: {
        sdgs: sdgs.length,
        projects: projectCount,
        publications: publicationCount,
        news: newsCount,
        events: eventCount,
      },
    },
  });
}

// ─────────────────────────────── sdgs ───────────────────────────────

export async function listSdgs(_req: Request, res: Response): Promise<void> {
  const sdgs = await prisma.sdg.findMany({
    orderBy: { number: "asc" },
    select: {
      ...sdgPublicSelect,
      _count: {
        select: {
          projects: { where: { project: { status: ContentStatus.PUBLISHED, deletedAt: null } } },
          publications: {
            where: { publication: { status: ContentStatus.PUBLISHED, deletedAt: null } },
          },
          news: { where: { news: { status: ContentStatus.PUBLISHED, deletedAt: null } } },
          events: { where: { event: { status: ContentStatus.PUBLISHED, deletedAt: null } } },
        },
      },
    },
  });
  res.json({ data: sdgs });
}

export async function getSdgDetail(req: Request, res: Response): Promise<void> {
  const slugOrNumber = String(req.params.slug ?? "");
  const sdgRow =
    (await resolveSdg(slugOrNumber)) ??
    null;

  if (!sdgRow) throw notFound("SDG not found");

  const sdg = await prisma.sdg.findUnique({ where: { id: sdgRow.id } });
  if (!sdg) throw notFound("SDG not found");

  const [projects, publications, news, events] = await Promise.all([
    prisma.project.findMany({
      where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
      include: projectInclude,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      take: 12,
    }),
    prisma.publication.findMany({
      where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
      include: publicationInclude,
      orderBy: [{ publicationDate: "desc" }],
      take: 12,
    }),
    prisma.newsArticle.findMany({
      where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
      include: newsInclude,
      orderBy: [{ publishedAt: "desc" }],
      take: 6,
    }),
    prisma.event.findMany({
      where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
      include: eventInclude,
      orderBy: [{ startDate: "desc" }],
      take: 6,
    }),
  ]);

  const { id, number, slug, title, description, longDescription, color, universityContribution, impactStats, isDemo, updatedAt } = sdg;

  res.json({
    data: {
      id,
      number,
      slug,
      title,
      description,
      longDescription,
      color,
      universityContribution,
      impactStats,
      isDemo,
      updatedAt,
      projects: projects.map(mapProject),
      publications: publications.map(mapPublication),
      news: news.map(mapNews),
      events: events.map(mapEvent),
    },
  });
}

// ───────────────────────────── projects ─────────────────────────────

export async function listProjects(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 9 });
  const sdgParam = qs(query.sdg);
  const stage = qs(query.stage);
  const featured = qBool(query.featured);
  const search = qs(query.search);

  const where: Prisma.ProjectWhereInput = { ...PUBLISHED };

  if (sdgParam) {
    const sdg = await resolveSdg(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    where.sdgs = { some: { sdgId: sdg.id } };
  }
  if (stage && ["PLANNED", "ONGOING", "COMPLETED"].includes(stage)) {
    where.stage = stage as Prisma.EnumProjectStageFilter;
  }
  if (featured !== undefined) where.featured = featured;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { summary: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { department: { contains: search, mode: "insensitive" } },
    ];
  }

  const [total, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      include: projectInclude,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: projects.map(mapProject), meta: paginationMeta(total, pg) });
}

export async function getProject(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug ?? "");
  const project = await prisma.project.findFirst({
    where: { slug, ...PUBLISHED },
    include: projectInclude,
  });
  if (!project) throw notFound("Project not found");
  res.json({ data: mapProject(project) });
}

// ──────────────────────────── publications ────────────────────────────

export async function listPublications(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 9 });
  const sdgParam = qs(query.sdg);
  const search = qs(query.search);
  const featured = qBool(query.featured);

  const where: Prisma.PublicationWhereInput = { ...PUBLISHED };

  if (sdgParam) {
    const sdg = await resolveSdg(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    where.sdgs = { some: { sdgId: sdg.id } };
  }
  if (featured !== undefined) where.featured = featured;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { abstract: { contains: search, mode: "insensitive" } },
      { journal: { contains: search, mode: "insensitive" } },
      { doi: { contains: search, mode: "insensitive" } },
      { authors: { some: { author: { name: { contains: search, mode: "insensitive" } } } } },
    ];
  }

  const [total, publications] = await Promise.all([
    prisma.publication.count({ where }),
    prisma.publication.findMany({
      where,
      include: publicationInclude,
      orderBy: [{ publicationDate: "desc" }, { createdAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: publications.map(mapPublication), meta: paginationMeta(total, pg) });
}

export async function getPublication(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? "");
  const publication = await prisma.publication.findFirst({
    where: { id, ...PUBLISHED },
    include: publicationInclude,
  });
  if (!publication) throw notFound("Publication not found");
  res.json({ data: mapPublication(publication) });
}

// ─────────────────────────────── news ───────────────────────────────

export async function listNews(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 9 });
  const sdgParam = qs(query.sdg);
  const category = qs(query.category);
  const search = qs(query.search);
  const featured = qBool(query.featured);

  const where: Prisma.NewsArticleWhereInput = { ...PUBLISHED };

  if (sdgParam) {
    const sdg = await resolveSdg(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    where.sdgs = { some: { sdgId: sdg.id } };
  }
  if (category) where.category = category;
  if (featured !== undefined) where.featured = featured;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { excerpt: { contains: search, mode: "insensitive" } },
      { content: { contains: search, mode: "insensitive" } },
    ];
  }

  const [total, articles] = await Promise.all([
    prisma.newsArticle.count({ where }),
    prisma.newsArticle.findMany({
      where,
      include: newsInclude,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: articles.map(mapNews), meta: paginationMeta(total, pg) });
}

export async function getNewsArticle(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug ?? "");
  const article = await prisma.newsArticle.findFirst({
    where: { slug, ...PUBLISHED },
    include: newsInclude,
  });
  if (!article) throw notFound("News article not found");
  res.json({ data: mapNews(article) });
}

// ─────────────────────────────── events ───────────────────────────────

export async function listEvents(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 9 });
  const sdgParam = qs(query.sdg);
  const when = qs(query.when) ?? "all";
  const search = qs(query.search);
  const now = new Date();

  const where: Prisma.EventWhereInput = { ...PUBLISHED };

  if (sdgParam) {
    const sdg = await resolveSdg(sdgParam);
    if (!sdg) {
      res.json({ data: [], meta: paginationMeta(0, pg) });
      return;
    }
    where.sdgs = { some: { sdgId: sdg.id } };
  }
  if (when === "upcoming") where.startDate = { gte: now };
  if (when === "past") where.startDate = { lt: now };
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.EventOrderByWithRelationInput[] =
    when === "upcoming"
      ? [{ startDate: "asc" }]
      : [{ startDate: "desc" }, { createdAt: "desc" }];

  const [total, events] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.findMany({
      where,
      include: eventInclude,
      orderBy,
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: events.map(mapEvent), meta: paginationMeta(total, pg) });
}

export async function getEvent(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug ?? "");
  const event = await prisma.event.findFirst({
    where: { slug, ...PUBLISHED },
    include: eventInclude,
  });
  if (!event) throw notFound("Event not found");
  res.json({ data: mapEvent(event) });
}

// ─────────────────────────── partnerships ───────────────────────────

export async function listPartnerships(_req: Request, res: Response): Promise<void> {
  const partnerships = await prisma.partnership.findMany({
    where: PUBLISHED,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  res.json({ data: partnerships });
}

// ───────────────────────────── galleries ─────────────────────────────

export async function listGalleries(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 12 });
  const where: Prisma.GalleryWhereInput = { ...PUBLISHED };

  const [total, galleries] = await Promise.all([
    prisma.gallery.count({ where }),
    prisma.gallery.findMany({
      where,
      include: galleryInclude,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: galleries.map(mapGallery), meta: paginationMeta(total, pg) });
}

export async function getGallery(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug ?? "");
  const gallery = await prisma.gallery.findFirst({
    where: { slug, ...PUBLISHED },
    include: galleryInclude,
  });
  if (!gallery) throw notFound("Gallery not found");
  res.json({ data: mapGallery(gallery) });
}

// ─────────────────────────── global search ───────────────────────────

export async function globalSearch(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const term = qs(query.q);
  if (!term || term.length < 2) {
    res.json({ data: { projects: [], publications: [], news: [], events: [] } });
    return;
  }

  const mode = "insensitive" as const;
  const [projects, publications, news, events] = await Promise.all([
    prisma.project.findMany({
      where: {
        ...PUBLISHED,
        OR: [
          { title: { contains: term, mode } },
          { summary: { contains: term, mode } },
        ],
      },
      include: projectInclude,
      take: 4,
    }),
    prisma.publication.findMany({
      where: {
        ...PUBLISHED,
        OR: [
          { title: { contains: term, mode } },
          { abstract: { contains: term, mode } },
        ],
      },
      include: publicationInclude,
      take: 4,
    }),
    prisma.newsArticle.findMany({
      where: {
        ...PUBLISHED,
        OR: [
          { title: { contains: term, mode } },
          { excerpt: { contains: term, mode } },
        ],
      },
      include: newsInclude,
      take: 4,
    }),
    prisma.event.findMany({
      where: {
        ...PUBLISHED,
        OR: [
          { title: { contains: term, mode } },
          { description: { contains: term, mode } },
        ],
      },
      include: eventInclude,
      take: 4,
    }),
  ]);

  res.json({
    data: {
      projects: projects.map(mapProject),
      publications: publications.map(mapPublication),
      news: news.map(mapNews),
      events: events.map(mapEvent),
    },
  });
}

// ───────────────────────── public interactions ─────────────────────────

export async function submitContact(req: Request, res: Response): Promise<void> {
  const input = body<{
    name: string;
    email: string;
    phone?: string | null;
    subject: string;
    message: string;
    website?: string;
  }>(req);

  // Honeypot — bots that fill the hidden field get a silent success.
  if (input.website) {
    res.json({ data: { message: "Thank you — your message has been received." } });
    return;
  }

  const msg = await prisma.contactMessage.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone || null,
      subject: input.subject,
      message: input.message,
      ip: req.ip ?? null,
    },
  });

  await logActivity({
    actorEmail: input.email,
    action: "contact.submitted",
    entity: "contactMessage",
    entityId: msg.id,
    ip: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  });

  res.status(201).json({
    data: {
      message:
        "Thank you — your message has been received. The SDG Office will respond using the contact details you provided.",
    },
  });
}

export async function subscribeNewsletter(req: Request, res: Response): Promise<void> {
  const input = body<{ email: string; name?: string | null; website?: string }>(req);
  const generic = {
    message: "Thank you for subscribing to ACU SDG updates.",
  };

  if (input.website) {
    res.json({ data: generic });
    return;
  }

  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email: input.email } });
  if (existing) {
    if (!existing.isActive) {
      await prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: {
          isActive: true,
          unsubscribedAt: null,
          name: input.name || existing.name,
        },
      });
    }
  } else {
    await prisma.newsletterSubscriber.create({
      data: { email: input.email, name: input.name || null, ip: req.ip ?? null },
    });
  }

  await logActivity({
    actorEmail: input.email,
    action: "newsletter.subscribed",
    entity: "newsletterSubscriber",
    ip: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  });

  res.status(201).json({ data: generic });
}

void contactSchema;
void newsletterSchema;
