import type { Request, Response } from "express";
import type { ContentStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { badRequest, forbidden, notFound } from "../../utils/errors";
import { logRequestActivity } from "../../utils/audit";
import { assertCoordinatorCanAccessItem, canPublish } from "../../services/contentAccess";

interface WorkflowItem {
  id: string;
  status: ContentStatus;
  label: string;
  hasSdgs: boolean;
  sdgIds: string[];
  publishedAt: Date | null;
}

interface WorkflowAdapter {
  entity: string;
  hasSdgs: boolean;
  find: (id: string) => Promise<WorkflowItem | null>;
  update: (
    id: string,
    data: { status: ContentStatus; publishedAt?: Date | null; reviewNote?: string | null }
  ) => Promise<{ id: string; status: ContentStatus }>;
}

const adapters: Record<string, WorkflowAdapter> = {
  projects: {
    entity: "project",
    hasSdgs: true,
    async find(id) {
      const row = await prisma.project.findFirst({
        where: { id, deletedAt: null },
        include: { sdgs: { select: { sdgId: true } } },
      });
      if (!row) return null;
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
      return prisma.project.update({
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
      const row = await prisma.publication.findFirst({
        where: { id, deletedAt: null },
        include: { sdgs: { select: { sdgId: true } } },
      });
      if (!row) return null;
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
      return prisma.publication.update({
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
      const row = await prisma.newsArticle.findFirst({
        where: { id, deletedAt: null },
        include: { sdgs: { select: { sdgId: true } } },
      });
      if (!row) return null;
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
      return prisma.newsArticle.update({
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
      const row = await prisma.event.findFirst({
        where: { id, deletedAt: null },
        include: { sdgs: { select: { sdgId: true } } },
      });
      if (!row) return null;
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
      return prisma.event.update({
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
      const row = await prisma.partnership.findFirst({ where: { id, deletedAt: null } });
      if (!row) return null;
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
      return prisma.partnership.update({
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
      const row = await prisma.gallery.findFirst({ where: { id, deletedAt: null } });
      if (!row) return null;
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
      return prisma.gallery.update({
        where: { id },
        data,
        select: { id: true, status: true },
      });
    },
  },
};

function getAdapter(req: Request): { adapter: WorkflowAdapter; id: string } {
  const { resource, id } = params<{ resource: string; id: string }>(req);
  const adapter = adapters[resource];
  if (!adapter) throw notFound("Unknown content resource");
  return { adapter, id };
}

async function loadItem(req: Request): Promise<{ adapter: WorkflowAdapter; item: WorkflowItem }> {
  const { adapter, id } = getAdapter(req);
  const item = await adapter.find(id);
  if (!item) throw notFound("Content item not found");
  return { adapter, item };
}

/** POST /api/admin/:resource/:id/submit — submit draft/rejected content for review */
export async function submitForReview(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { adapter, item } = await loadItem(req);

  if (user.role === "SDG_COORDINATOR") {
    if (!adapter.hasSdgs) throw forbidden("SDG coordinators cannot manage this content type");
    await assertCoordinatorCanAccessItem(user, item.sdgIds);
  }

  if (item.status !== "DRAFT" && item.status !== "REJECTED") {
    throw badRequest("Only draft or rejected content can be submitted for review.");
  }

  const updated = await adapter.update(item.id, { status: "PENDING_REVIEW", reviewNote: null });
  await logRequestActivity(req, `${adapter.entity}.submitted`, adapter.entity, item.id, {
    label: item.label,
  });
  res.json({ data: updated });
}

/** POST /api/admin/:resource/:id/approve — administrators publish content */
export async function approveContent(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  if (!canPublish(user.role)) throw forbidden("Only administrators can approve and publish content");

  const { adapter, item } = await loadItem(req);

  const updated = await adapter.update(item.id, {
    status: "PUBLISHED",
    publishedAt: item.publishedAt ?? new Date(),
    reviewNote: null,
  });
  await logRequestActivity(req, `${adapter.entity}.approved`, adapter.entity, item.id, {
    label: item.label,
  });
  res.json({ data: updated });
}

/** POST /api/admin/:resource/:id/reject — administrators reject with a note */
export async function rejectContent(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  if (!canPublish(user.role)) throw forbidden("Only administrators can reject content");

  const { note } = body<{ note: string }>(req);
  const { adapter, item } = await loadItem(req);

  const updated = await adapter.update(item.id, {
    status: "REJECTED",
    reviewNote: note,
  });
  await logRequestActivity(req, `${adapter.entity}.rejected`, adapter.entity, item.id, {
    label: item.label,
    note,
  });
  res.json({ data: updated });
}
