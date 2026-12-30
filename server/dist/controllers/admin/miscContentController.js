"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAdminPartnerships = listAdminPartnerships;
exports.getAdminPartnership = getAdminPartnership;
exports.createPartnership = createPartnership;
exports.updatePartnership = updatePartnership;
exports.deletePartnership = deletePartnership;
exports.listAdminGalleries = listAdminGalleries;
exports.getAdminGallery = getAdminGallery;
exports.createGallery = createGallery;
exports.updateGallery = updateGallery;
exports.deleteGallery = deleteGallery;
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
async function listAdminPartnerships(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 10 });
    const where = { deletedAt: null };
    const status = (0, contentHelpers_1.parseStatusFilter)(qs(query.status));
    if (status)
        where.status = status;
    const type = qs(query.type);
    if (type && PARTNERSHIP_TYPES.includes(type)) {
        where.type = type;
    }
    const search = qs(query.search);
    if (search)
        where.OR = (0, contentHelpers_1.searchOr)(search, ["name", "description", "country"]);
    const [total, partnerships] = await Promise.all([
        prisma_1.prisma.partnership.count({ where }),
        prisma_1.prisma.partnership.findMany({
            where,
            orderBy: [{ updatedAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: partnerships, meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getAdminPartnership(req, res) {
    const { id } = (0, validate_1.params)(req);
    const partnership = await prisma_1.prisma.partnership.findFirst({ where: { id, deletedAt: null } });
    if (!partnership)
        throw (0, errors_1.notFound)("Partnership not found");
    res.json({ data: partnership });
}
async function createPartnership(req, res) {
    const user = req.auth.user;
    const input = (0, validate_1.body)(req);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status);
    const partnership = await prisma_1.prisma.partnership.create({
        data: {
            name: input.name,
            type: input.type,
            description: input.description,
            logoUrl: (0, contentHelpers_1.emptyToNull)(input.logoUrl),
            website: (0, contentHelpers_1.emptyToNull)(input.website),
            country: (0, contentHelpers_1.emptyToNull)(input.country),
            sortOrder: input.sortOrder ?? 0,
            isDemo: input.isDemo ?? false,
            status,
            publishedAt,
        },
    });
    await (0, audit_1.logRequestActivity)(req, "partnership.created", "partnership", partnership.id, {
        name: partnership.name,
        status: partnership.status,
    });
    res.status(201).json({ data: partnership });
}
async function updatePartnership(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.partnership.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("Partnership not found");
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status, existing);
    const partnership = await prisma_1.prisma.partnership.update({
        where: { id },
        data: {
            name: input.name,
            type: input.type,
            description: input.description,
            logoUrl: (0, contentHelpers_1.emptyToNull)(input.logoUrl),
            website: (0, contentHelpers_1.emptyToNull)(input.website),
            country: (0, contentHelpers_1.emptyToNull)(input.country),
            sortOrder: input.sortOrder ?? existing.sortOrder,
            isDemo: input.isDemo ?? existing.isDemo,
            status,
            publishedAt,
        },
    });
    await (0, audit_1.logRequestActivity)(req, "partnership.updated", "partnership", partnership.id, {
        name: partnership.name,
        status: partnership.status,
    });
    res.json({ data: partnership });
}
async function deletePartnership(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role))
        throw (0, errors_1.forbidden)("Only administrators can delete content");
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.partnership.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("Partnership not found");
    await prisma_1.prisma.partnership.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await (0, audit_1.logRequestActivity)(req, "partnership.deleted", "partnership", id, { name: existing.name });
    res.json({ data: { success: true } });
}
// ══════════════════════════════ GALLERIES ══════════════════════════════
const galleryImageCreates = (images) => images.map((img, index) => ({
    url: img.url,
    alt: img.alt ?? "",
    caption: (0, contentHelpers_1.emptyToNull)(img.caption),
    sortOrder: index,
}));
async function listAdminGalleries(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 10 });
    const where = { deletedAt: null };
    const status = (0, contentHelpers_1.parseStatusFilter)(qs(query.status));
    if (status)
        where.status = status;
    const search = qs(query.search);
    if (search)
        where.OR = (0, contentHelpers_1.searchOr)(search, ["title", "description"]);
    const [total, galleries] = await Promise.all([
        prisma_1.prisma.gallery.count({ where }),
        prisma_1.prisma.gallery.findMany({
            where,
            include: mappers_1.galleryInclude,
            orderBy: [{ updatedAt: "desc" }],
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: galleries.map(mappers_1.mapGallery), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getAdminGallery(req, res) {
    const { id } = (0, validate_1.params)(req);
    const gallery = await prisma_1.prisma.gallery.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.galleryInclude,
    });
    if (!gallery)
        throw (0, errors_1.notFound)("Gallery not found");
    res.json({ data: (0, mappers_1.mapGallery)(gallery) });
}
async function createGallery(req, res) {
    const user = req.auth.user;
    const input = (0, validate_1.body)(req);
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status);
    const slug = input.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.gallery), input.slug)
        : await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.gallery), input.title);
    const gallery = await prisma_1.prisma.gallery.create({
        data: {
            title: input.title,
            slug,
            description: (0, contentHelpers_1.emptyToNull)(input.description),
            isDemo: input.isDemo ?? false,
            status,
            publishedAt,
            createdById: user.id,
            images: { create: galleryImageCreates(input.images) },
        },
        include: mappers_1.galleryInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "gallery.created", "gallery", gallery.id, {
        title: gallery.title,
        status: gallery.status,
    });
    res.status(201).json({ data: (0, mappers_1.mapGallery)(gallery) });
}
async function updateGallery(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.gallery.findFirst({
        where: { id, deletedAt: null },
        include: mappers_1.galleryInclude,
    });
    if (!existing)
        throw (0, errors_1.notFound)("Gallery not found");
    const { status, publishedAt } = (0, contentHelpers_1.computeStatusAndDates)(user.role, input.status, existing);
    const slug = input.slug && input.slug !== existing.slug
        ? await (0, slug_1.ensureUniqueSlug)((0, contentHelpers_1.asSlugDelegate)(prisma_1.prisma.gallery), input.slug, existing.id)
        : existing.slug;
    const gallery = await prisma_1.prisma.gallery.update({
        where: { id },
        data: {
            title: input.title,
            slug,
            description: (0, contentHelpers_1.emptyToNull)(input.description),
            isDemo: input.isDemo ?? existing.isDemo,
            status,
            publishedAt,
            images: { deleteMany: {}, create: galleryImageCreates(input.images) },
        },
        include: mappers_1.galleryInclude,
    });
    await (0, audit_1.logRequestActivity)(req, "gallery.updated", "gallery", gallery.id, {
        title: gallery.title,
        status: gallery.status,
    });
    res.json({ data: (0, mappers_1.mapGallery)(gallery) });
}
async function deleteGallery(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role))
        throw (0, errors_1.forbidden)("Only administrators can delete content");
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.gallery.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("Gallery not found");
    await prisma_1.prisma.gallery.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
    await (0, audit_1.logRequestActivity)(req, "gallery.deleted", "gallery", id, { title: existing.title });
    res.json({ data: { success: true } });
}
//# sourceMappingURL=miscContentController.js.map