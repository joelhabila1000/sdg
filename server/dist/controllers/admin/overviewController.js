"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOverview = getOverview;
const prisma_1 = require("../../config/prisma");
const contentAccess_1 = require("../../services/contentAccess");
const STATUSES = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED", "ARCHIVED"];
function toStatusCounts(rows) {
    const out = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    for (const row of rows)
        out[row.status] = row._count._all;
    return out;
}
const totalOf = (counts) => Object.values(counts).reduce((sum, n) => sum + n, 0);
async function getOverview(req, res) {
    const user = req.auth.user;
    const isCoord = user.role === "SDG_COORDINATOR";
    const isAdminRole = user.role === "SUPER_ADMIN" || user.role === "ADMIN";
    const coordIds = isCoord ? await (0, contentAccess_1.getCoordinatorSdgIds)(user.id) : null;
    const sdgScope = { sdgs: { some: { sdgId: { in: coordIds ?? [] } } } };
    const projectWhere = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
    const publicationWhere = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
    const newsWhere = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
    const eventWhere = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
    const [projectsByStatus, publicationsByStatus, newsByStatus, eventsByStatus, partnershipsByStatus, galleriesByStatus, usersCount, subscribersCount, unreadMessages, recentActivity, recentMessages,] = await Promise.all([
        prisma_1.prisma.project.groupBy({ by: ["status"], where: projectWhere, _count: { _all: true } }),
        prisma_1.prisma.publication.groupBy({ by: ["status"], where: publicationWhere, _count: { _all: true } }),
        prisma_1.prisma.newsArticle.groupBy({ by: ["status"], where: newsWhere, _count: { _all: true } }),
        prisma_1.prisma.event.groupBy({ by: ["status"], where: eventWhere, _count: { _all: true } }),
        prisma_1.prisma.partnership.groupBy({
            by: ["status"],
            where: { deletedAt: null, ...(isCoord ? { id: "__none__" } : {}) },
            _count: { _all: true },
        }),
        prisma_1.prisma.gallery.groupBy({
            by: ["status"],
            where: { deletedAt: null, ...(isCoord ? { id: "__none__" } : {}) },
            _count: { _all: true },
        }),
        isAdminRole ? prisma_1.prisma.user.count({ where: { deletedAt: null } }) : Promise.resolve(0),
        isAdminRole
            ? prisma_1.prisma.newsletterSubscriber.count({ where: { isActive: true } })
            : Promise.resolve(0),
        isAdminRole
            ? prisma_1.prisma.contactMessage.count({ where: { status: "NEW" } })
            : Promise.resolve(0),
        prisma_1.prisma.activityLog.findMany({
            where: isAdminRole ? undefined : { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 10,
            include: { user: { select: { id: true, name: true, role: true } } },
        }),
        isAdminRole
            ? prisma_1.prisma.contactMessage.findMany({
                orderBy: { createdAt: "desc" },
                take: 5,
                select: { id: true, name: true, email: true, subject: true, status: true, createdAt: true },
            })
            : Promise.resolve([]),
    ]);
    const projects = toStatusCounts(projectsByStatus);
    const publications = toStatusCounts(publicationsByStatus);
    const news = toStatusCounts(newsByStatus);
    const events = toStatusCounts(eventsByStatus);
    const partnerships = toStatusCounts(partnershipsByStatus);
    const galleries = toStatusCounts(galleriesByStatus);
    const pendingReview = projects.PENDING_REVIEW +
        publications.PENDING_REVIEW +
        news.PENDING_REVIEW +
        events.PENDING_REVIEW +
        partnerships.PENDING_REVIEW +
        galleries.PENDING_REVIEW;
    res.json({
        data: {
            byStatus: { projects, publications, news, events, partnerships, galleries },
            totals: {
                projects: totalOf(projects),
                publications: totalOf(publications),
                news: totalOf(news),
                events: totalOf(events),
                partnerships: totalOf(partnerships),
                galleries: totalOf(galleries),
                pendingReview,
                users: usersCount,
                subscribers: subscribersCount,
                unreadMessages,
            },
            recentActivity,
            recentMessages,
        },
    });
}
//# sourceMappingURL=overviewController.js.map