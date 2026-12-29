import type { Request } from "express";
import type { ActivityLog } from "@prisma/client";
import { prisma } from "../config/prisma";

type AuditInput = {
  userId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: unknown;
  ip?: string | null;
  userAgent?: string | null;
};

export async function logActivity(input: AuditInput): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId ?? null,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        details: (input.details as object | undefined) ?? undefined,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  } catch (err) {
    // Audit logging must never break the request flow.
    console.error("Failed to write activity log:", err);
  }
}

export async function logRequestActivity(
  req: Request,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: unknown
): Promise<void> {
  await logActivity({
    userId: req.auth?.user.id ?? null,
    actorEmail: req.auth?.user.email ?? null,
    action,
    entity,
    entityId: entityId ?? null,
    details,
    ip: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  });
}

export type ActivityLogRow = ActivityLog;
