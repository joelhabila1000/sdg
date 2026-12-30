"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAdminProjects = listAdminProjects;
exports.getAdminProject = getAdminProject;
exports.createProject = createProject;
exports.updateProject = updateProject;
exports.deleteProject = deleteProject;
exports.listAdminPublications = listAdminPublications;
exports.getAdminPublication = getAdminPublication;
exports.createPublication = createPublication;
exports.updatePublication = updatePublication;
exports.deletePublication = deletePublication;
exports.listAdminNews = listAdminNews;
exports.getAdminNews = getAdminNews;
exports.createNews = createNews;
exports.updateNews = updateNews;
exports.deleteNews = deleteNews;
exports.listAdminEvents = listAdminEvents;
exports.getAdminEvent = getAdminEvent;
exports.createEvent = createEvent;
exports.updateEvent = updateEvent;
exports.deleteEvent = deleteEvent;
exports.listAdminSdgOptions = listAdminSdgOptions;
const prisma_1 = require("../../config/prisma");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const pagination_1 = require("../../utils/pagination");
const slug_1 = require("../../utils/slug");
const audit_1 = require("../../utils/audit");
const mappers_1 = require("../../utils/mappers");
const contentAccess_1 = require("../../services/contentAccess");
const contentHelpers_1 = require("../../services/contentHelpers");
const qs = (v) => typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
const qBool = (v) => {
    if (v === "true" || v === "1")
        return true;
    if (v === "false" || v === "0")
        return false;
    return undefined;
};
async function resolveSdgFilterId(sdgParam) {
    if (!sdgParam)
        return undefined;
    const asNumber = Number(sdgParam);
    if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= 17) {
        return prisma_1.prisma.sdg.findUnique({ where: { number: asNumber }, select: { id: true } });
    }
    return prisma_1.prisma.sdg.findUnique({ where: { slug: sdgParam }, select: { id: true } });
}
async function coordinatorSdgIds(req) {
    if (req.auth.user.role !== "SDG_COORDINATOR")
        return null;
    return (0, contentAccess_1.getCoordinatorSdgIds)(req.auth.user.id);
}
// ═══════════════════════════════ PROJECTS ═══════════════════════════════
async function listAdminProjects(req, res) {
    const user = req.auth.user;
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 10 });
    const where = { deletedAt: null };
    const conditions = [];
    const status = (0, contentHelpers_1.parseStatusFilter)(qs(query.status));
    if (status)
        where.status = status;
    const stage = qs(query.stage);
    if (stage && ["PLANNED", "ONGOING", "COMPLETED"].includes(stage)) {
        where.stage = stage;
    }
    const sdgParam = qs(query.sdg);
    if (sdgParam) {
        const sdg = await resolveSdgFilterId(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
    }
    const coordIds = await coordinatorSdgIds(req);
    if (coordIds)
        conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
    if (conditions.length)
        where.AND = conditions;
    const search = qs(query.search);
    if (search)
        where.OR = (0, contentHelpers_1.searchOr)(search, ["title", "summary", "department"]);
    const [total, projects] = await Promise.all([
        prisma_1.prisma.project.count({ where }),
        prisma_1.prisma.project.findMany({
            where,
            include: mappers_1.projectInclude,
            orderBy: [{ updatedAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: projects.map(mappers_1.mapProject), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getAdminProject(req, res) {
    const { id } = (0, validate_1.params)(req);
    const project = await prisma_1.prisma.project.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.projectInclude,
    });
    if (!project)
        throw (0, errors_1.notFound)("Project not found");
    if (req.auth.user.role === "SDG_COORDINATOR") {
        await (0, contentAccess_1.assertCoordinatorCanAccessItem)(req.auth.user, (0, contentHelpers_1.extractSdgIds)(project.sdgs));
    }
    res.json({ data: (0, mappers_1.mapProject)(project) });
}
async function createProject(req, res) {
    const user = req.auth.user;
    const input = (0, validate_1.body)(req);
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status);
    const slug = input.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.project), input.slug)
        : await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.project), input.title);
    const project = await prisma_1.prisma.project.create({
        data: {
            title: input.title,
            slug,
            summary: input.summary,
            description: input.description,
            imageUrl: (0, contentHelpers_1.emptyToNull)(input.imageUrl),
            location: (0, contentHelpers_1.emptyToNull)(input.location),
            department: (0, contentHelpers_1.emptyToNull)(input.department),
            coordinator: (0, contentHelpers_1.emptyToNull)(input.coordinator),
            startDate: (0, contentHelpers_1.toDateOrNull)(input.startDate),
            endDate: (0, contentHelpers_1.toDateOrNull)(input.endDate),
            stage: input.stage,
            status,
            outcomes: (0, contentHelpers_1.emptyToNull)(input.outcomes),
            impact: (0, contentHelpers_1.emptyToNull)(input.impact),
            impactStats: input.impactStats ?? undefined,
            featured: input.featured ?? false,
            isDemo: input.isDemo ?? false,
            publishedAt,
            createdById: user.id,
            sdgs: { create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
            images: input.imageUrl
                ? { create: [{ url: input.imageUrl, alt: input.title, sortOrder: 0 }] }
                : undefined,
        },
        include: mappers_1.projectInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "project.created", "project", project.id, {
        title: project.title,
        status: project.status,
    });
    res.status(201).json({ data: (0, mappers_1.mapProject)(project) });
}
async function updateProject(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.project.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.projectInclude,
    });
    if (!existing)
        throw (0, errors_1.notFound)("Project not found");
    await (0, contentAccess_1.assertCoordinatorCanAccessItem)(user, (0, contentHelpers_1.extractSdgIds)(existing.sdgs));
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status, existing);
    const slug = input.slug && input.slug !== existing.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.project), input.slug, existing.id)
        : existing.slug;
    const imageUrl = (0, contentHelpers_1.emptyToNull)(input.imageUrl);
    const hadImage = existing.images.length > 0;
    const project = await prisma_1.prisma.project.update({
        where: { id },
        data: {
            title: input.title,
            slug,
            summary: input.summary,
            description: input.description,
            imageUrl,
            location: (0, contentHelpers_1.emptyToNull)(input.location),
            department: (0, contentHelpers_1.emptyToNull)(input.department),
            coordinator: (0, contentHelpers_1.emptyToNull)(input.coordinator),
            startDate: (0, contentHelpers_1.toDateOrNull)(input.startDate),
            endDate: (0, contentHelpers_1.toDateOrNull)(input.endDate),
            stage: input.stage,
            status,
            outcomes: (0, contentHelpers_1.emptyToNull)(input.outcomes),
            impact: (0, contentHelpers_1.emptyToNull)(input.impact),
            impactStats: input.impactStats ?? undefined,
            featured: input.featured ?? existing.featured,
            isDemo: input.isDemo ?? existing.isDemo,
            publishedAt,
            sdgs: { deleteMany: {}, create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
            ...(imageUrl && !hadImage
                ? { images: { create: [{ url: imageUrl, alt: input.title, sortOrder: 0 }] } }
                : {}),
        },
        include: mappers_1.projectInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "project.updated", "project", project.id, {
        title: project.title,
        status: project.status,
    });
    res.json({ data: (0, mappers_1.mapProject)(project) });
}
async function deleteProject(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role))
        throw (0, errors_1.forbidden)("Only administrators can delete content");
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.project.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("Project not found");
    await prisma_1.prisma.project.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await (0, audit_1.logRequestActivity)(req, "project.deleted", "project", id, { title: existing.title });
    res.json({ data: { success: true } });
}
// ═════════════════════════════ PUBLICATIONS ═════════════════════════════
async function listAdminPublications(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 10 });
    const where = { deletedAt: null };
    const conditions = [];
    const status = (0, contentHelpers_1.parseStatusFilter)(qs(query.status));
    if (status)
        where.status = status;
    if (qBool(query.featured) !== undefined)
        where.featured = qBool(query.featured);
    const sdgParam = qs(query.sdg);
    if (sdgParam) {
        const sdg = await resolveSdgFilterId(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
    }
    const coordIds = await coordinatorSdgIds(req);
    if (coordIds)
        conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
    if (conditions.length)
        where.AND = conditions;
    const search = qs(query.search);
    if (search) {
        where.OR = (0, contentHelpers_1.searchOr)(search, ["title", "abstract", "journal"]);
    }
    const [total, publications] = await Promise.all([
        prisma_1.prisma.publication.count({ where }),
        prisma_1.prisma.publication.findMany({
            where,
            include: mappers_1.publicationInclude,
            orderBy: [{ updatedAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: publications.map(mappers_1.mapPublication), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getAdminPublication(req, res) {
    const { id } = (0, validate_1.params)(req);
    const publication = await prisma_1.prisma.publication.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.publicationInclude,
    });
    if (!publication)
        throw (0, errors_1.notFound)("Publication not found");
    if (req.auth.user.role === "SDG_COORDINATOR") {
        await (0, contentAccess_1.assertCoordinatorCanAccessItem)(req.auth.user, (0, contentHelpers_1.extractSdgIds)(publication.sdgs));
    }
    res.json({ data: (0, mappers_1.mapPublication)(publication) });
}
async function createPublication(req, res) {
    const user = req.auth.user;
    const input = (0, validate_1.body)(req);
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status);
    const authors = await (0, contentHelpers_1.resolveAuthors)(input.authors);
    const publication = await prisma_1.prisma.publication.create({
        data: {
            title: input.title,
            abstract: input.abstract,
            journal: (0, contentHelpers_1.emptyToNull)(input.journal),
            publicationDate: (0, contentHelpers_1.toDateOrNull)(input.publicationDate),
            pdfUrl: (0, contentHelpers_1.emptyToNull)(input.pdfUrl),
            doi: (0, contentHelpers_1.emptyToNull)(input.doi),
            featured: input.featured ?? false,
            isDemo: input.isDemo ?? false,
            status,
            publishedAt,
            createdById: user.id,
            sdgs: { create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
            authors: { create: authors },
        },
        include: mappers_1.publicationInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "publication.created", "publication", publication.id, {
        title: publication.title,
        status: publication.status,
    });
    res.status(201).json({ data: (0, mappers_1.mapPublication)(publication) });
}
async function updatePublication(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.publication.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.publicationInclude,
    });
    if (!existing)
        throw (0, errors_1.notFound)("Publication not found");
    await (0, contentAccess_1.assertCoordinatorCanAccessItem)(user, (0, contentHelpers_1.extractSdgIds)(existing.sdgs));
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status, existing);
    const authors = await (0, contentHelpers_1.resolveAuthors)(input.authors);
    const publication = await prisma_1.prisma.publication.update({
        where: { id },
        data: {
            title: input.title,
            abstract: input.abstract,
            journal: (0, contentHelpers_1.emptyToNull)(input.journal),
            publicationDate: (0, contentHelpers_1.toDateOrNull)(input.publicationDate),
            pdfUrl: (0, contentHelpers_1.emptyToNull)(input.pdfUrl),
            doi: (0, contentHelpers_1.emptyToNull)(input.doi),
            featured: input.featured ?? existing.featured,
            isDemo: input.isDemo ?? existing.isDemo,
            status,
            publishedAt,
            sdgs: { deleteMany: {}, create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
            authors: { deleteMany: {}, create: authors },
        },
        include: mappers_1.publicationInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "publication.updated", "publication", publication.id, {
        title: publication.title,
        status: publication.status,
    });
    res.json({ data: (0, mappers_1.mapPublication)(publication) });
}
async function deletePublication(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role))
        throw (0, errors_1.forbidden)("Only administrators can delete content");
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.publication.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("Publication not found");
    await prisma_1.prisma.publication.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await (0, audit_1.logRequestActivity)(req, "publication.deleted", "publication", id, { title: existing.title });
    res.json({ data: { success: true } });
}
// ═════════════════════════════════ NEWS ═════════════════════════════════
async function listAdminNews(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 10 });
    const where = { deletedAt: null };
    const conditions = [];
    const status = (0, contentHelpers_1.parseStatusFilter)(qs(query.status));
    if (status)
        where.status = status;
    const category = qs(query.category);
    if (category)
        where.category = category;
    const sdgParam = qs(query.sdg);
    if (sdgParam) {
        const sdg = await resolveSdgFilterId(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
    }
    const coordIds = await coordinatorSdgIds(req);
    if (coordIds)
        conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
    if (conditions.length)
        where.AND = conditions;
    const search = qs(query.search);
    if (search)
        where.OR = (0, contentHelpers_1.searchOr)(search, ["title", "excerpt", "category"]);
    const [total, articles] = await Promise.all([
        prisma_1.prisma.newsArticle.count({ where }),
        prisma_1.prisma.newsArticle.findMany({
            where,
            include: mappers_1.newsInclude,
            orderBy: [{ updatedAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: articles.map(mappers_1.mapNews), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getAdminNews(req, res) {
    const { id } = (0, validate_1.params)(req);
    const article = await prisma_1.prisma.newsArticle.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.newsInclude,
    });
    if (!article)
        throw (0, errors_1.notFound)("News article not found");
    if (req.auth.user.role === "SDG_COORDINATOR") {
        await (0, contentAccess_1.assertCoordinatorCanAccessItem)(req.auth.user, (0, contentHelpers_1.extractSdgIds)(article.sdgs));
    }
    res.json({ data: (0, mappers_1.mapNews)(article) });
}
async function createNews(req, res) {
    const user = req.auth.user;
    const input = (0, validate_1.body)(req);
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status);
    const slug = input.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.newsArticle), input.slug)
        : await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.newsArticle), input.title);
    const article = await prisma_1.prisma.newsArticle.create({
        data: {
            title: input.title,
            slug,
            excerpt: input.excerpt,
            content: input.content,
            imageUrl: (0, contentHelpers_1.emptyToNull)(input.imageUrl),
            category: (0, contentHelpers_1.emptyToNull)(input.category),
            featured: input.featured ?? false,
            isDemo: input.isDemo ?? false,
            status,
            publishedAt,
            createdById: user.id,
            sdgs: { create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
        },
        include: mappers_1.newsInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "news.created", "news", article.id, {
        title: article.title,
        status: article.status,
    });
    res.status(201).json({ data: (0, mappers_1.mapNews)(article) });
}
async function updateNews(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.newsArticle.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.newsInclude,
    });
    if (!existing)
        throw (0, errors_1.notFound)("News article not found");
    await (0, contentAccess_1.assertCoordinatorCanAccessItem)(user, (0, contentHelpers_1.extractSdgIds)(existing.sdgs));
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status, existing);
    const slug = input.slug && input.slug !== existing.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.newsArticle), input.slug, existing.id)
        : existing.slug;
    const article = await prisma_1.prisma.newsArticle.update({
        where: { id },
        data: {
            title: input.title,
            slug,
            excerpt: input.excerpt,
            content: input.content,
            imageUrl: (0, contentHelpers_1.emptyToNull)(input.imageUrl),
            category: (0, contentHelpers_1.emptyToNull)(input.category),
            featured: input.featured ?? existing.featured,
            isDemo: input.isDemo ?? existing.isDemo,
            status,
            publishedAt,
            sdgs: { deleteMany: {}, create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
        },
        include: mappers_1.newsInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "news.updated", "news", article.id, {
        title: article.title,
        status: article.status,
    });
    res.json({ data: (0, mappers_1.mapNews)(article) });
}
async function deleteNews(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role))
        throw (0, errors_1.forbidden)("Only administrators can delete content");
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.newsArticle.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("News article not found");
    await prisma_1.prisma.newsArticle.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await (0, audit_1.logRequestActivity)(req, "news.deleted", "news", id, { title: existing.title });
    res.json({ data: { success: true } });
}
// ═════════════════════════════════ EVENTS ═══════════════════════════════
async function listAdminEvents(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 10 });
    const where = { deletedAt: null };
    const conditions = [];
    const status = (0, contentHelpers_1.parseStatusFilter)(qs(query.status));
    if (status)
        where.status = status;
    const when = qs(query.when);
    const now = new Date();
    if (when === "upcoming")
        where.startDate = { gte: now };
    if (when === "past")
        where.startDate = { lt: now };
    const sdgParam = qs(query.sdg);
    if (sdgParam) {
        const sdg = await resolveSdgFilterId(sdgParam);
        if (!sdg) {
            res.json({ data: [], meta: (0, pagination_1.paginationMeta)(0, pg) });
            return;
        }
        conditions.push({ sdgs: { some: { sdgId: sdg.id } } });
    }
    const coordIds = await coordinatorSdgIds(req);
    if (coordIds)
        conditions.push({ sdgs: { some: { sdgId: { in: coordIds } } } });
    if (conditions.length)
        where.AND = conditions;
    const search = qs(query.search);
    if (search)
        where.OR = (0, contentHelpers_1.searchOr)(search, ["title", "description", "location"]);
    const [total, events] = await Promise.all([
        prisma_1.prisma.event.count({ where }),
        prisma_1.prisma.event.findMany({
            where,
            include: mappers_1.eventInclude,
            orderBy: [{ updatedAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: events.map(mappers_1.mapEvent), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getAdminEvent(req, res) {
    const { id } = (0, validate_1.params)(req);
    const event = await prisma_1.prisma.event.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.eventInclude,
    });
    if (!event)
        throw (0, errors_1.notFound)("Event not found");
    if (req.auth.user.role === "SDG_COORDINATOR") {
        await (0, contentAccess_1.assertCoordinatorCanAccessItem)(req.auth.user, (0, contentHelpers_1.extractSdgIds)(event.sdgs));
    }
    res.json({ data: (0, mappers_1.mapEvent)(event) });
}
async function createEvent(req, res) {
    const user = req.auth.user;
    const input = (0, validate_1.body)(req);
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status);
    const slug = input.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.event), input.slug)
        : await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.event), input.title);
    const event = await prisma_1.prisma.event.create({
        data: {
            title: input.title,
            slug,
            description: input.description,
            location: (0, contentHelpers_1.emptyToNull)(input.location),
            startDate: new Date(input.startDate),
            endDate: (0, contentHelpers_1.toDateOrNull)(input.endDate),
            imageUrl: (0, contentHelpers_1.emptyToNull)(input.imageUrl),
            category: (0, contentHelpers_1.emptyToNull)(input.category),
            isDemo: input.isDemo ?? false,
            status,
            publishedAt,
            createdById: user.id,
            sdgs: { create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
        },
        include: mappers_1.eventInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "event.created", "event", event.id, {
        title: event.title,
        status: event.status,
    });
    res.status(201).json({ data: (0, mappers_1.mapEvent)(event) });
}
async function updateEvent(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.event.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.eventInclude,
    });
    if (!existing)
        throw (0, errors_1.notFound)("Event not found");
    await (0, contentAccess_1.assertCoordinatorCanAccessItem)(user, (0, contentHelpers_1.extractSdgIds)(existing.sdgs));
    await (0, contentAccess_1.assertCoordinatorSdgScope)(user, input.sdgIds);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status, existing);
    const slug = input.slug && input.slug !== existing.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.event), input.slug, existing.id)
        : existing.slug;
    const event = await prisma_1.prisma.event.update({
        where: { id },
        data: {
            title: input.title,
            slug,
            description: input.description,
            location: (0, contentHelpers_1.emptyToNull)(input.location),
            startDate: new Date(input.startDate),
            endDate: (0, contentHelpers_1.toDateOrNull)(input.endDate),
            imageUrl: (0, contentHelpers_1.emptyToNull)(input.imageUrl),
            category: (0, contentHelpers_1.emptyToNull)(input.category),
            isDemo: input.isDemo ?? existing.isDemo,
            status,
            publishedAt,
            sdgs: { deleteMany: {}, create: (0, contentHelpers_1.sdgLinkCreates)(input.sdgIds) },
        },
        include: mappers_1.eventInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "event.updated", "event", event.id, {
        title: event.title,
        status: event.status,
    });
    res.json({ data: (0, mappers_1.mapEvent)(event) });
}
async function deleteEvent(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role))
        throw (0, errors_1.forbidden)("Only administrators can delete content");
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.event.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("Event not found");
    await prisma_1.prisma.event.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await (0, audit_1.logRequestActivity)(req, "event.deleted", "event", id, { title: existing.title });
    res.json({ data: { success: true } });
}
// convenience for edit forms: full SDG list for selects
async function listAdminSdgOptions(_req, res) {
    const sdgs = await prisma_1.prisma.sdg.findMany({
        orderBy: { number: "asc" },
        select: { id: true, number: true, slug: true, title: true, color: true },
    });
    res.json({ data: sdgs });
}
//# sourceMappingURL=contentController.js.map