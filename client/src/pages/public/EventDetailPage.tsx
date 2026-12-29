import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Clock, MapPin, Tag } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { EventItem } from "../../lib/types";
import { formatDate, formatDateRange, formatTime, splitParagraphs } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import {
  Breadcrumbs,
  DemoBadge,
  ErrorState,
  ImageWithFallback,
  LoadingBlock,
  buttonCls,
} from "../../components/ui";
import { SdgChip } from "../../components/SdgBits";

export function EventDetailPage() {
  const { slug = "" } = useParams();
  const { data: event, loading, error, reload } = useAsync(
    () =>
      api<EventItem>(`/api/public/events/${encodeURIComponent(slug)}`).catch((err) => {
        throw new Error(errorMessage(err));
      }),
    [slug]
  );

  usePageMeta({
    title: event?.title ?? "Event",
    description: event?.description?.slice(0, 160),
    image: event?.imageUrl,
    type: "article",
  });

  if (loading) return <LoadingBlock label="Loading event…" />;
  if (error || !event) {
    return (
      <div className="container-page py-12">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Events", to: "/events" }, { label: "Event" }]} />
        <ErrorState message={error ?? "Event not found."} onRetry={reload} />
      </div>
    );
  }

  const isPast = new Date(event.startDate).getTime() < Date.now();

  return (
    <>
      <div className="border-b border-stone-200 bg-stone-50">
        <div className="container-page py-4">
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Events", to: "/events" },
              { label: event.title },
            ]}
          />
        </div>
      </div>

      <article className="container-page py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {event.category && (
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold tracking-wide text-brand-800 uppercase">
                  {event.category}
                </span>
              )}
              <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600">
                {isPast ? "Past event" : "Upcoming event"}
              </span>
              {event.isDemo && <DemoBadge label="Sample event" />}
            </div>

            <h1 className="font-display text-3xl leading-tight font-semibold text-stone-900 sm:text-4xl">
              {event.title}
            </h1>

            {event.imageUrl && (
              <ImageWithFallback
                src={event.imageUrl}
                alt={event.title}
                eager
                className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover shadow-card"
              />
            )}

            <div className="mt-8 space-y-4 text-base leading-relaxed text-stone-700">
              {splitParagraphs(event.description).map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
            </div>

            {event.sdgs.length > 0 && (
              <div className="mt-9 border-t border-stone-200 pt-6">
                <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
                  Related Sustainable Development Goals
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {event.sdgs.map((sdg) => (
                    <SdgChip key={sdg.slug} sdg={sdg} />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-9">
              <Link to="/events" className={buttonCls("secondary", "md")}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to events
              </Link>
            </div>

            {event.isDemo && (
              <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                <strong>Demonstration event.</strong> This listing is sample content illustrating
                the portal. It does not represent a confirmed university event and will be replaced
                by the SDG Office.
              </p>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">Event details</h2>
              <dl className="mt-4 space-y-4 text-sm">
                <div className="flex gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-stone-500">Date</dt>
                    <dd className="font-medium text-stone-800">{formatDateRange(event.startDate, event.endDate)}</dd>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-stone-500">Time</dt>
                    <dd className="font-medium text-stone-800">
                      {formatTime(event.startDate)}
                      {event.endDate ? ` – ${formatTime(event.endDate)}` : ""}
                    </dd>
                  </div>
                </div>
                {event.location && (
                  <div className="flex gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-stone-500">Location</dt>
                      <dd className="font-medium text-stone-800">{event.location}</dd>
                    </div>
                  </div>
                )}
                {event.category && (
                  <div className="flex gap-3">
                    <Tag className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-stone-500">Category</dt>
                      <dd className="font-medium text-stone-800">{event.category}</dd>
                    </div>
                  </div>
                )}
              </dl>
              <p className="mt-4 border-t border-stone-100 pt-3 text-xs text-stone-500">
                Listing published {formatDate(event.publishedAt)}
              </p>
            </div>
          </aside>
        </div>
      </article>
    </>
  );
}
