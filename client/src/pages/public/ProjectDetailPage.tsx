import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Target,
  TrendingUp,
  User,
} from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { Project } from "../../lib/types";
import { formatDate } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import {
  Breadcrumbs,
  DemoBadge,
  ErrorState,
  ImageWithFallback,
  LoadingBlock,
  SectionHeading,
  StatusPill,
  buttonCls,
} from "../../components/ui";

export function ProjectDetailPage() {
  const { slug = "" } = useParams();
  const { data: project, loading, error, reload } = useAsync(
    () =>
      api<Project>(`/api/public/projects/${encodeURIComponent(slug)}`).catch((err) => {
        throw new Error(errorMessage(err));
      }),
    [slug]
  );

  usePageMeta({
    title: project?.title ?? "Project",
    description: project?.summary,
    image: project?.imageUrl,
    type: "article",
  });

  if (loading) return <LoadingBlock label="Loading project…" />;
  if (error || !project) {
    return (
      <div className="container-page py-12">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Projects", to: "/projects" }, { label: "Project" }]} />
        <ErrorState message={error ?? "Project not found."} onRetry={reload} />
      </div>
    );
  }

  const meta = [
    project.department && { icon: Building2, label: "Department / Faculty", value: project.department },
    project.coordinator && { icon: User, label: "Project coordinator", value: project.coordinator },
    project.location && { icon: MapPin, label: "Location", value: project.location },
    {
      icon: CalendarDays,
      label: "Implementation date",
      value: [formatDate(project.startDate), formatDate(project.endDate)].filter(Boolean).join(" – "),
    },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string }[];

  return (
    <>
      <div className="border-b border-stone-200 bg-stone-50">
        <div className="container-page py-4">
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Projects", to: "/projects" },
              { label: project.title },
            ]}
          />
        </div>
      </div>

      <article className="container-page py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <StatusPill status={project.stage} />
              {project.isDemo && <DemoBadge label="Sample project record" />}
            </div>
            <h1 className="font-display text-3xl leading-tight font-semibold text-stone-900 sm:text-4xl">
              {project.title}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-stone-600">{project.summary}</p>

            <ImageWithFallback
              src={project.imageUrl}
              alt={project.title}
              eager
              className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover shadow-card"
            />

            <div className="prose-like mt-8 space-y-4 text-base leading-relaxed whitespace-pre-line text-stone-700">
              {project.description}
            </div>

            {project.outcomes && (
              <section className="mt-10 rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
                <div className="mb-3 flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <h2 className="text-xl font-semibold text-stone-900">Outcomes</h2>
                </div>
                <p className="whitespace-pre-line text-base leading-relaxed text-stone-700">{project.outcomes}</p>
              </section>
            )}

            {project.impact && (
              <section className="mt-6 rounded-2xl border border-gold-100 bg-gold-50/60 p-6">
                <div className="mb-3 flex items-center gap-2.5">
                  <TrendingUp className="h-5 w-5 text-gold-600" aria-hidden="true" />
                  <h2 className="text-xl font-semibold text-stone-900">Impact</h2>
                </div>
                <p className="whitespace-pre-line text-base leading-relaxed text-stone-700">{project.impact}</p>
              </section>
            )}

            {project.impactStats && project.impactStats.length > 0 && (
              <section className="mt-6">
                <SectionHeading title="Impact at a glance" />
                {project.isDemo && (
                  <div className="mb-4">
                    <DemoBadge label="Sample figures — pending verification" />
                  </div>
                )}
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {project.impactStats.map((s, i) => (
                    <div key={i} className="rounded-xl border border-stone-200 bg-white p-4 shadow-card">
                      <dd className="font-display text-2xl font-semibold text-brand-800">{s.value}</dd>
                      <dt className="mt-1 text-sm font-medium text-stone-700">{s.label}</dt>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {project.images && project.images.length > 1 && (
              <section className="mt-10">
                <SectionHeading title="Project gallery" />
                <div className="grid gap-4 sm:grid-cols-2">
                  {project.images.map((img) => (
                    <figure key={img.id}>
                      <ImageWithFallback
                        src={img.url}
                        alt={img.alt || project.title}
                        className="aspect-[4/3] w-full rounded-xl object-cover"
                      />
                      {img.caption && (
                        <figcaption className="mt-2 text-xs text-stone-500">{img.caption}</figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            <div className="mt-10">
              <Link to="/projects" className={buttonCls("secondary", "md")}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to all projects
              </Link>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
                Project details
              </h2>
              <dl className="mt-4 space-y-4">
                {meta.map((m) => (
                  <div key={m.label} className="flex gap-3">
                    <m.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <dt className="text-xs font-medium text-stone-500">{m.label}</dt>
                      <dd className="text-sm font-medium text-stone-800">{m.value || "—"}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <div className="mb-3 flex items-center gap-2">
                <Target className="h-4 w-4 text-brand-600" aria-hidden="true" />
                <h2 className="text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
                  Sustainable Development Goals
                </h2>
              </div>
              <div className="flex flex-col gap-2">
                {project.sdgs.map((sdg) => (
                  <Link
                    key={sdg.slug}
                    to={`/goals/${sdg.slug}`}
                    className="flex items-center gap-2.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-brand-200 hover:bg-brand-50"
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                      style={{ backgroundColor: sdg.color }}
                      aria-hidden="true"
                    >
                      {sdg.number}
                    </span>
                    <span className="leading-snug">{sdg.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            {project.isDemo && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                <strong>Demonstration record.</strong> This project entry is sample content included
                to illustrate the portal. It does not represent a verified university project and
                will be replaced by the SDG Office.
              </p>
            )}
          </aside>
        </div>
      </article>
    </>
  );
}
