import { useState } from "react";
import { Newspaper, Search, X } from "lucide-react";
import { apiPage, buildQuery } from "../../lib/api";
import type { NewsArticle } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  Pagination,
  buttonCls,
  inputCls,
  labelCls,
} from "../../components/ui";
import { NewsCard } from "../../components/cards";

export function NewsPage() {
  usePageMeta({
    title: "News & Announcements",
    description:
      "The latest Sustainable Development Goals news, announcements and stories from Ajayi Crowther University.",
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 350);

  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<NewsArticle>(
        `/api/public/news${buildQuery({ page, limit: 9, search: debouncedSearch })}`
      ),
    [page, debouncedSearch]
  );

  const showFeatured = page === 1 && !debouncedSearch && data && data.data.length > 1;
  const featured = showFeatured ? data.data[0] : null;
  const rest = featured ? data!.data.slice(1) : data?.data ?? [];

  return (
    <>
      <PageBanner
        eyebrow="Newsroom"
        title="News & announcements"
        subtitle="Stories, announcements and updates on Ajayi Crowther University's contributions to the Sustainable Development Goals."
      />

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <div className="mb-8 max-w-xl">
            <label htmlFor="news-search" className={labelCls}>
              Search news
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                id="news-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search headlines, announcements and stories…"
                className={`${inputCls} pl-9`}
              />
            </div>
            {debouncedSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className={buttonCls("ghost", "sm", "mt-2")}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Clear search
              </button>
            )}
          </div>

          {loading && <LoadingBlock label="Loading news…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && !loading && (
            <>
              {data.data.length === 0 ? (
                <EmptyState
                  title="No news found"
                  message="Try a different search term or check back later for updates."
                  icon={<Newspaper className="h-6 w-6" aria-hidden="true" />}
                />
              ) : (
                <div className="space-y-8">
                  {featured && (
                    <div>
                      <NewsCard article={featured} featured />
                    </div>
                  )}
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {rest.map((article) => (
                      <NewsCard key={article.id} article={article} />
                    ))}
                  </div>
                </div>
              )}
              <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
