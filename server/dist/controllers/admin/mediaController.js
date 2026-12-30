"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadMedia = uploadMedia;
exports.listMedia = listMedia;
exports.deleteMedia = deleteMedia;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../../config/prisma");
const env_1 = require("../../config/env");
const validate_1 = require("../../middleware/validate");
const errors_1 = require("../../utils/errors");
const pagination_1 = require("../../utils/pagination");
const audit_1 = require("../../utils/audit");
const fileStorage_1 = require("../../utils/fileStorage");
const contentAccess_1 = require("../../services/contentAccess");
async function uploadMedia(req, res) {
    const user = req.auth.user;
    if (!req.file)
        throw (0, errors_1.badRequest)("No file was uploaded. Use the 'file' form field.");
    const kindParam = typeof req.query.kind === "string" ? req.query.kind.toLowerCase() : "image";
    const expectedKind = kindParam === "pdf" ? "PDF" : "IMAGE";
    const stored = await (0, fileStorage_1.persistUploadedFile)(req.file, expectedKind);
    const media = await prisma_1.prisma.mediaUpload.create({
        data: {
            filename: stored.filename,
            originalName: stored.originalName,
            url: stored.url,
            mimeType: stored.mimeType,
            size: stored.size,
            kind: stored.kind,
            uploadedById: user.id,
        },
    });
    await (0, audit_1.logRequestActivity)(req, "media.uploaded", "media", media.id, {
        kind: media.kind,
        filename: media.filename,
        size: media.size,
    });
    res.status(201).json({ data: media });
}
async function listMedia(req, res) {
    const query = req.query;
    const pg = (0, pagination_1.getPagination)(query, { limit: 24, maxLimit: 100 });
    const where = {};
    const kind = typeof query.kind === "string" ? query.kind.toUpperCase() : undefined;
    if (kind === "IMAGE" || kind === "PDF")
        where.kind = kind;
    const [total, media] = await Promise.all([
        prisma_1.prisma.mediaUpload.count({ where }),
        prisma_1.prisma.mediaUpload.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: pg.skip,
            take: pg.limit,
            include: { uploadedBy: { select: { id: true, name: true } } },
        }),
    ]);
    res.json({ data: media, meta: (0, pagination_1.paginationMeta)(total, pg) });
}
async function deleteMedia(req, res) {
    if (!(0, contentAccess_1.canPublish)(req.auth.user.role)) {
        throw (0, errors_1.forbidden)("Only administrators can delete media.");
    }
    const { id } = (0, validate_1.params)(req);
    const media = await prisma_1.prisma.mediaUpload.findUnique({ where: { id } });
    if (!media)
        throw (0, errors_1.notFound)("Media record not found");
    await prisma_1.prisma.mediaUpload.delete({ where: { id } });
    // Only remove files that live inside the configured upload directory.
    const safeName = path_1.default.basename(media.filename);
    await prisma_1.prisma.mediaFile.deleteMany({ where: { filename: safeName } });
    const fullPath = path_1.default.join(env_1.config.uploadDir, safeName);
    if (fullPath.startsWith(env_1.config.uploadDir)) {
        await promises_1.default.unlink(fullPath).catch(() => undefined);
    }
    await (0, audit_1.logRequestActivity)(req, "media.deleted", "media", id, { filename: media.filename });
    res.json({ data: { success: true } });
}
// silence unused helpers if validator middleware is applied at route level
void validate_1.body;
//# sourceMappingURL=mediaController.js.map