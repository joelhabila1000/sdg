import type { Request, Response } from "express";
import type { MessageStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { notFound } from "../../utils/errors";
import { getPagination, paginationMeta } from "../../utils/pagination";
import { logRequestActivity } from "../../utils/audit";

const qs = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

// ───────────────────────── contact messages ─────────────────────────

export async function listMessages(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 15 });
  const where: Prisma.ContactMessageWhereInput = {};

  const status = qs(query.status);
  if (status && ["NEW", "READ", "REPLIED", "ARCHIVED"].includes(status)) {
    where.status = status as MessageStatus;
  }
  const search = qs(query.search);
  if (search) {
    const mode = "insensitive" as const;
    where.OR = [
      { name: { contains: search, mode } },
      { email: { contains: search, mode } },
      { subject: { contains: search, mode } },
      { message: { contains: search, mode } },
    ];
  }

  const [total, messages] = await Promise.all([
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: messages, meta: paginationMeta(total, pg) });
}

export async function getMessage(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) throw notFound("Message not found");
  res.json({ data: message });
}

export async function updateMessage(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const input = body<{ status?: MessageStatus; adminNote?: string | null }>(req);

  const existing = await prisma.contactMessage.findUnique({ where: { id } });
  if (!existing) throw notFound("Message not found");

  const message = await prisma.contactMessage.update({
    where: { id },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.adminNote !== undefined ? { adminNote: input.adminNote?.trim() || null } : {}),
    },
  });

  await logRequestActivity(req, "message.updated", "contactMessage", id, {
    status: message.status,
  });
  res.json({ data: message });
}

export async function deleteMessage(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.contactMessage.findUnique({ where: { id } });
  if (!existing) throw notFound("Message not found");
  await prisma.contactMessage.delete({ where: { id } });
  await logRequestActivity(req, "message.deleted", "contactMessage", id);
  res.json({ data: { success: true } });
}

// ─────────────────────── newsletter subscribers ───────────────────────

export async function listSubscribers(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 20 });
  const where: Prisma.NewsletterSubscriberWhereInput = {};

  const active = qs(query.active);
  if (active === "true") where.isActive = true;
  if (active === "false") where.isActive = false;
  const search = qs(query.search);
  if (search) {
    const mode = "insensitive" as const;
    where.OR = [
      { email: { contains: search, mode } },
      { name: { contains: search, mode } },
    ];
  }

  const [total, subscribers] = await Promise.all([
    prisma.newsletterSubscriber.count({ where }),
    prisma.newsletterSubscriber.findMany({
      where,
      orderBy: { subscribedAt: "desc" },
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: subscribers, meta: paginationMeta(total, pg) });
}

export async function updateSubscriber(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const { isActive } = body<{ isActive: boolean }>(req);

  const existing = await prisma.newsletterSubscriber.findUnique({ where: { id } });
  if (!existing) throw notFound("Subscriber not found");

  const subscriber = await prisma.newsletterSubscriber.update({
    where: { id },
    data: {
      isActive,
      unsubscribedAt: isActive ? null : new Date(),
    },
  });

  await logRequestActivity(req, "subscriber.updated", "newsletterSubscriber", id, { isActive });
  res.json({ data: subscriber });
}

export async function deleteSubscriber(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const existing = await prisma.newsletterSubscriber.findUnique({ where: { id } });
  if (!existing) throw notFound("Subscriber not found");
  await prisma.newsletterSubscriber.delete({ where: { id } });
  await logRequestActivity(req, "subscriber.deleted", "newsletterSubscriber", id);
  res.json({ data: { success: true } });
}
