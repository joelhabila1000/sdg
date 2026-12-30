"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSite = getSite;
exports.getHome = getHome;
exports.listSdgs = listSdgs;
exports.getSdgDetail = getSdgDetail;
exports.listProjects = listProjects;
exports.getProject = getProject;
exports.listPublications = listPublications;
exports.getPublication = getPublication;
exports.listNews = listNews;
exports.getNewsArticle = getNewsArticle;
exports.listEvents = listEvents;
exports.getEvent = getEvent;
exports.listPartnerships = listPartnerships;
exports.listGalleries = listGalleries;
exports.getGallery = getGallery;
exports.globalSearch = globalSearch;
exports.submitContact = submitContact;
exports.subscribeNewsletter = subscribeNewsletter;
const client_1 = require("@prisma/client");
const prisma_1 = require("../config/prisma");
const validate_1 = require("../middleware/validate");
const errors_1 = require("../utils/errors");
const pagination_1 = require("../utils/pagination");
const mappers_1 = require("../utils/mappers");
const settings_1 = require("../services/settings");
const audit_1 = require("../utils/audit");
const schemas_1 = require("../validators/schemas");
const qs = (v) => typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
const qBool = (v) => {
    if (v === "true" || v === "1")
        return true;
    if (v === "false" || v === "0")
        return false;
    return undefined;
};
const PUBLISHED = { status: client_1.ContentStatus.PUBLISHED, deletedAt: null };
async function resolveSdg(sdgParam) {
    const asNumber = Number(sdgParam);
    if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 17) {
        return prisma_1.prisma.sdg.findUnique({ where: { number: asNumber }, select: sdgRefWhere() });
    }
    return prisma_1.prisma.sdg.findUnique({ where: { slug: sdgParam }, select: sdgRefWhere() });
}
function sdgRefWhere() {
    return { id: true, number: true, slug: true, title: true, color: true };
}
// ─────────────────────────────── site ───────────────────────────────
async function getSite(_req, res) {
    const settings = await (0, settings_1.getAllSettings)();
    res.json({ data: settings });
}
async function getHome(_req, res) {
    const now = new Date();
    const [settings, sdgs, featuredProjects, latestNews, featuredPublications, upcomingEvents, partnerships] = await Promise.all([
        (0, settings_1.getAllSettings)(),
        prisma_1.prisma.sdg.findMany({
            orderBy: { number: "asc" },
            select: {
                ...mappers_1.sdgPublicSelect,
                _count: {
                    select: {
                        projects: { where: { project: { status: client_1.ContentStatus.PUBLISHED, deletedAt: null } } },
                    },
                },
            },
        }),
        prisma_1.prisma.project.findMany({
            where: { ...PUBLISHED, featured: true },
            include: mappers_1.projectInclude,
            orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
            take: 3,
        }),
        prisma_1.prisma.newsArticle.findMany({
            where: PUBLISHED,
            include: mappers_1.newsInclude,
            orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
            take: 3,
        }),
        prisma_1.prisma.publication.findMany({
            where: { ...PUBLISHED, featured: true },
            include: mappers_1.publicationInclude,
            orderBy: [{ publicationDate: "desc" }, { createdAt: "desc" }],
            take: 2,
        }),
        prisma_1.prisma.event.findMany({
            where: { ...PUBLISHED, startDate: { gte: now } },
            include: mappers_1.eventInclude,
            orderBy: { startDate: "asc" },
            take: 3,
        }),
        prisma_1.prisma.partnership.findMany({
            where: PUBLISHED,
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        }),
    ]);
    let projects = featuredProjects;
    if (projects.length === 0) {
        projects = await prisma_1.prisma.project.findMany({
            where: PUBLISHED,
            include: mappers_1.projectInclude,
            orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
            take: 3,
        });
    }
    const [projectCount, publicationCount, newsCount, eventCount] = await Promise.all([
        prisma_1.prisma.project.count({ where: PUBLISHED }),
        prisma_1.prisma.publication.count({ where: PUBLISHED }),
        prisma_1.prisma.newsArticle.count({ where: PUBLISHED }),
        prisma_1.prisma.event.count({ where: PUBLISHED }),
    ]);
    res.json({
        data: {
            settings,
            sdgs,
            featuredProjects: projects.map(mappers_1.mapProject),
            latestNews: latestNews.map(mappers_1.mapNews),
            featuredPublications: featuredPublications.map(mappers_1.mapPublication),
            upcomingEvents: upcomingEvents.map(mappers_1.mapEvent),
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
async function listSdgs(_req, res) {
    const sdgs = await prisma_1.prisma.sdg.findMany({
        orderBy: { number: "asc" },
        select: {
            ...mappers_1.sdgPublicSelect,
            _count: {
                select: {
                    projects: { where: { project: { status: client_1.ContentStatus.PUBLISHED, deletedAt: null } } },
                    publications: {
                        where: { publication: { status: client_1.ContentStatus.PUBLISHED, deletedAt: null } },
                    },
                    news: { where: { news: { status: client_1.ContentStatus.PUBLISHED, deletedAt: null } } },
                    events: { where: { event: { status: client_1.ContentStatus.PUBLISHED, deletedAt: null } } },
                },
            },
        },
    });
    res.json({ data: sdgs });
}
async function getSdgDetail(req, res) {
    const slugOrNumber = String(req.params.slug ?? "");
    const sdgRow = (await resolveSdg(slugOrNumber)) ??
        null;
    if (!sdgRow)
        throw (0, errors_1.notFound)("SDG not found");
    const sdg = await prisma_1.prisma.sdg.findUnique({ where: { id: sdgRow.id } });
    if (!sdg)
        throw (0, errors_1.notFound)("SDG not found");
    const [projects, publications, news, events] = await Promise.all([
        prisma_1.prisma.project.findMany({
            where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
            include: mappers_1.projectInclude,
            orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
            take: 12,
        }),
        prisma_1.prisma.publication.findMany({
            where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
            include: mappers_1.publicationInclude,
            orderBy: [{ publicationDate: "desc" }],
            take: 12,
        }),
        prisma_1.prisma.newsArticle.findMany({
            where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
            include: mappers_1.newsInclude,
            orderBy: [{ publishedAt: "desc" }],
            take: 6,
        }),
        prisma_1.prisma.event.findMany({
            where: { ...PUBLISHED, sdgs: { some: { sdgId: sdg.id } } },
            include: mappers_1.eventInclude,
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
            projects: projects.map(mappers_1.mapProject),
            publications: publications.map(mappers_1.mapPublication),
            news: news.map(mappers_1.mapNews),
            events: events.map(mappers_1.mapEvent),
        },
    });
}
// ───────────────────────────── projects ─────────────────────────────
async function listProjects(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 9 });
    const sdgParam = qs(query.sdg);
    const stage = qs(query.stage);
    const featured = qBool(query.featured);
    const search = qs(query.search);
    const where = { ...PUBLISHED };
    if (sdgParam) {
        const sdg = await resolveSdg(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        where.sdgs = { some: { sdgId: sdg.id } };
    }
    if (stage && ["PLANNED", "ONGOING", "COMPLETED"].includes(stage)) {
        where.stage = stage;
    }
    if (featured !== undefined)
        where.featured = featured;
    if (search) {
        where.OR = [
            { title: { contains: search } },
            { summary: { contains: search } },
            { description: { contains: search } },
            { department: { contains: search } },
        ];
    }
    const [total, projects] = await Promise.all([
        prisma_1.prisma.project.count({ where }),
        prisma_1.prisma.project.findMany({
            where,
            include: mappers_1.projectInclude,
            orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: projects.map(mappers_1.mapProject), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getProject(req, res) {
    const slug = String(req.params.slug ?? "");
    const project = await prisma_1.prisma.project.findFirst({
        where: { slug, ...PUBLISHED },
        include: mappers_1.projectInclude,
    });
    if (!project)
        throw (0, errors_1.notFound)("Project not found");
    res.json({ data: (0, mappers_1.mapProject)(project) });
}
// ──────────────────────────── publications ────────────────────────────
async function listPublications(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 9 });
    const sdgParam = qs(query.sdg);
    const search = qs(query.search);
    const featured = qBool(query.featured);
    const where = { ...PUBLISHED };
    if (sdgParam) {
        const sdg = await resolveSdg(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        where.sdgs = { some: { sdgId: sdg.id } };
    }
    if (featured !== undefined)
        where.featured = featured;
    if (search) {
        where.OR = [
            { title: { contains: search } },
            { abstract: { contains: search } },
            { journal: { contains: search } },
            { doi: { contains: search } },
            { authors: { some: { author: { name: { contains: search } } } } },
        ];
    }
    const [total, publications] = await Promise.all([
        prisma_1.prisma.publication.count({ where }),
        prisma_1.prisma.publication.findMany({
            where,
            include: mappers_1.publicationInclude,
            orderBy: [{ publicationDate: "desc" }, { createdAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: publications.map(mappers_1.mapPublication), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getPublication(req, res) {
    const id = String(req.params.id ?? "");
    const publication = await prisma_1.prisma.publication.findFirst({
        where: { id, ...PUBLISHED },
        include: mappers_1.publicationInclude,
    });
    if (!publication)
        throw (0, errors_1.notFound)("Publication not found");
    res.json({ data: (0, mappers_1.mapPublication)(publication) });
}
// ─────────────────────────────── news ───────────────────────────────
async function listNews(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 9 });
    const sdgParam = qs(query.sdg);
    const category = qs(query.category);
    const search = qs(query.search);
    const featured = qBool(query.featured);
    const where = { ...PUBLISHED };
    if (sdgParam) {
        const sdg = await resolveSdg(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        where.sdgs = { some: { sdgId: sdg.id } };
    }
    if (category)
        where.category = category;
    if (featured !== undefined)
        where.featured = featured;
    if (search) {
        where.OR = [
            { title: { contains: search } },
            { excerpt: { contains: search } },
            { content: { contains: search } },
        ];
    }
    const [total, articles] = await Promise.all([
        prisma_1.prisma.newsArticle.count({ where }),
        prisma_1.prisma.newsArticle.findMany({
            where,
            include: mappers_1.newsInclude,
            orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: articles.map(mappers_1.mapNews), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getNewsArticle(req, res) {
    const slug = String(req.params.slug ?? "");
    const article = await prisma_1.prisma.newsArticle.findFirst({
        where: { slug, ...PUBLISHED },
        include: mappers_1.newsInclude,
    });
    if (!article)
        throw (0, errors_1.notFound)("News article not found");
    res.json({ data: (0, mappers_1.mapNews)(article) });
}
// ─────────────────────────────── events ───────────────────────────────
async function listEvents(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 9 });
    const sdgParam = qs(query.sdg);
    const when = qs(query.when) ?? "all";
    const search = qs(query.search);
    const now = new Date();
    const where = { ...PUBLISHED };
    if (sdgParam) {
        const sdg = await resolveSdg(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        where.sdgs = { some: { sdgId: sdg.id } };
    }
    if (when === "upcoming")
        where.startDate = { gte: now };
    if (when === "past")
        where.startDate = { lt: now };
    if (search) {
        where.OR = [
            { title: { contains: search } },
            { description: { contains: search } },
            { location: { contains: search } },
        ];
    }
    const orderBy = when === "upcoming"
        ? [{ startDate: "asc" }]
        : [{ startDate: "desc" }, { createdAt: "desc" }];
    const [total, events] = await Promise.all([
        prisma_1.prisma.event.count({ where }),
        prisma_1.prisma.event.findMany({
            where,
            include: mappers_1.eventInclude,
            orderBy,
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: events.map(mappers_1.mapEvent), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getEvent(req, res) {
    const slug = String(req.params.slug ?? "");
    const event = await prisma_1.prisma.event.findFirst({
        where: { slug, ...PUBLISHED },
        include: mappers_1.eventInclude,
    });
    if (!event)
        throw (0, errors_1.notFound)("Event not found");
    res.json({ data: (0, mappers_1.mapEvent)(event) });
}
// ─────────────────────────── partnerships ───────────────────────────
async function listPartnerships(_req, res) {
    const partnerships = await prisma_1.prisma.partnership.findMany({
        where: PUBLISHED,
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    res.json({ data: partnerships });
}
// ───────────────────────────── galleries ─────────────────────────────
async function listGalleries(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 12 });
    const where = { ...PUBLISHED };
    const [total, galleries] = await Promise.all([
        prisma_1.prisma.gallery.count({ where }),
        prisma_1.prisma.gallery.findMany({
            where,
            include: mappers_1.galleryInclude,
            orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: galleries.map(mappers_1.mapGallery), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getGallery(req, res) {
    const slug = String(req.params.slug ?? "");
    const gallery = await prisma_1.prisma.gallery.findFirst({
        where: { slug, ...PUBLISHED },
        include: mappers_1.galleryInclude,
    });
    if (!gallery)
        throw (0, errors_1.notFound)("Gallery not found");
    res.json({ data: (0, mappers_1.mapGallery)(gallery) });
}
// ─────────────────────────── global search ───────────────────────────
async function globalSearch(req, res) {
    const query = req.query;
    const term = qs(query.q);
    if (!term || term.length < 2) {
        res.json({ data: { projects: [], publications: [], news: [], events: [] } });
        return;
    }
    const [projects, publications, news, events] = await Promise.all([
        prisma_1.prisma.project.findMany({
            where: {
                ...PUBLISHED,
                OR: [
                    { title: { contains: term } },
                    { summary: { contains: term } },
                ],
            },
            include: mappers_1.projectInclude,
            take: 4,
        }),
        prisma_1.prisma.publication.findMany({
            where: {
                ...PUBLISHED,
                OR: [
                    { title: { contains: term } },
                    { abstract: { contains: term } },
                ],
            },
            include: mappers_1.publicationInclude,
            take: 4,
        }),
        prisma_1.prisma.newsArticle.findMany({
            where: {
                ...PUBLISHED,
                OR: [
                    { title: { contains: term } },
                    { excerpt: { contains: term } },
                ],
            },
            include: mappers_1.newsInclude,
            take: 4,
        }),
        prisma_1.prisma.event.findMany({
            where: {
                ...PUBLISHED,
                OR: [
                    { title: { contains: term } },
                    { description: { contains: term } },
                ],
            },
            include: mappers_1.eventInclude,
            take: 4,
        }),
    ]);
    res.json({
        data: {
            projects: projects.map(mappers_1.mapProject),
            publications: publications.map(mappers_1.mapPublication),
            news: news.map(mappers_1.mapNews),
            events: events.map(mappers_1.mapEvent),
        },
    });
}
// ───────────────────────── public interactions ─────────────────────────
async function submitContact(req, res) {
    const input = (0, validate_1.body)(req);
    // Honeypot — bots that fill the hidden field get a silent success.
    if (input.website) {
        res.json({ data: { message: "Thank you — your message has been received." } });
        return;
    }
    const msg = await prisma_1.prisma.contactMessage.create({
        data: {
            name: input.name,
            email: input.email,
            phone: input.phone || null,
            subject: input.subject,
            message: input.message,
            ip: req.ip ?? null,
        },
    });
    await (0, audit_1.logActivity)({
        actorEmail: input.email,
        action: "contact.submitted",
        entity: "contactMessage",
        entityId: msg.id,
        ip: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
    });
    res.status(201).json({
        data: {
            message: "Thank you — your message has been received. The SDG Office will respond using the contact details you provided.",
        },
    });
}
async function subscribeNewsletter(req, res) {
    const input = (0, validate_1.body)(req);
    const generic = {
        message: "Thank you for subscribing to ACU SDG updates.",
    };
    if (input.website) {
        res.json({ data: generic });
        return;
    }
    const existing = await prisma_1.prisma.newsletterSubscriber.findUnique({ where: { email: input.email } });
    if (existing) {
        if (!existing.isActive) {
            await prisma_1.prisma.newsletterSubscriber.update({
                where: { id: existing.id },
                data: {
                    isActive: true,
                    unsubscribedAt: null,
                    name: input.name || existing.name,
                },
            });
        }
    }
    else {
        await prisma_1.prisma.newsletterSubscriber.create({
            data: { email: input.email, name: input.name || null, ip: req.ip ?? null },
        });
    }
    await (0, audit_1.logActivity)({
        actorEmail: input.email,
        action: "newsletter.subscribed",
        entity: "newsletterSubscriber",
        ip: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
    });
    res.status(201).json({ data: generic });
}
void schemas_1.contactSchema;
void schemas_1.newsletterSchema;
//# sourceMappingURL=publicController.js.map