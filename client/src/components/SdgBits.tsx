import { Link } from "react-router-dom";
import type { SdgRef } from "../lib/types";
import { DemoBadge } from "./ui";

const tileSizes = {
  sm: "h-8 w-8 rounded-md text-xs",
  md: "h-10 w-10 rounded-lg text-sm",
  lg: "h-14 w-14 rounded-xl text-lg",
} as const;

export function SdgNumberTile({
  number,
  color,
  size = "md",
  className = "",
}: {
  number: number;
  color: string;
  size?: keyof typeof tileSizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-bold text-white shadow-sm ${tileSizes[size]} ${className}`}
      style={{ backgroundColor: color }}
    >
      {number}
    </span>
  );
}

export function SdgChip({
  sdg,
  link = true,
  showTitle = true,
}: {
  sdg: Pick<SdgRef, "number" | "slug" | "title" | "color">;
  link?: boolean;
  showTitle?: boolean;
}) {
  const className =
    "inline-flex max-w-full items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 shadow-sm transition hover:border-stone-300";
  const inner = (
    <>
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: sdg.color }}
        aria-hidden="true"
      />
      <span className="truncate">
        <span className="font-semibold text-stone-900">SDG {sdg.number}</span>
        {showTitle ? ` · ${sdg.title}` : ""}
      </span>
    </>
  );

  if (!link) return <span className={className}>{inner}</span>;
  return (
    <Link to={`/goals/${sdg.slug}`} className={className}>
      {inner}
    </Link>
  );
}

export function SdgChipList({
  sdgs,
  max = 2,
  link = true,
  showTitle = true,
}: {
  sdgs: Pick<SdgRef, "number" | "slug" | "title" | "color">[];
  max?: number;
  link?: boolean;
  showTitle?: boolean;
}) {
  if (!sdgs?.length) return null;
  const shown = sdgs.slice(0, max);
  const extra = sdgs.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((sdg) => (
        <SdgChip key={sdg.slug} sdg={sdg} link={link} showTitle={showTitle} />
      ))}
      {extra > 0 && (
        <span className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-medium text-stone-500">
          +{extra}
        </span>
      )}
    </div>
  );
}

/** Colourful 17-goal tile grid, in the familiar UN SDG style. */
export function SdgTileGrid({
  sdgs,
  counts,
}: {
  sdgs: Pick<SdgRef, "number" | "slug" | "title" | "color">[];
  counts?: Record<string, { projects?: number }>;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {sdgs.map((sdg) => (
        <li key={sdg.slug}>
          <Link
            to={`/goals/${sdg.slug}`}
            className="group flex h-full min-h-[7.5rem] flex-col justify-between rounded-xl p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ backgroundColor: sdg.color }}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-2xl font-bold leading-none tracking-tight">{sdg.number}</span>
              {counts?.[sdg.slug]?.projects ? (
                <span className="rounded-full bg-black/15 px-2 py-0.5 text-[10px] font-semibold">
                  {counts[sdg.slug].projects} project{counts[sdg.slug].projects === 1 ? "" : "s"}
                </span>
              ) : null}
            </div>
            <span className="mt-3 text-sm font-semibold leading-snug">{sdg.title}</span>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-white/85">
              <span className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
              Explore goal
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Goal card used on the dedicated goals page. */
export function SdgGoalCard({
  sdg,
  projectCount,
  publicationCount,
  newsCount,
  eventCount,
}: {
  sdg: Pick<SdgRef, "number" | "slug" | "title" | "color"> & { description?: string | null; isDemo?: boolean };
  projectCount?: number;
  publicationCount?: number;
  newsCount?: number;
  eventCount?: number;
}) {
  return (
    <Link
      to={`/goals/${sdg.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-stone-300"
    >
      <div className="flex items-center justify-between px-5 py-4 text-white" style={{ backgroundColor: sdg.color }}>
        <span className="text-3xl font-bold leading-none">{sdg.number}</span>
        <span className="text-sm font-semibold">{sdg.title}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {sdg.description && (
          <p className="text-sm leading-relaxed text-stone-600 line-clamp-3">{sdg.description}</p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs font-medium text-stone-500">
          {typeof projectCount === "number" && (
            <span>{projectCount} project{projectCount === 1 ? "" : "s"}</span>
          )}
          {typeof publicationCount === "number" && publicationCount > 0 && (
            <span>{publicationCount} publication{publicationCount === 1 ? "" : "s"}</span>
          )}
          {typeof newsCount === "number" && newsCount > 0 && (
            <span>{newsCount} news item{newsCount === 1 ? "" : "s"}</span>
          )}
          {typeof eventCount === "number" && eventCount > 0 && (
            <span>{eventCount} event{eventCount === 1 ? "" : "s"}</span>
          )}
          {sdg.isDemo && <DemoBadge className="ml-auto" label="Sample contribution" />}
        </div>
      </div>
    </Link>
  );
}
