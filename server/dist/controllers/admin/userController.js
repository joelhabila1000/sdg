"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listUsers = listUsers;
exports.getUser = getUser;
exports.createUser = createUser;
exports.updateUser = updateUser;
exports.deleteUser = deleteUser;
const prisma_1 = require("../../config/prisma");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const pagination_1 = require("../../utils/pagination");
const audit_1 = require("../../utils/audit");
const authController_1 = require("../authController");
const models_1 = require("../../types/models");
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
};
const mapUser = (u) => ({
    ...u,
    sdgs: u.sdgAssignments.map((a) => a.sdg),
    sdgAssignments: undefined,
    sdgIds: u.sdgAssignments.map((a) => a.sdgId),
});
const qs = (v) => typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
async function listUsers(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 20 });
    const where = { deletedAt: null };
    const role = qs(query.role);
    if (role && ["SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR"].includes(role)) {
        where.role = role;
    }
    const search = qs(query.search);
    if (search) {
        where.OR = [
            { name: { contains: search } },
            { email: { contains: search } },
        ];
    }
    const [total, users] = await Promise.all([
        prisma_1.prisma.user.count({ where }),
        prisma_1.prisma.user.findMany({
            where,
            select: userSelect,
            orderBy: { createdAt: "asc" },
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: users.map(mapUser), meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getUser(req, res) {
    const { id } = (0, validate_1.params)(req);
    const user = await prisma_1.prisma.user.findFirst({
        where: { id, deletedAt: null },
        select: userSelect,
    });
    if (!user)
        throw (0, errors_1.notFound)("User not found");
    res.json({ data: mapUser(user) });
}
async function createUser(req, res) {
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.user.findUnique({ where: { email: input.email } });
    if (existing)
        throw (0, errors_1.badRequest)("A user with that email address already exists.");
    const passwordHash = await (0, authController_1.hashPassword)(input.password);
    const user = await prisma_1.prisma.user.create({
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
    await (0, audit_1.logRequestActivity)(req, "user.created", "user", user.id, {
        email: user.email,
        role: user.role,
    });
    res.status(201).json({ data: mapUser(user) });
}
async function updateUser(req, res) {
    const actor = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.user.findFirst({
        where: { id, deletedAt: null },
        include: { sdgAssignments: true },
    });
    if (!existing)
        throw (0, errors_1.notFound)("User not found");
    const isSelf = actor.id === existing.id;
    if (isSelf && input.isActive === false) {
        throw (0, errors_1.badRequest)("You cannot deactivate your own account.");
    }
    if (isSelf && input.role && input.role !== "SUPER_ADMIN") {
        throw (0, errors_1.badRequest)("You cannot remove your own super administrator role.");
    }
    // Ensure at least one active super admin always remains.
    const isDemotingOrDeactivatingSuperAdmin = existing.role === "SUPER_ADMIN" &&
        existing.isActive &&
        ((input.role && input.role !== "SUPER_ADMIN") || input.isActive === false);
    if (isDemotingOrDeactivatingSuperAdmin) {
        const activeSuperAdmins = await prisma_1.prisma.user.count({
            where: { role: "SUPER_ADMIN", isActive: true, deletedAt: null, NOT: { id: existing.id } },
        });
        if (activeSuperAdmins === 0) {
            throw (0, errors_1.badRequest)("At least one active super administrator must remain.");
        }
    }
    const data = {};
    if (input.name !== undefined)
        data.name = input.name;
    if (input.title !== undefined)
        data.title = input.title?.trim() || null;
    if (input.role !== undefined)
        data.role = input.role;
    if (input.isActive !== undefined)
        data.isActive = input.isActive;
    if (input.password !== undefined) {
        data.passwordHash = await (0, authController_1.hashPassword)(input.password);
        data.failedLoginAttempts = 0;
        data.lockedUntil = null;
    }
    const nextRole = input.role ?? existing.role;
    const updated = await prisma_1.prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id }, data });
        if (input.sdgIds !== undefined) {
            await tx.userSdg.deleteMany({ where: { userId: id } });
            if (nextRole === "SDG_COORDINATOR" && input.sdgIds.length) {
                await tx.userSdg.createMany({
                    data: [...new Set(input.sdgIds)].map((sdgId) => ({ userId: id, sdgId })),
                    skipDuplicates: true,
                });
            }
        }
        else if (nextRole !== "SDG_COORDINATOR" && existing.role === "SDG_COORDINATOR") {
            await tx.userSdg.deleteMany({ where: { userId: id } });
        }
        // Deactivating a user or resetting their password revokes their sessions.
        if (input.isActive === false || input.password !== undefined) {
            await tx.session.deleteMany({ where: { userId: id } });
        }
        return tx.user.findUniqueOrThrow({ where: { id }, select: userSelect });
    });
    await (0, audit_1.logRequestActivity)(req, "user.updated", "user", id, {
        email: updated.email,
        role: updated.role,
        fields: Object.keys(input).filter((k) => k !== "password"),
        passwordReset: input.password !== undefined,
    });
    res.json({ data: mapUser(updated) });
}
async function deleteUser(req, res) {
    const actor = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    if (actor.id === id)
        throw (0, errors_1.badRequest)("You cannot delete your own account.");
    const existing = await prisma_1.prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing)
        throw (0, errors_1.notFound)("User not found");
    if (existing.role === "SUPER_ADMIN") {
        const otherSuperAdmins = await prisma_1.prisma.user.count({
            where: { role: "SUPER_ADMIN", isActive: true, deletedAt: null, NOT: { id } },
        });
        if (otherSuperAdmins === 0) {
            throw (0, errors_1.badRequest)("At least one active super administrator must remain.");
        }
    }
    await prisma_1.prisma.$transaction([
        prisma_1.prisma.user.update({
            where: { id },
            data: { deletedAt: new Date(), isActive: false },
        }),
        prisma_1.prisma.session.deleteMany({ where: { userId: id } }),
    ]);
    await (0, audit_1.logRequestActivity)(req, "user.deleted", "user", id, { email: existing.email });
    res.json({ data: { success: true } });
}
// silence unused import if needed
void models_1.toSafeUser;
//# sourceMappingURL=userController.js.map