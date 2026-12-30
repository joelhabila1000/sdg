"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.slugify = slugify;
exports.ensureUniqueSlug = ensureUniqueSlug;
function slugify(input) {
    return input
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .replace(/-{2,}/g, "-")
        .slice(0, 120);
}
async function ensureUniqueSlug(delegate, desired, excludeId) {
    const base = slugify(desired) || "item";
    let candidate = base;
    let n = 2;
    for (;;) {
        const where = { slug: candidate };
        if (excludeId)
            where.NOT = { id: excludeId };
        const existing = await delegate.findFirst({ where });
        if (!existing)
            return candidate;
        candidate = `${base}-${n++}`;
    }
}
//# sourceMappingURL=slug.js.map