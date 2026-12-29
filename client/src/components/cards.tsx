import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Download, FileText, MapPin, Users } from "lucide-react";
import type {
  EventItem,
  Gallery,
  NewsArticle,
  Partnership,
  Project,
  Publication,
} from "../lib/types";
import { formatDate, formatDateRange, monthAbbr, partnershipTypeLabel, stageLabel } from "../lib/format";
import { DemoBadge, ImageWithFallback, StatusPill } from "./ui";
import { SdgChipList } from "./SdgBits";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-brand-200">
      <Link to={`/projects/${project.slug}`} className="block" tabIndex={-1} aria-hidden="true">
        <ImageWithFallback
          src={project.imageUrl}
          alt={project.title}
          className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <StatusPill status={project.stage} />
          {project.isDemo && <DemoBadge />}
        </div>
        <h3 className="text-lg font-semibold leading-snug text-stone-900">
          <Link to={`/projects/${project.slug}`} className="hover:text-brand-700">
            {project.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 line-clamp-3">{project.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
          {project.department && <span>{project.department}</span>}
          {project.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {project.location}
            </span>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
          <SdgChipList sdgs={project.sdgs} max={2} />
          <Link
            to={`/projects/${project.slug}`}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900"
          >
            View
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function NewsCard({ article, featured = false }: { article: NewsArticle; featured?: boolean }) {
  if (featured) {
    return (
      <article className="group relative isolate flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-2xl bg-brand-950 text-white shadow-card">
        <ImageWithFallback
          src={article.imageUrl}
          alt={article.title}
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60 transition duration-700 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950 via-brand-950/60 to-transparent" aria-hidden="true" />
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-brand-100">
            {article.category && (
              <span className="rounded-full bg-white/15 px-2.5 py-1 backdrop-blur">{article.category}</span>
            )}
            <span>{formatDate(article.publishedAt)}</span>
            {article.isDemo && <DemoBadge />}
          </div>
          <h3 className="text-xl font-semibold leading-snug sm:text-2xl">
            <Link to={`/news/${article.slug}`} className="after:absolute after:inset-0 hover:underline">
              {article.title}
            </Link>
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-50/90 line-clamp-2">{article.excerpt}</p>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-brand-200">
      <Link to={`/news/${article.slug}`} tabIndex={-1} aria-hidden="true">
        <ImageWithFallback
          src={article.imageUrl}
          alt={article.title}
          className="aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
          {article.category && (
            <span className="font-semibold tracking-wide text-brand-700 uppercase">{article.category}</span>
          )}
          <span>{formatDate(article.publishedAt)}</span>
          {article.isDemo && <DemoBadge />}
        </div>
        <h3 className="text-lg font-semibold leading-snug text-stone-900">
          <Link to={`/news/${article.slug}`} className="hover:text-brand-700">
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 line-clamp-3">{article.excerpt}</p>
        <div className="mt-auto pt-4">
          <Link
            to={`/news/${article.slug}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900"
          >
            Read more
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PublicationCard({ publication }: { publication: Publication }) {
  const authors = publication.authors.map((a) => a.name).join(", ");
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-snug text-stone-900">
            <Link to={`/research/${publication.id}`} className="hover:text-brand-700">
              {publication.title}
            </Link>
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2">{authors}</span>
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-stone-600 line-clamp-3">{publication.abstract}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
        {publication.journal && <span className="font-medium text-stone-600">{publication.journal}</span>}
        {publication.publicationDate && <span>{formatDate(publication.publicationDate)}</span>}
        {publication.isDemo && <DemoBadge />}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
        <SdgChipList sdgs={publication.sdgs} max={2} />
        <div className="flex shrink-0 items-center gap-2">
          {publication.pdfUrl && (
            <a
              href={publication.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-1 text-xs font-semibold text-stone-700 hover:border-brand-300 hover:text-brand-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              PDF
            </a>
          )}
          <Link
            to={`/research/${publication.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900"
          >
            Details
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function EventCard({ event, past = false }: { event: EventItem; past?: boolean }) {
  const { day, month } = monthAbbr(event.startDate);
  return (
    <article className={`group flex gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-card transition hover:border-brand-200 sm:gap-5 sm:p-5 ${past ? "opacity-90" : ""}`}>
      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-700 text-white sm:h-20 sm:w-20">
        <span className="text-2xl font-bold leading-none">{day}</span>
        <span className="mt-1 text-[11px] font-semibold tracking-widest">{month}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
          {event.category && (
            <span className="font-semibold tracking-wide text-brand-700 uppercase">{event.category}</span>
          )}
          {event.isDemo && <DemoBadge />}
        </div>
        <h3 className="text-base font-semibold leading-snug text-stone-900 sm:text-lg">
          <Link to={`/events/${event.slug}`} className="hover:text-brand-700">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-stone-600 line-clamp-2">{event.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDateRange(event.startDate, event.endDate)}
          </span>
          {event.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {event.location}
            </span>
          )}
        </div>
        {event.sdgs?.length > 0 && (
          <div className="mt-3">
            <SdgChipList sdgs={event.sdgs} max={2} />
          </div>
        )}
      </div>
    </article>
  );
}

export function PartnershipCard({ partnership }: { partnership: Partnership }) {
  const initial = partnership.name.trim().charAt(0).toUpperCase() || "P";
  return (
    <article className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
      <div className="flex items-center gap-3">
        {partnership.logoUrl ? (
          <ImageWithFallback
            src={partnership.logoUrl}
            alt={`${partnership.name} logo`}
            className="h-12 w-12 rounded-lg object-contain"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-lg font-bold text-brand-700">
            {initial}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-snug text-stone-900">{partnership.name}</h3>
          <p className="text-xs font-medium text-brand-700">{partnershipTypeLabel(partnership.type)}</p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-stone-600 line-clamp-4">{partnership.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-3 text-xs text-stone-500">
        {partnership.country && <span>{partnership.country}</span>}
        {partnership.isDemo && <DemoBadge />}
        {partnership.website && (
          <a
            href={partnership.website}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-900"
          >
            Website
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}

export function GalleryCard({ gallery }: { gallery: Gallery }) {
  const cover = gallery.images[0];
  return (
    <Link
      to={`/gallery`}
      className="group relative block overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card transition hover:-translate-y-0.5"
      aria-label={`View ${gallery.title} gallery`}
    >
      <ImageWithFallback
        src={cover?.url}
        alt={cover?.alt || gallery.title}
        className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/90 to-transparent p-4 pt-10 text-white">
        <p className="text-xs font-medium text-brand-100">
          {gallery.images.length} photo{gallery.images.length === 1 ? "" : "s"}
        </p>
        <h3 className="mt-0.5 text-base font-semibold leading-snug">{gallery.title}</h3>
      </div>
    </Link>
  );
}

export { stageLabel };
