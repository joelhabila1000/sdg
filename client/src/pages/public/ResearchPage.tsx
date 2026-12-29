import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileText, Search, X } from "lucide-react";
import { api, apiPage, buildQuery } from "../../lib/api";
import type { Publication, Sdg } from "../../lib/types";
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
import { PublicationCard } from "../../components/cards";

export function ResearchPage() {
  usePageMeta({
    title: "Research & Publications",
    description:
      "Search Ajayi Crowther University's repository of SDG-related research and publications. Filter by Sustainable Development Goal or keyword, and download available PDFs.",
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [sdg, setSdg] = useState(searchParams.get("sdg") ?? "");
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 350);

  const { data: sdgs } = useAsync(() => api<Sdg[]>("/api/public/sdgs"), []);

  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<Publication>(
        `/api/public/publications${buildQuery({
          page,
          limit: 9,
          sdg,
          search: debouncedSearch,
        })}`
      ),
    [page, sdg, debouncedSearch]
  );

  const updateSdg = (value: string) => {
    setSdg(value);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value) next.set("sdg", value);
    else next.delete("sdg");
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSdg("");
    setSearch("");
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const hasFilters = Boolean(sdg || search);

  return (
    <>
      <PageBanner
        eyebrow="Research & Publications"
        title="Research repository"
        subtitle="Search ACU's SDG-related research outputs, publications and downloadable documents. Records are managed by the SDG Office."
      />

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <div className="mb-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
            <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
              <div>
                <label htmlFor="pub-search" className={labelCls}>
                  Search research
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                    aria-hidden="true"
                  />
                  <input
                    id="pub-search"
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Title, author, abstract or journal…"
                    className={`${inputCls} pl-9`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pub-sdg" className={labelCls}>
                  Filter by SDG
                </label>
                <select
                  id="pub-sdg"
                  value={sdg}
                  onChange={(e) => updateSdg(e.target.value)}
                  className={inputCls}
                >
                  <option value="">All 17 goals</option>
                  {(sdgs ?? []).map((s) => (
                    <option key={s.id} value={s.slug}>
                      Goal {s.number}: {s.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-stone-500">
              <span>
                {data ? (
                  <>
                    <strong className="text-stone-700">{data.meta.total}</strong> publication
                    {data.meta.total === 1 ? "" : "s"} found
                  </>
                ) : (
                  "Searching publications…"
                )}
              </span>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className={buttonCls("ghost", "sm")}>
                  <X className="h-4 w-4" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {loading && <LoadingBlock label="Loading publications…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && !loading && (
            <>
              {data.data.length ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {data.data.map((p) => (
                    <PublicationCard key={p.id} publication={p} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No publications found"
                  message="Try a different search term or clear the filters."
                  icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                  action={
                    hasFilters ? (
                      <button type="button" onClick={clearFilters} className={buttonCls("secondary", "sm")}>
                        Clear filters
                      </button>
                    ) : undefined
                  }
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
