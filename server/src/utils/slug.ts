export function slugify(input: string): string {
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

type SlugDelegate = {
  findFirst: (args: { where: Record<string, unknown> }) => Promise<{ id: string } | null>;
};

export async function ensureUniqueSlug(
  delegate: SlugDelegate,
  desired: string,
  excludeId?: string
): Promise<string> {
  const base = slugify(desired) || "item";
  let candidate = base;
  let n = 2;

  for (;;) {
    const where: Record<string, unknown> = { slug: candidate };
    if (excludeId) where.NOT = { id: excludeId };
    const existing = await delegate.findFirst({ where });
    if (!existing) return candidate;
    candidate = `${base}-${n++}`;
  }
}
