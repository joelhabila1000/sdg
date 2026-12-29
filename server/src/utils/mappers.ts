import type { Prisma } from "@prisma/client";

export const sdgRefSelect = {
  id: true,
  number: true,
  slug: true,
  title: true,
  color: true,
} as const;

const sdgRefInclude = { sdg: { select: sdgRefSelect } } as const;

const creatorSelect = { id: true, name: true } as const;

// ───────────────────────────── projects ─────────────────────────────

export const projectInclude = {
  sdgs: { include: sdgRefInclude },
  images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  createdBy: { select: creatorSelect },
} satisfies Prisma.ProjectInclude;

export type ProjectWithRelations = Prisma.ProjectGetPayload<{
  include: typeof projectInclude;
}>;

export function mapProject(p: ProjectWithRelations) {
  const { sdgs, createdBy, ...rest } = p;
  return {
    ...rest,
    sdgs: sdgs.map((s) => s.sdg),
    createdBy: createdBy ?? null,
  };
}

// ─────────────────────────── publications ───────────────────────────

export const publicationInclude = {
  sdgs: { include: sdgRefInclude },
  authors: {
    include: { author: true },
    orderBy: { order: "asc" },
  },
  createdBy: { select: creatorSelect },
} satisfies Prisma.PublicationInclude;

export type PublicationWithRelations = Prisma.PublicationGetPayload<{
  include: typeof publicationInclude;
}>;

export function mapPublication(p: PublicationWithRelations) {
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

export const newsInclude = {
  sdgs: { include: sdgRefInclude },
  createdBy: { select: creatorSelect },
} satisfies Prisma.NewsArticleInclude;

export type NewsWithRelations = Prisma.NewsArticleGetPayload<{
  include: typeof newsInclude;
}>;

export function mapNews(n: NewsWithRelations) {
  const { sdgs, createdBy, ...rest } = n;
  return {
    ...rest,
    sdgs: sdgs.map((s) => s.sdg),
    createdBy: createdBy ?? null,
  };
}

// ────────────────────────────── events ──────────────────────────────

export const eventInclude = {
  sdgs: { include: sdgRefInclude },
  createdBy: { select: creatorSelect },
} satisfies Prisma.EventInclude;

export type EventWithRelations = Prisma.EventGetPayload<{
  include: typeof eventInclude;
}>;

export function mapEvent(e: EventWithRelations) {
  const { sdgs, createdBy, ...rest } = e;
  return {
    ...rest,
    sdgs: sdgs.map((s) => s.sdg),
    createdBy: createdBy ?? null,
  };
}

// ──────────────────────────── galleries ─────────────────────────────

export const galleryInclude = {
  images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  createdBy: { select: creatorSelect },
} satisfies Prisma.GalleryInclude;

export type GalleryWithRelations = Prisma.GalleryGetPayload<{
  include: typeof galleryInclude;
}>;

export function mapGallery(g: GalleryWithRelations) {
  const { createdBy, ...rest } = g;
  return { ...rest, createdBy: createdBy ?? null };
}

// ────────────────────────── sdg (public) ────────────────────────────

export const sdgPublicSelect = {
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
} as const;
