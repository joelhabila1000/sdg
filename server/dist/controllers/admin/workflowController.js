"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitForReview = submitForReview;
exports.approveContent = approveContent;
exports.rejectContent = rejectContent;
const prisma_1 = require("../../config/prisma");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const audit_1 = require("../../utils/audit");
const contentAccess_1 = require("../../services/contentAccess");
const adapters = {
    projects: {
        entity: "project",
        hasSdgs: true,
        async find(id) {
            const row = await prisma_1.prisma.project.findFirst({
                where: { id, deletedAt: null },
                include: { sdgs: { select: { sdgId: true } } },
            });
            if (!row)
                return null;
            return {
                id: row.id,
                status: row.status,
                label: row.title,
                hasSdgs: true,
                sdgIds: row.sdgs.map((s) => s.sdgId),
                publishedAt: row.publishedAt,
            };
        },
        async update(id, data) {
            return prisma_1.prisma.project.update({
                where: { id },
                data,
                select: { id: true, status: true },
            });
        },
    },
    publications: {
        entity: "publication",
        hasSdgs: true,
        async find(id) {
            const row = await prisma_1.prisma.publication.findFirst({
                where: { id, deletedAt: null },
                include: { sdgs: { select: { sdgId: true } } },
            });
            if (!row)
                return null;
            return {
                id: row.id,
                status: row.status,
                label: row.title,
                hasSdgs: true,
                sdgIds: row.sdgs.map((s) => s.sdgId),
                publishedAt: row.publishedAt,
            };
        },
        async update(id, data) {
            return prisma_1.prisma.publication.update({
                where: { id },
                data,
                select: { id: true, status: true },
            });
        },
    },
    news: {
        entity: "news",
        hasSdgs: true,
        async find(id) {
            const row = await prisma_1.prisma.newsArticle.findFirst({
                where: { id, deletedAt: null },
                include: { sdgs: { select: { sdgId: true } } },
            });
            if (!row)
                return null;
            return {
                id: row.id,
                status: row.status,
                label: row.title,
                hasSdgs: true,
                sdgIds: row.sdgs.map((s) => s.sdgId),
                publishedAt: row.publishedAt,
            };
        },
        async update(id, data) {
            return prisma_1.prisma.newsArticle.update({
                where: { id },
                data,
                select: { id: true, status: true },
            });
        },
    },
    events: {
        entity: "event",
        hasSdgs: true,
        async find(id) {
            const row = await prisma_1.prisma.event.findFirst({
                where: { id, deletedAt: null },
                include: { sdgs: { select: { sdgId: true } } },
            });
            if (!row)
                return null;
            return {
                id: row.id,
                status: row.status,
                label: row.title,
                hasSdgs: true,
                sdgIds: row.sdgs.map((s) => s.sdgId),
                publishedAt: row.publishedAt,
            };
        },
        async update(id, data) {
            return prisma_1.prisma.event.update({
                where: { id },
                data,
                select: { id: true, status: true },
            });
        },
    },
    partnerships: {
        entity: "partnership",
        hasSdgs: false,
        async find(id) {
            const row = await prisma_1.prisma.partnership.findFirst({ where: { id, deletedAt: null } });
            if (!row)
                return null;
            return {
                id: row.id,
                status: row.status,
                label: row.name,
                hasSdgs: false,
                sdgIds: [],
                publishedAt: row.publishedAt,
            };
        },
        async update(id, data) {
            return prisma_1.prisma.partnership.update({
                where: { id },
                data,
                select: { id: true, status: true },
            });
        },
    },
    galleries: {
        entity: "gallery",
        hasSdgs: false,
        async find(id) {
            const row = await prisma_1.prisma.gallery.findFirst({ where: { id, deletedAt: null } });
            if (!row)
                return null;
            return {
                id: row.id,
                status: row.status,
                label: row.title,
                hasSdgs: false,
                sdgIds: [],
                publishedAt: row.publishedAt,
            };
        },
        async update(id, data) {
            return prisma_1.prisma.gallery.update({
                where: { id },
                data,
                select: { id: true, status: true },
            });
        },
    },
};
function getAdapter(req) {
    const { resource, id } = (0, validate_1.params)(req);
    const adapter = adapters[resource];
    if (!adapter)
        throw (0, errors_1.notFound)("Unknown content resource");
    return { adapter, id };
}
async function loadItem(req) {
    const { adapter, id } = getAdapter(req);
    const item = await adapter.find(id);
    if (!item)
        throw (0, errors_1.notFound)("Content item not found");
    return { adapter, item };
}
/** POST /api/admin/:resource/:id/submit — submit draft/rejected content for review */
async function submitForReview(req, res) {
    const user = req.auth.user;
    const { adapter, item } = await loadItem(req);
    if (user.role === "SDG_COORDINATOR") {
        if (!adapter.hasSdgs)
            throw (0, errors_1.forbidden)("SDG coordinators cannot manage this content type");
        await (0, contentAccess_1.assertCoordinatorCanAccessItem)(user, item.sdgIds);
    }
    if (item.status !== "DRAFT" && item.status !== "REJECTED") {
        throw (0, errors_1.badRequest)("Only draft or rejected content can be submitted for review.");
    }
    const updated = await adapter.update(item.id, { status: "PENDING_REVIEW", reviewNote: null });
    await (0, audit_1.logRequestActivity)(req, `${adapter.entity}.submitted`, adapter.entity, item.id, {
        label: item.label,
    });
    res.json({ data: updated });
}
/** POST /api/admin/:resource/:id/approve — administrators publish content */
async function approveContent(req, res) {
    const user = req.auth.user;
    if (!(0, contentAccess_1.canPublish)(user.role))
        throw (0, errors_1.forbidden)("Only administrators can approve and publish content");
    const { adapter, item } = await loadItem(req);
    const updated = await adapter.update(item.id, {
        status: "PUBLISHED",
        publishedAt: item.publishedAt ?? new Date(),
        reviewNote: null,
    });
    await (0, audit_1.logRequestActivity)(req, `${adapter.entity}.approved`, adapter.entity, item.id, {
        label: item.label,
    });
    res.json({ data: updated });
}
/** POST /api/admin/:resource/:id/reject — administrators reject with a note */
async function rejectContent(req, res) {
    const user = req.auth.user;
    if (!(0, contentAccess_1.canPublish)(user.role))
        throw (0, errors_1.forbidden)("Only administrators can reject content");
    const { note } = (0, validate_1.body)(req);
    const { adapter, item } = await loadItem(req);
    const updated = await adapter.update(item.id, {
        status: "REJECTED",
        reviewNote: note,
    });
    await (0, audit_1.logRequestActivity)(req, `${adapter.entity}.rejected`, adapter.entity, item.id, {
        label: item.label,
        note,
    });
    res.json({ data: updated });
}
//# sourceMappingURL=workflowController.js.map