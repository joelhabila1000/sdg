import type { Request, Response } from "express";
import type { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { getCoordinatorSdgIds } from "../../services/contentAccess";

const STATUSES: ContentStatus[] = ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "REJECTED", "ARCHIVED"];

type StatusCounts = Record<ContentStatus, number>;

function toStatusCounts(rows: { status: ContentStatus; _count: { _all: number } }[]): StatusCounts {
  const out = Object.fromEntries(STATUSES.map((s) => [s, 0])) as StatusCounts;
  for (const row of rows) out[row.status] = row._count._all;
  return out;
}

const totalOf = (counts: StatusCounts): number =>
  Object.values(counts).reduce((sum, n) => sum + n, 0);

export async function getOverview(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const isCoord = user.role === "SDG_COORDINATOR";
  const isAdminRole = user.role === "SUPER_ADMIN" || user.role === "ADMIN";
  const coordIds = isCoord ? await getCoordinatorSdgIds(user.id) : null;

  const sdgScope = { sdgs: { some: { sdgId: { in: coordIds ?? [] } } } };

  const projectWhere: Prisma.ProjectWhereInput = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
  const publicationWhere: Prisma.PublicationWhereInput = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
  const newsWhere: Prisma.NewsArticleWhereInput = { deletedAt: null, ...(isCoord ? sdgScope : {}) };
  const eventWhere: Prisma.EventWhereInput = { deletedAt: null, ...(isCoord ? sdgScope : {}) };

  const [
    projectsByStatus,
    publicationsByStatus,
    newsByStatus,
    eventsByStatus,
    partnershipsByStatus,
    galleriesByStatus,
    usersCount,
    subscribersCount,
    unreadMessages,
    recentActivity,
    recentMessages,
  ] = await Promise.all([
    prisma.project.groupBy({ by: ["status"], where: projectWhere, _count: { _all: true } }),
    prisma.publication.groupBy({ by: ["status"], where: publicationWhere, _count: { _all: true } }),
    prisma.newsArticle.groupBy({ by: ["status"], where: newsWhere, _count: { _all: true } }),
    prisma.event.groupBy({ by: ["status"], where: eventWhere, _count: { _all: true } }),
    prisma.partnership.groupBy({
      by: ["status"],
      where: { deletedAt: null, ...(isCoord ? { id: "__none__" } : {}) },
      _count: { _all: true },
    }),
    prisma.gallery.groupBy({
      by: ["status"],
      where: { deletedAt: null, ...(isCoord ? { id: "__none__" } : {}) },
      _count: { _all: true },
    }),
    isAdminRole ? prisma.user.count({ where: { deletedAt: null } }) : Promise.resolve(0),
    isAdminRole
      ? prisma.newsletterSubscriber.count({ where: { isActive: true } })
      : Promise.resolve(0),
    isAdminRole
      ? prisma.contactMessage.count({ where: { status: "NEW" } })
      : Promise.resolve(0),
    prisma.activityLog.findMany({
      where: isAdminRole ? undefined : { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { user: { select: { id: true, name: true, role: true } } },
    }),
    isAdminRole
      ? prisma.contactMessage.findMany({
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

  const pendingReview =
    projects.PENDING_REVIEW +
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
