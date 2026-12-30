"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminSettings = getAdminSettings;
exports.updateSetting = updateSetting;
exports.listActivityLogs = listActivityLogs;
exports.getLogMeta = getLogMeta;
const prisma_1 = require("../../config/prisma");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const pagination_1 = require("../../utils/pagination");
const audit_1 = require("../../utils/audit");
const settings_1 = require("../../services/settings");
const MAX_SETTING_BYTES = 200_000;
async function getAdminSettings(_req, res) {
    const settings = await (0, settings_1.getAllSettings)();
    res.json({ data: { settings, keys: settings_1.SETTING_KEYS } });
}
async function updateSetting(req, res) {
    const { key } = (0, validate_1.params)(req);
    const { value } = (0, validate_1.body)(req);
    if (!(0, settings_1.isSettingKey)(key))
        throw (0, errors_1.badRequest)("Unknown settings group");
    const serialised = JSON.stringify(value);
    if (serialised.length > MAX_SETTING_BYTES) {
        throw (0, errors_1.badRequest)("Settings payload is too large");
    }
    const row = await prisma_1.prisma.siteSetting.upsert({
        where: { key },
        create: { key, value: value },
        update: { value: value },
    });
    await (0, audit_1.logRequestActivity)(req, "settings.updated", "siteSetting", key, { key });
    res.json({ data: { key: row.key, value: row.value, updatedAt: row.updatedAt } });
}
// ───────────────────────────── activity logs ─────────────────────────────
const qs = (v) => typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
async function listActivityLogs(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 25 });
    const where = {};
    const entity = qs(query.entity);
    if (entity)
        where.entity = entity;
    const action = qs(query.action);
    if (action)
        where.action = { contains: action };
    const userId = qs(query.userId);
    if (userId)
        where.userId = userId;
    const search = qs(query.search);
    if (search) {
        where.OR = [
            { actorEmail: { contains: search } },
            { action: { contains: search } },
        ];
    }
    const [total, logs] = await Promise.all([
        prisma_1.prisma.activityLog.count({ where }),
        prisma_1.prisma.activityLog.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: pg.skip,
            take: pg.limit,
            include: { user: { select: { id: true, name: true, email: true, role: true } } },
        }),
    ]);
    res.json({ data: logs, meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function getLogMeta(_req, res) {
    const entities = await prisma_1.prisma.activityLog.findMany({
        distinct: ["entity"],
        select: { entity: true },
        orderBy: { entity: "asc" },
    });
    res.json({ data: { entities: entities.map((e) => e.entity) } });
}
void errors_1.notFound;
//# sourceMappingURL=settingsController.js.map