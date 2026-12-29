import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { badRequest, notFound } from "../../utils/errors";
import { getPagination, paginationMeta } from "../../utils/pagination";
import { logRequestActivity } from "../../utils/audit";
import { getAllSettings, isSettingKey, SETTING_KEYS } from "../../services/settings";

const MAX_SETTING_BYTES = 200_000;

export async function getAdminSettings(_req: Request, res: Response): Promise<void> {
  const settings = await getAllSettings();
  res.json({ data: { settings, keys: SETTING_KEYS } });
}

export async function updateSetting(req: Request, res: Response): Promise<void> {
  const { key } = params<{ key: string }>(req);
  const { value } = body<{ value: Record<string, unknown> }>(req);

  if (!isSettingKey(key)) throw badRequest("Unknown settings group");

  const serialised = JSON.stringify(value);
  if (serialised.length > MAX_SETTING_BYTES) {
    throw badRequest("Settings payload is too large");
  }

  const row = await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value: value as Prisma.InputJsonValue },
    update: { value: value as Prisma.InputJsonValue },
  });

  await logRequestActivity(req, "settings.updated", "siteSetting", key, { key });
  res.json({ data: { key: row.key, value: row.value, updatedAt: row.updatedAt } });
}

// ───────────────────────────── activity logs ─────────────────────────────

const qs = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

export async function listActivityLogs(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 25 });
  const where: Prisma.ActivityLogWhereInput = {};

  const entity = qs(query.entity);
  if (entity) where.entity = entity;
  const action = qs(query.action);
  if (action) where.action = { contains: action, mode: "insensitive" };
  const userId = qs(query.userId);
  if (userId) where.userId = userId;
  const search = qs(query.search);
  if (search) {
    const mode = "insensitive" as const;
    where.OR = [
      { actorEmail: { contains: search, mode } },
      { action: { contains: search, mode } },
    ];
  }

  const [total, logs] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pg.skip,
      take: pg.limit,
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    }),
  ]);

  res.json({ data: logs, meta: paginationMeta(total, pg) });
}

export async function getLogMeta(_req: Request, res: Response): Promise<void> {
  const entities = await prisma.activityLog.findMany({
    distinct: ["entity"],
    select: { entity: true },
    orderBy: { entity: "asc" },
  });
  res.json({ data: { entities: entities.map((e) => e.entity) } });
}

void notFound;
