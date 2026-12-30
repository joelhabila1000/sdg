"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canPublish = canPublish;
exports.getCoordinatorSdgIds = getCoordinatorSdgIds;
exports.resolveStatusForRole = resolveStatusForRole;
exports.assertCoordinatorSdgScope = assertCoordinatorSdgScope;
exports.assertCoordinatorCanAccessItem = assertCoordinatorCanAccessItem;
exports.coordinatorListSdgFilter = coordinatorListSdgFilter;
const prisma_1 = require("../config/prisma");
const errors_1 = require("../utils/errors");
function canPublish(role) {
    return role === "SUPER_ADMIN" || role === "ADMIN";
}
async function getCoordinatorSdgIds(userId) {
    const rows = await prisma_1.prisma.userSdg.findMany({
        where: { userId },
        select: { sdgId: true },
    });
    return rows.map((r) => r.sdgId);
}
/**
 * Determines the status an item should end up in given the caller's role and
 * the requested status. Editors and coordinators may only save drafts or
 * submit for review — they can never publish.
 */
function resolveStatusForRole(role, requested, fallback) {
    if (canPublish(role)) {
        if (!requested)
            return fallback;
        if (["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"].includes(requested)) {
            return requested;
        }
        return fallback;
    }
    // EDITOR / SDG_COORDINATOR
    return requested === "PENDING_REVIEW" ? "PENDING_REVIEW" : "DRAFT";
}
/**
 * Coordinators may only attach content to their assigned SDGs, and must
 * attach at least one assigned SDG.
 */
async function assertCoordinatorSdgScope(user, sdgIds) {
    if (user.role !== "SDG_COORDINATOR")
        return;
    const assigned = await getCoordinatorSdgIds(user.id);
    if (assigned.length === 0) {
        throw (0, errors_1.forbidden)("No SDG categories have been assigned to your account yet.");
    }
    if (!sdgIds.length || !sdgIds.every((id) => assigned.includes(id))) {
        throw (0, errors_1.forbidden)("You can only manage content linked to your assigned SDG categories.");
    }
}
/**
 * For updates, coordinators may only edit items currently linked exclusively
 * to their assigned SDGs.
 */
async function assertCoordinatorCanAccessItem(user, currentSdgIds) {
    if (user.role !== "SDG_COORDINATOR")
        return;
    const assigned = await getCoordinatorSdgIds(user.id);
    if (currentSdgIds.length === 0 ||
        !currentSdgIds.every((id) => assigned.includes(id))) {
        throw (0, errors_1.forbidden)("This content belongs to SDG categories outside your assignment.");
    }
}
/** Prisma `where` fragment scoping coordinator list views to their SDGs. */
async function coordinatorListSdgFilter(user) {
    if (user.role !== "SDG_COORDINATOR")
        return null;
    const assigned = await getCoordinatorSdgIds(user.id);
    return { sdgId: { in: assigned } };
}
//# sourceMappingURL=contentAccess.js.map