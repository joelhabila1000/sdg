import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BarChart3, CalendarDays, FileText, FolderKanban, Newspaper, Target } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { Sdg, SdgDetail } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import {
  Breadcrumbs,
  DemoBadge,
  EmptyState,
  ErrorState,
  LoadingBlock,
  buttonCls,
} from "../../components/ui";
import { EventCard, NewsCard, ProjectCard, PublicationCard } from "../../components/cards";
import { SdgNumberTile } from "../../components/SdgBits";

function Block({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Target;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-card sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <h2 className="text-xl font-semibold text-stone-900">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function GoalDetailPage() {
  const { slug = "" } = useParams();
  const { data, loading, error, reload } = useAsync(
    async () => {
      try {
        return await api<SdgDetail>(`/api/public/sdgs/${encodeURIComponent(slug)}`);
      } catch (err) {
        throw new Error(errorMessage(err));
      }
    },
    [slug]
  );
  const { data: allSdgs } = useAsync(() => api<Sdg[]>("/api/public/sdgs"), []);

  usePageMeta({
    title: data ? `Goal ${data.number}: ${data.title}` : "Sustainable Development Goal",
    description: data?.description,
    image: data ? "/media/demo/hero-students.jpg" : undefined,
  });

  if (loading) return <LoadingBlock label="Loading goal…" />;
  if (error || !data) {
    return (
      <div className="container-page py-10">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Goals", to: "/goals" }, { label: "Goal" }]} />
        <ErrorState message={error ?? "Goal not found."} onRetry={reload} />
      </div>
    );
  }

  const stats = (data.impactStats ?? []).filter((s) => s && s.label);

  return (
    <>
      <PageBanner
        color={data.color}
        eyebrow={`Sustainable Development Goal ${data.number}`}
        title={data.title}
        subtitle={data.description}
      >
        <div className="flex flex-wrap items-center gap-4">
          <SdgNumberTile number={data.number} color={data.color} size="lg" className="ring-2 ring-white/60" />
          <p className="max-w-2xl text-sm leading-relaxed text-white/85">{data.longDescription}</p>
        </div>
      </PageBanner>

      <div className="container-page py-10 sm:py-14">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "The 17 Goals", to: "/goals" },
            { label: `Goal ${data.number}: ${data.title}` },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
          <div className="space-y-8">
            {/* ACU contribution */}
            <Block icon={Target} title="ACU's contribution">
              {data.universityContribution ? (
                <>
                  {data.isDemo && (
                    <div className="mb-3">
                      <DemoBadge label="Sample contribution" />
                    </div>
                  )}
                  <p className="whitespace-pre-line text-base leading-relaxed text-stone-700">
                    {data.universityContribution}
                  </p>
                </>
              ) : (
                <p className="text-sm text-stone-500">
                  The SDG Office will publish ACU&apos;s contribution to this goal here.
                </p>
              )}
            </Block>

            {/* Impact stats */}
            {stats.length > 0 && (
              <Block icon={BarChart3} title="Impact statistics">
                {data.isDemo && (
                  <div className="mb-4">
                    <DemoBadge label="Sample figures — pending verification" />
                  </div>
                )}
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {stats.map((s, i) => (
                    <div key={i} className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                      <dd className="font-display text-2xl font-semibold text-brand-800">{s.value}</dd>
                      <dt className="mt-1 text-sm font-medium text-stone-700">{s.label}</dt>
                      {s.note && <p className="mt-1 text-xs text-stone-500">{s.note}</p>}
                    </div>
                  ))}
                </dl>
              </Block>
            )}

            {/* Projects */}
            <Block icon={FolderKanban} title={`Projects linked to Goal ${data.number}`}>
              {data.projects.length ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {data.projects.slice(0, 6).map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No linked projects yet"
                  message="Approved projects for this goal will be listed here."
                  icon={<FolderKanban className="h-6 w-6" aria-hidden="true" />}
                />
              )}
              {data.projects.length > 0 && (
                <div className="mt-6">
                  <Link to={`/projects?sdg=${data.slug}`} className={buttonCls("secondary", "sm")}>
                    View all projects for this goal
                  </Link>
                </div>
              )}
            </Block>

            {/* Research */}
            <Block icon={FileText} title="Research & publications">
              {data.publications.length ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {data.publications.slice(0, 4).map((p) => (
                    <PublicationCard key={p.id} publication={p} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No linked publications yet"
                  message="Research linked to this goal will be listed here."
                  icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                />
              )}
            </Block>

            {/* News */}
            <Block icon={Newspaper} title="News & activities">
              {data.news.length ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {data.news.slice(0, 4).map((n) => (
                    <NewsCard key={n.id} article={n} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No news yet"
                  message="News and activities linked to this goal will appear here."
                  icon={<Newspaper className="h-6 w-6" aria-hidden="true" />}
                />
              )}
            </Block>

            {/* Events */}
            <Block icon={CalendarDays} title="Events">
              {data.events.length ? (
                <div className="space-y-4">
                  {data.events.slice(0, 4).map((e) => (
                    <EventCard key={e.id} event={e} past={new Date(e.startDate) < new Date()} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No events yet"
                  message="Events linked to this goal will appear here."
                  icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
                />
              )}
            </Block>
          </div>

          {/* Sidebar: all goals */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <h2 className="mb-3 text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
                All 17 Goals
              </h2>
              <ul className="space-y-0.5">
                {(allSdgs ?? []).map((s) => {
                  const active = s.slug === data.slug;
                  return (
                    <li key={s.id}>
                      <Link
                        to={`/goals/${s.slug}`}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                          active ? "bg-brand-50 font-semibold text-brand-900" : "text-stone-600 hover:bg-stone-50"
                        }`}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white"
                          style={{ backgroundColor: s.color }}
                          aria-hidden="true"
                        >
                          {s.number}
                        </span>
                        <span className="truncate">{s.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link to="/goals" className={buttonCls("secondary", "sm", "mt-4 w-full")}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                All goals
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
