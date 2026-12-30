"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONTENT_STATUSES = exports.emptyToNull = exports.toDateOrNull = void 0;
exports.assertNotCoordinator = assertNotCoordinator;
exports.computeStatusAndDates = computeStatusAndDates;
exports.sdgLinkCreates = sdgLinkCreates;
exports.extractSdgIds = extractSdgIds;
exports.resolveAuthors = resolveAuthors;
exports.asSlugDelegate = asSlugDelegate;
exports.parseStatusFilter = parseStatusFilter;
exports.searchOr = searchOr;
const prisma_1 = require("../config/prisma");
const errors_1 = require("../utils/errors");
const contentAccess_1 = require("./contentAccess");
const toDateOrNull = (value) => {
    if (!value)
        return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};
exports.toDateOrNull = toDateOrNull;
const emptyToNull = (value) => {
    if (value === undefined || value === null)
        return null;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
};
exports.emptyToNull = emptyToNull;
function assertNotCoordinator(role, what = "manage this content") {
    if (role === "SDG_COORDINATOR") {
        throw (0, errors_1.forbidden)(`SDG coordinators cannot ${what}.`);
    }
}
function computeStatusAndDates(role, requested, existing) {
    const status = (0, contentAccess_1.resolveStatusForRole)(role, requested, existing?.status ?? "DRAFT");
    const publishedAt = status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null;
    return { status, publishedAt };
}
function sdgLinkCreates(sdgIds) {
    return sdgIds.map((sdgId) => ({ sdgId }));
}
function extractSdgIds(rows) {
    return rows.map((r) => r.sdgId);
}
async function resolveAuthors(authors) {
    const seen = new Set();
    const result = [];
    let order = 0;
    for (const input of authors) {
        const name = input.name.trim();
        const key = name.toLowerCase();
        if (seen.has(key))
            continue;
        seen.add(key);
        let author = await prisma_1.prisma.author.findFirst({ where: { name } });
        if (!author) {
            author = await prisma_1.prisma.author.create({
                data: { name, affiliation: (0, exports.emptyToNull)(input.affiliation) },
            });
        }
        result.push({ authorId: author.id, order: order++ });
    }
    return result;
}
function asSlugDelegate(delegate) {
    return delegate;
}
/** Matches a status filter string against the ContentStatus enum. */
exports.CONTENT_STATUSES = [
    "DRAFT",
    "PENDING_REVIEW",
    "PUBLISHED",
    "REJECTED",
    "ARCHIVED",
];
function parseStatusFilter(value) {
    if (!value)
        return undefined;
    return exports.CONTENT_STATUSES.includes(value) ? value : undefined;
}
function searchOr(term, fields) {
    return fields.map((field) => {
        const parts = field.split(".");
        const leaf = { contains: term };
        let nested = leaf;
        for (let i = parts.length - 1; i >= 0; i--) {
            nested = { [parts[i]]: nested };
        }
        return nested;
    });
}
//# sourceMappingURL=contentHelpers.js.map