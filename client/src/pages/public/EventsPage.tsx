import { useState } from "react";
import { CalendarDays, Search } from "lucide-react";
import { apiPage, buildQuery } from "../../lib/api";
import type { EventItem } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import { EmptyState, ErrorState, LoadingBlock, Pagination, inputCls } from "../../components/ui";
import { EventCard } from "../../components/cards";

type When = "upcoming" | "past" | "all";

const TABS: { value: When; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past events" },
  { value: "all", label: "All events" },
];

export function EventsPage() {
  usePageMeta({
    title: "News & Events",
    description:
      "Upcoming conferences, workshops, community outreach and announcements from Ajayi Crowther University's SDG Office.",
  });

  const [when, setWhen] = useState<When>("upcoming");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 350);

  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<EventItem>(
        `/api/public/events${buildQuery({
          page,
          limit: 9,
          when,
          search: debouncedSearch,
        })}`
      ),
    [page, when, debouncedSearch]
  );

  const now = Date.now();

  return (
    <>
      <PageBanner
        eyebrow="News & Events"
        title="Events, conferences & outreach"
        subtitle="Conferences, workshops, symposia, community outreach and announcements from Ajayi Crowther University's SDG agenda."
      />

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div role="tablist" aria-label="Filter events" className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-card">
              {TABS.map((tab) => (
                <button
                  key={tab.value}
                  role="tab"
                  aria-selected={when === tab.value}
                  type="button"
                  onClick={() => {
                    setWhen(tab.value);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    when === tab.value
                      ? "bg-brand-700 text-white shadow-sm"
                      : "text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:max-w-sm">
              <label htmlFor="event-search" className="sr-only">
                Search events
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                id="event-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search events…"
                className={`${inputCls} pl-9`}
              />
            </div>
          </div>

          {loading && <LoadingBlock label="Loading events…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && !loading && (
            <>
              {data.data.length ? (
                <div className="space-y-4">
                  {data.data.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      past={when === "past" || new Date(event.startDate).getTime() < now}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title={when === "upcoming" ? "No upcoming events" : "No events found"}
                  message={
                    when === "upcoming"
                      ? "Upcoming events will be published here once announced. Try viewing past events."
                      : "Try a different search term or filter."
                  }
                  icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
                />
              )}
              <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
