"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMessages = listMessages;
exports.getMessage = getMessage;
exports.updateMessage = updateMessage;
exports.deleteMessage = deleteMessage;
exports.listSubscribers = listSubscribers;
exports.updateSubscriber = updateSubscriber;
exports.deleteSubscriber = deleteSubscriber;
const prisma_1 = require("../../config/prisma");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const pagination_1 = require("../../utils/pagination");
const audit_1 = require("../../utils/audit");
const qs = (v) => typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
// ───────────────────────── contact messages ─────────────────────────
async function listMessages(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 15 });
    const where = {};
    const status = qs(query.status);
    if (status && ["NEW", "READ", "REPLIED", "ARCHIVED"].includes(status)) {
        where.status = status;
    }
    const search = qs(query.search);
    if (search) {
        where.OR = [
            { name: { contains: search } },
            { email: { contains: search } },
            { subject: { contains: search } },
            { message: { contains: search } },
        ];
    }
    const [total, messages] = await Promise.all([
        prisma_1.prisma.contactMessage.count({ where }),
        prisma_1.prisma.contactMessage.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: messages, meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getMessage(req, res) {
    const { id } = (0, validate_1.params)(req);
    const message = await prisma_1.prisma.contactMessage.findUnique({ where: { id } });
    if (!message)
        throw (0, errors_1.notFound)("Message not found");
    res.json({ data: message });
}
async function updateMessage(req, res) {
    const { id } = (0, validate_1.params)(req);
    const input = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.contactMessage.findUnique({ where: { id } });
    if (!existing)
        throw (0, errors_1.notFound)("Message not found");
    const message = await prisma_1.prisma.contactMessage.update({
        where: { id },
        data: {
            ...(input.status ? { status: input.status } : {}),
            ...(input.adminNote !== undefined ? { adminNote: input.adminNote?.trim() || null } : {}),
        },
    });
    await (0, audit_1.logRequestActivity)(req, "message.updated", "contactMessage", id, {
        status: message.status,
    });
    res.json({ data: message });
}
async function deleteMessage(req, res) {
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.contactMessage.findUnique({ where: { id } });
    if (!existing)
        throw (0, errors_1.notFound)("Message not found");
    await prisma_1.prisma.contactMessage.delete({ where: { id } });
    await (0, audit_1.logRequestActivity)(req, "message.deleted", "contactMessage", id);
    res.json({ data: { success: true } });
}
// ─────────────────────── newsletter subscribers ───────────────────────
async function listSubscribers(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 20 });
    const where = {};
    const active = qs(query.active);
    if (active === "true")
        where.isActive = true;
    if (active === "false")
        where.isActive = false;
    const search = qs(query.search);
    if (search) {
        where.OR = [
            { email: { contains: search } },
            { name: { contains: search } },
        ];
    }
    const [total, subscribers] = await Promise.all([
        prisma_1.prisma.newsletterSubscriber.count({ where }),
        prisma_1.prisma.newsletterSubscriber.findMany({
            where,
            orderBy: { subscribedAt: "desc" },
            skip: pg.skip,
            take: pg.limit,
        }),
    ]);
    res.json({ data: subscribers, meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function updateSubscriber(req, res) {
    const { id } = (0, validate_1.params)(req);
    const { isActive } = (0, validate_1.body)(req);
    const existing = await prisma_1.prisma.newsletterSubscriber.findUnique({ where: { id } });
    if (!existing)
        throw (0, errors_1.notFound)("Subscriber not found");
    const subscriber = await prisma_1.prisma.newsletterSubscriber.update({
        where: { id },
        data: {
            isActive,
            unsubscribedAt: isActive ? null : new Date(),
        },
    });
    await (0, audit_1.logRequestActivity)(req, "subscriber.updated", "newsletterSubscriber", id, { isActive });
    res.json({ data: subscriber });
}
async function deleteSubscriber(req, res) {
    const { id } = (0, validate_1.params)(req);
    const existing = await prisma_1.prisma.newsletterSubscriber.findUnique({ where: { id } });
    if (!existing)
        throw (0, errors_1.notFound)("Subscriber not found");
    await prisma_1.prisma.newsletterSubscriber.delete({ where: { id } });
    await (0, audit_1.logRequestActivity)(req, "subscriber.deleted", "newsletterSubscriber", id);
    res.json({ data: { success: true } });
}
//# sourceMappingURL=settingsAndInboxController.js.map