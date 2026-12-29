import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FolderKanban, Search, X } from "lucide-react";
import { apiPage, buildQuery, api } from "../../lib/api";
import type { Project, Sdg } from "../../lib/types";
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
import { ProjectCard } from "../../components/cards";

export function ProjectsPage() {
  usePageMeta({
    title: "Projects & Initiatives",
    description:
      "Explore Ajayi Crowther University's SDG-linked projects and initiatives across teaching, research, campus operations and community engagement. Filter by Sustainable Development Goal.",
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [sdg, setSdg] = useState(searchParams.get("sdg") ?? "");
  const [stage, setStage] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 350);

  const { data: sdgs } = useAsync(() => api<Sdg[]>("/api/public/sdgs"), []);

  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<Project>(
        `/api/public/projects${buildQuery({
          page,
          limit: 9,
          sdg,
          stage,
          search: debouncedSearch,
        })}`
      ),
    [page, sdg, stage, debouncedSearch]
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
    setStage("");
    setSearch("");
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const hasFilters = Boolean(sdg || stage || search);

  return (
    <>
      <PageBanner
        eyebrow="Projects & Initiatives"
        title="Turning the SDGs into action"
        subtitle="A directory of Ajayi Crowther University projects and initiatives contributing to the United Nations Sustainable Development Goals."
      />

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <div className="mb-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
            <div className="grid gap-4 md:grid-cols-[1fr_15rem_12rem]">
              <div>
                <label htmlFor="project-search" className={labelCls}>
                  Search projects
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                    aria-hidden="true"
                  />
                  <input
                    id="project-search"
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Title, summary or department…"
                    className={`${inputCls} pl-9`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="project-sdg" className={labelCls}>
                  Filter by SDG
                </label>
                <select
                  id="project-sdg"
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
              <div>
                <label htmlFor="project-stage" className={labelCls}>
                  Project status
                </label>
                <select
                  id="project-stage"
                  value={stage}
                  onChange={(e) => {
                    setStage(e.target.value);
                    setPage(1);
                  }}
                  className={inputCls}
                >
                  <option value="">All stages</option>
                  <option value="PLANNED">Planned</option>
                  <option value="ONGOING">Ongoing</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-stone-500">
              <span>
                {data ? (
                  <>
                    Showing <strong className="text-stone-700">{data.meta.total}</strong> project
                    {data.meta.total === 1 ? "" : "s"}
                    {sdg ? " for the selected goal" : ""}
                  </>
                ) : (
                  "Loading projects…"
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

          {loading && <LoadingBlock label="Loading projects…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && !loading && (
            <>
              {data.data.length ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {data.data.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No projects found"
                  message="Try adjusting your search or filters, or clear them to see all projects."
                  icon={<FolderKanban className="h-6 w-6" aria-hidden="true" />}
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
