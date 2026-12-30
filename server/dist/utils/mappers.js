"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sdgPublicSelect = exports.galleryInclude = exports.eventInclude = exports.newsInclude = exports.publicationInclude = exports.projectInclude = exports.sdgRefSelect = void 0;
exports.mapProject = mapProject;
exports.mapPublication = mapPublication;
exports.mapNews = mapNews;
exports.mapEvent = mapEvent;
exports.mapGallery = mapGallery;
exports.sdgRefSelect = {
    id: true,
    number: true,
    slug: true,
    title: true,
    color: true,
};
const sdgRefInclude = { sdg: { select: exports.sdgRefSelect } };
const creatorSelect = { id: true, name: true };
// ───────────────────────────── projects ─────────────────────────────
exports.projectInclude = {
    sdgs: { include: sdgRefInclude },
    images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    createdBy: { select: creatorSelect },
};
function mapProject(p) {
    const { sdgs, createdBy, ...rest } = p;
    return {
        ...rest,
        sdgs: sdgs.map((s) => s.sdg),
        createdBy: createdBy ?? null,
    };
}
// ─────────────────────────── publications ───────────────────────────
exports.publicationInclude = {
    sdgs: { include: sdgRefInclude },
    authors: {
        include: { author: true },
        orderBy: { order: "asc" },
    },
    createdBy: { select: creatorSelect },
};
function mapPublication(p) {
    const { sdgs, authors, createdBy, ...rest } = p;
    return {
        ...rest,
        sdgs: sdgs.map((s) => s.sdg),
        authors: authors.map((a) => ({
            id: a.author.id,
            name: a.author.name,
            affiliation: a.author.affiliation,
        })),
        createdBy: createdBy ?? null,
    };
}
// ─────────────────────────────── news ───────────────────────────────
exports.newsInclude = {
    sdgs: { include: sdgRefInclude },
    createdBy: { select: creatorSelect },
};
function mapNews(n) {
    const { sdgs, createdBy, ...rest } = n;
    return {
        ...rest,
        sdgs: sdgs.map((s) => s.sdg),
        createdBy: createdBy ?? null,
    };
}
// ────────────────────────────── events ──────────────────────────────
exports.eventInclude = {
    sdgs: { include: sdgRefInclude },
    createdBy: { select: creatorSelect },
};
function mapEvent(e) {
    const { sdgs, createdBy, ...rest } = e;
    return {
        ...rest,
        sdgs: sdgs.map((s) => s.sdg),
        createdBy: createdBy ?? null,
    };
}
// ──────────────────────────── galleries ─────────────────────────────
exports.galleryInclude = {
    images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    createdBy: { select: creatorSelect },
};
function mapGallery(g) {
    const { createdBy, ...rest } = g;
    return { ...rest, createdBy: createdBy ?? null };
}
// ────────────────────────── sdg (public) ────────────────────────────
exports.sdgPublicSelect = {
    id: true,
    number: true,
    slug: true,
    title: true,
    description: true,
    longDescription: true,
    color: true,
    universityContribution: true,
    impactStats: true,
    isDemo: true,
    updatedAt: true,
};
//# sourceMappingURL=mappers.js.map