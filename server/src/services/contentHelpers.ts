import type { ContentStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "../config/prisma";
import { forbidden } from "../utils/errors";
import { resolveStatusForRole } from "./contentAccess";

export const toDateOrNull = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const emptyToNull = (value?: string | null): string | null => {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

export function assertNotCoordinator(role: Role, what = "manage this content"): void {
  if (role === "SDG_COORDINATOR") {
    throw forbidden(`SDG coordinators cannot ${what}.`);
  }
}

export function computeStatusAndDates(
  role: Role,
  requested: string | undefined,
  existing?: { status: ContentStatus; publishedAt: Date | null } | null
): { status: ContentStatus; publishedAt: Date | null } {
  const status = resolveStatusForRole(role, requested, existing?.status ?? "DRAFT");
  const publishedAt =
    status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null;
  return { status, publishedAt };
}

export function sdgLinkCreates(sdgIds: string[]) {
  return sdgIds.map((sdgId) => ({ sdgId }));
}

export function extractSdgIds(rows: { sdgId: string }[]): string[] {
  return rows.map((r) => r.sdgId);
}

export async function resolveAuthors(
  authors: { name: string; affiliation?: string | null }[]
): Promise<{ authorId: string; order: number }[]> {
  const seen = new Set<string>();
  const result: { authorId: string; order: number }[] = [];
  let order = 0;

  for (const input of authors) {
    const name = input.name.trim();
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    let author = await prisma.author.findFirst({ where: { name } });
    if (!author) {
      author = await prisma.author.create({
        data: { name, affiliation: emptyToNull(input.affiliation) },
      });
    }
    result.push({ authorId: author.id, order: order++ });
  }

  return result;
}

type SimpleDelegate = {
  findFirst: (args: { where: Record<string, unknown> }) => Promise<{ id: string } | null>;
};

export function asSlugDelegate(delegate: unknown): SimpleDelegate {
  return delegate as SimpleDelegate;
}

/** Matches a status filter string against the ContentStatus enum. */
export const CONTENT_STATUSES: ContentStatus[] = [
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "REJECTED",
  "ARCHIVED",
];

export function parseStatusFilter(value: string | undefined): ContentStatus | undefined {
  if (!value) return undefined;
  return (CONTENT_STATUSES as string[]).includes(value) ? (value as ContentStatus) : undefined;
}

export function searchOr<T>(term: string, fields: string[]): T[] {
  const mode = "insensitive" as const;
  return fields.map((field) => {
    const parts = field.split(".");
    const leaf: Record<string, unknown> = { contains: term, mode };
    let nested: Record<string, unknown> = leaf;
    for (let i = parts.length - 1; i >= 0; i--) {
      nested = { [parts[i]]: nested };
    }
    return nested as T;
  });
}

export type SortSpec = Prisma.ProjectOrderByWithRelationInput[];
