import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { forbidden, notFound } from "../../utils/errors";
import { logRequestActivity } from "../../utils/audit";
import { getCoordinatorSdgIds } from "../../services/contentAccess";
import type { SdgUpdateInput } from "../../validators/schemas";

const coordinatorSelect = { select: { id: true, name: true, email: true } } as const;

export async function listAdminSdgs(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const assigned =
    user.role === "SDG_COORDINATOR" ? await getCoordinatorSdgIds(user.id) : null;

  const sdgs = await prisma.sdg.findMany({
    orderBy: { number: "asc" },
    include: {
      coordinators: { include: { user: coordinatorSelect } },
      _count: {
        select: { projects: true, publications: true, news: true, events: true },
      },
    },
  });

  const canEditAll = user.role === "SUPER_ADMIN" || user.role === "ADMIN";

  res.json({
    data: sdgs.map((sdg) => ({
      ...sdg,
      coordinators: sdg.coordinators.map((c) => c.user),
      canEdit: canEditAll || (assigned?.includes(sdg.id) ?? false),
    })),
  });
}

export async function getAdminSdg(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const user = req.auth!.user;
  const sdg = await prisma.sdg.findUnique({
    where: { id },
    include: {
      coordinators: { include: { user: coordinatorSelect } },
      _count: { select: { projects: true, publications: true, news: true, events: true } },
    },
  });
  if (!sdg) throw notFound("SDG not found");

  const canEdit =
    user.role === "SUPER_ADMIN" ||
    user.role === "ADMIN" ||
    (user.role === "SDG_COORDINATOR" &&
      (await getCoordinatorSdgIds(user.id)).includes(sdg.id));

  res.json({
    data: {
      ...sdg,
      coordinators: sdg.coordinators.map((c) => c.user),
      canEdit,
    },
  });
}

export async function updateSdg(req: Request, res: Response): Promise<void> {
  const user = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<SdgUpdateInput>(req);

  if (user.role === "EDITOR") {
    throw forbidden("Editors cannot modify SDG definitions.");
  }
  if (user.role === "SDG_COORDINATOR") {
    const assigned = await getCoordinatorSdgIds(user.id);
    if (!assigned.includes(id)) {
      throw forbidden("You can only update SDG categories assigned to you.");
    }
  }

  const existing = await prisma.sdg.findUnique({ where: { id } });
  if (!existing) throw notFound("SDG not found");

  const data: Prisma.SdgUpdateInput = {};
  if (input.universityContribution !== undefined) {
    data.universityContribution = input.universityContribution?.trim() || null;
  }
  if (input.longDescription !== undefined) {
    data.longDescription = input.longDescription?.trim() || null;
  }
  if (input.isDemo !== undefined) {
    data.isDemo = input.isDemo;
  }
  if (input.impactStats !== undefined) {
    data.impactStats =
      input.impactStats === null ? Prisma.DbNull : (input.impactStats as Prisma.InputJsonValue);
  }

  const updated = await prisma.sdg.update({ where: { id }, data });

  await logRequestActivity(req, "sdg.updated", "sdg", id, {
    number: updated.number,
    changes: Object.keys(data),
  });

  res.json({ data: updated });
}
