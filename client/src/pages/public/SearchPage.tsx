import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api, buildQuery } from "../../lib/api";
import type { SearchResults } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import { EmptyState, ErrorState, LoadingBlock, inputCls } from "../../components/ui";
import { EventCard, NewsCard, ProjectCard, PublicationCard } from "../../components/cards";

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = searchParams.get("q") ?? "";
  const [term, setTerm] = useState(initial);
  const debounced = useDebounce(term.trim(), 300);

  usePageMeta({ title: term ? `Search: ${term}` : "Search", noindex: true });

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debounced) next.set("q", debounced);
    else next.delete("q");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, loading, error, reload } = useAsync(
    () =>
      debounced.length >= 2
        ? api<SearchResults>(`/api/public/search${buildQuery({ q: debounced })}`)
        : Promise.resolve<SearchResults>({ projects: [], publications: [], news: [], events: [] }),
    [debounced]
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (term.trim()) setSearchParams({ q: term.trim() }, { replace: true });
  };

  const total = data
    ? data.projects.length + data.publications.length + data.news.length + data.events.length
    : 0;

  return (
    <>
      <PageBanner
        eyebrow="Search"
        title="Search the SDG portal"
        subtitle="Find projects, research publications, news and events across all 17 Sustainable Development Goals."
      />

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <form onSubmit={onSubmit} role="search" className="mb-8 max-w-2xl">
            <label htmlFor="global-search" className="sr-only">
              Search the portal
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                id="global-search"
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search projects, research, news, events…"
                className={`${inputCls} py-3 pl-11 text-base`}
                autoFocus
              />
            </div>
          </form>

          {debounced.length > 0 && debounced.length < 2 && (
            <p className="text-sm text-stone-500">Type at least two characters to search.</p>
          )}

          {loading && <LoadingBlock label="Searching…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {!loading && !error && data && debounced.length >= 2 && (
            <>
              <p className="mb-8 text-sm text-stone-500">
                {total} result{total === 1 ? "" : "s"} for <strong className="text-stone-700">“{debounced}”</strong>
              </p>

              {total === 0 ? (
                <EmptyState
                  title="No results found"
                  message="Try different keywords or browse the goals, projects and research sections directly."
                  icon={<Search className="h-6 w-6" aria-hidden="true" />}
                />
              ) : (
                <div className="space-y-12">
                  {data.projects.length > 0 && (
                    <div>
                      <h2 className="mb-4 text-xl font-semibold text-stone-900">Projects</h2>
                      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {data.projects.map((p) => (
                          <ProjectCard key={p.id} project={p} />
                        ))}
                      </div>
                    </div>
                  )}
                  {data.publications.length > 0 && (
                    <div>
                      <h2 className="mb-4 text-xl font-semibold text-stone-900">Research & publications</h2>
                      <div className="grid gap-6 md:grid-cols-2">
                        {data.publications.map((p) => (
                          <PublicationCard key={p.id} publication={p} />
                        ))}
                      </div>
                    </div>
                  )}
                  {data.news.length > 0 && (
                    <div>
                      <h2 className="mb-4 text-xl font-semibold text-stone-900">News</h2>
                      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {data.news.map((n) => (
                          <NewsCard key={n.id} article={n} />
                        ))}
                      </div>
                    </div>
                  )}
                  {data.events.length > 0 && (
                    <div>
                      <h2 className="mb-4 text-xl font-semibold text-stone-900">Events</h2>
                      <div className="space-y-4">
                        {data.events.map((ev) => (
                          <EventCard key={ev.id} event={ev} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
