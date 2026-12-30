"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAdminSdgs = listAdminSdgs;
exports.getAdminSdg = getAdminSdg;
exports.updateSdg = updateSdg;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const audit_1 = require("../../utils/audit");
const contentAccess_1 = require("../../services/contentAccess");
const coordinatorSelect = { select: { id: true, name: true, email: true } };
async function listAdminSdgs(req, res) {
    const user = req.auth.user;
    const assigned = user.role === "SDG_COORDINATOR" ? await (0, contentAccess_1.getCoordinatorSdgIds)(user.id) : null;
    const sdgs = await prisma_1.prisma.sdg.findMany({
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
async function getAdminSdg(req, res) {
    const { id } = (0, validate_1.params)(req);
    const user = req.auth.user;
    const sdg = await prisma_1.prisma.sdg.findUnique({
        where: { id },
        include: {
            coordinators: { include: { user: coordinatorSelect } },
            _count: { select: { projects: true, publications: true, news: true, events: true } },
        },
    });
    if (!sdg)
        throw (0, errors_1.notFound)("SDG not found");
    const canEdit = user.role === "SUPER_ADMIN" ||
        user.role === "ADMIN" ||
        (user.role === "SDG_COORDINATOR" &&
            (await (0, contentAccess_1.getCoordinatorSdgIds)(user.id)).includes(sdg.id));
    res.json({
        data: {
            ...sdg,
            coordinators: sdg.coordinators.map((c) => c.user),
            canEdit,
        },
    });
}
async function updateSdg(req, res) {
    const user = req.auth.user;
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    if (user.role === "EDITOR") {
        throw (0, errors_1.forbidden)("Editors cannot modify SDG definitions.");
    }
    if (user.role === "SDG_COORDINATOR") {
        const assigned = await (0, contentAccess_1.getCoordinatorSdgIds)(user.id);
        if (!assigned.includes(id)) {
            throw (0, errors_1.forbidden)("You can only update SDG categories assigned to you.");
        }
    }
    const existing = await prisma_1.prisma.sdg.findUnique({ where: { id } });
    if (!existing)
        throw (0, errors_1.notFound)("SDG not found");
    const data = {};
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
            input.impactStats === null ? client_1.Prisma.DbNull : input.impactStats;
    }
    const updated = await prisma_1.prisma.sdg.update({ where: { id }, data });
    await (0, audit_1.logRequestActivity)(req, "sdg.updated", "sdg", id, {
        number: updated.number,
        changes: Object.keys(data),
    });
    res.json({ data: updated });
}
//# sourceMappingURL=sdgAdminController.js.map