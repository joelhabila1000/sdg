import type { Request, Response } from "express";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { body, params } from "../../middleware/validate";
import { badRequest, notFound } from "../../utils/errors";
import { getPagination, paginationMeta } from "../../utils/pagination";
import { logRequestActivity } from "../../utils/audit";
import { hashPassword } from "../authController";
import { toSafeUser } from "../../types/models";
import type { CreateUserInput, UpdateUserInput } from "../../validators/schemas";

const userSelect = {
  id: true,
  email: true,
  name: true,
  title: true,
  role: true,
  isActive: true,
  mfaEnabled: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  sdgAssignments: {
    include: {
      sdg: { select: { id: true, number: true, slug: true, title: true, color: true } },
    },
  },
} satisfies Prisma.UserSelect;

type UserRow = Prisma.UserGetPayload<{ select: typeof userSelect }>;

const mapUser = (u: UserRow) => ({
  ...u,
  sdgs: u.sdgAssignments.map((a) => a.sdg),
  sdgAssignments: undefined,
  sdgIds: u.sdgAssignments.map((a) => a.sdgId),
});

const qs = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;

export async function listUsers(req: Request, res: Response): Promise<void> {
  const query = req.query as Record<string, unknown>;
  const pg = getPagination(query, { limit: 20 });
  const where: Prisma.UserWhereInput = { deletedAt: null };

  const role = qs(query.role);
  if (role && ["SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR"].includes(role)) {
    where.role = role as Role;
  }
  const search = qs(query.search);
  if (search) {
    const mode = "insensitive" as const;
    where.OR = [
      { name: { contains: search, mode } },
      { email: { contains: search, mode } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { createdAt: "asc" },
      skip: pg.skip,
      take: pg.limit,
    }),
  ]);

  res.json({ data: users.map(mapUser), meta: paginationMeta(total, pg) });
}

export async function getUser(req: Request, res: Response): Promise<void> {
  const { id } = params<{ id: string }>(req);
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: userSelect,
  });
  if (!user) throw notFound("User not found");
  res.json({ data: mapUser(user) });
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const input = body<CreateUserInput>(req);

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw badRequest("A user with that email address already exists.");

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      title: input.title?.trim() || null,
      role: input.role,
      isActive: input.isActive ?? true,
      passwordHash,
      ...(input.role === "SDG_COORDINATOR" && input.sdgIds?.length
        ? {
            sdgAssignments: {
              create: [...new Set(input.sdgIds)].map((sdgId) => ({ sdgId })),
            },
          }
        : {}),
    },
    select: userSelect,
  });

  await logRequestActivity(req, "user.created", "user", user.id, {
    email: user.email,
    role: user.role,
  });
  res.status(201).json({ data: mapUser(user) });
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  const actor = req.auth!.user;
  const { id } = params<{ id: string }>(req);
  const input = body<UpdateUserInput>(req);

  const existing = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: { sdgAssignments: true },
  });
  if (!existing) throw notFound("User not found");

  const isSelf = actor.id === existing.id;

  if (isSelf && input.isActive === false) {
    throw badRequest("You cannot deactivate your own account.");
  }
  if (isSelf && input.role && input.role !== "SUPER_ADMIN") {
    throw badRequest("You cannot remove your own super administrator role.");
  }

  // Ensure at least one active super admin always remains.
  const isDemotingOrDeactivatingSuperAdmin =
    existing.role === "SUPER_ADMIN" &&
    existing.isActive &&
    ((input.role && input.role !== "SUPER_ADMIN") || input.isActive === false);

  if (isDemotingOrDeactivatingSuperAdmin) {
    const activeSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", isActive: true, deletedAt: null, NOT: { id: existing.id } },
    });
    if (activeSuperAdmins === 0) {
      throw badRequest("At least one active super administrator must remain.");
    }
  }

  const data: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.title !== undefined) data.title = input.title?.trim() || null;
  if (input.role !== undefined) data.role = input.role;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.password !== undefined) {
    data.passwordHash = await hashPassword(input.password);
    data.failedLoginAttempts = 0;
    data.lockedUntil = null;
  }

  const nextRole = input.role ?? existing.role;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data });

    if (input.sdgIds !== undefined) {
      await tx.userSdg.deleteMany({ where: { userId: id } });
      if (nextRole === "SDG_COORDINATOR" && input.sdgIds.length) {
        await tx.userSdg.createMany({
          data: [...new Set(input.sdgIds)].map((sdgId) => ({ userId: id, sdgId })),
          skipDuplicates: true,
        });
      }
    } else if (nextRole !== "SDG_COORDINATOR" && existing.role === "SDG_COORDINATOR") {
      await tx.userSdg.deleteMany({ where: { userId: id } });
    }

    // Deactivating a user or resetting their password revokes their sessions.
    if (input.isActive === false || input.password !== undefined) {
      await tx.session.deleteMany({ where: { userId: id } });
    }

    return tx.user.findUniqueOrThrow({ where: { id }, select: userSelect });
  });

  await logRequestActivity(req, "user.updated", "user", id, {
    email: updated.email,
    role: updated.role,
    fields: Object.keys(input).filter((k) => k !== "password"),
    passwordReset: input.password !== undefined,
  });

  res.json({ data: mapUser(updated) });
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const actor = req.auth!.user;
  const { id } = params<{ id: string }>(req);

  if (actor.id === id) throw badRequest("You cannot delete your own account.");

  const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw notFound("User not found");

  if (existing.role === "SUPER_ADMIN") {
    const otherSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", isActive: true, deletedAt: null, NOT: { id } },
    });
    if (otherSuperAdmins === 0) {
      throw badRequest("At least one active super administrator must remain.");
    }
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    }),
    prisma.session.deleteMany({ where: { userId: id } }),
  ]);

  await logRequestActivity(req, "user.deleted", "user", id, { email: existing.email });
  res.json({ data: { success: true } });
}

// silence unused import if needed
void toSafeUser;
