"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logActivity = logActivity;
exports.logRequestActivity = logRequestActivity;
const prisma_1 = require("../config/prisma");
async function logActivity(input) {
    try {
        await prisma_1.prisma.activityLog.create({
            data: {
                userId: input.userId ?? null,
                actorEmail: input.actorEmail ?? null,
                action: input.action,
                entity: input.entity,
                entityId: input.entityId ?? null,
                details: input.details ?? undefined,
                ip: input.ip ?? null,
                userAgent: input.userAgent ?? null,
            },
        });
    }
    catch (err) {
        // Audit logging must never break the request flow.
        console.error("Failed to write activity log:", err);
    }
}
async function logRequestActivity(req, action, entity, entityId, details) {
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
//# sourceMappingURL=audit.js.map