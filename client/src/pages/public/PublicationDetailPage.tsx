import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Download, FileText, Users } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { Publication } from "../../lib/types";
import { formatDate } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { Breadcrumbs, DemoBadge, ErrorState, LoadingBlock, buttonCls } from "../../components/ui";
import { SdgChipList } from "../../components/SdgBits";

export function PublicationDetailPage() {
  const { id = "" } = useParams();
  const { data: publication, loading, error, reload } = useAsync(
    () =>
      api<Publication>(`/api/public/publications/${encodeURIComponent(id)}`).catch((err) => {
        throw new Error(errorMessage(err));
      }),
    [id]
  );

  usePageMeta({
    title: publication?.title ?? "Publication",
    description: publication?.abstract?.slice(0, 160),
    type: "article",
  });

  if (loading) return <LoadingBlock label="Loading publication…" />;
  if (error || !publication) {
    return (
      <div className="container-page py-12">
        <Breadcrumbs
          items={[{ label: "Home", to: "/" }, { label: "Research", to: "/research" }, { label: "Publication" }]}
        />
        <ErrorState message={error ?? "Publication not found."} onRetry={reload} />
      </div>
    );
  }

  return (
    <>
      <div className="border-b border-stone-200 bg-stone-50">
        <div className="container-page py-4">
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Research", to: "/research" },
              { label: "Publication" },
            ]}
          />
        </div>
      </div>

      <article className="container-page max-w-4xl py-10 sm:py-14">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Research publication
          </span>
          {publication.isDemo && <DemoBadge label="Sample publication record" />}
        </div>

        <h1 className="font-display text-3xl leading-tight font-semibold text-stone-900 sm:text-4xl">
          {publication.title}
        </h1>

        <div className="mt-5 space-y-2.5 text-sm text-stone-600">
          <p className="flex items-start gap-2">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <span>
              {publication.authors.map((a, i) => (
                <span key={i}>
                  <span className="font-medium text-stone-800">{a.name}</span>
                  {a.affiliation ? <span className="text-stone-500"> — {a.affiliation}</span> : null}
                  {i < publication.authors.length - 1 ? "; " : ""}
                </span>
              ))}
            </span>
          </p>
          {(publication.journal || publication.publicationDate) && (
            <p className="flex items-start gap-2">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
              <span>
                {publication.journal && <span className="font-medium text-stone-800">{publication.journal}</span>}
                {publication.journal && publication.publicationDate ? " · " : ""}
                {formatDate(publication.publicationDate)}
                {publication.doi ? ` · DOI: ${publication.doi}` : ""}
              </span>
            </p>
          )}
        </div>

        {publication.sdgs.length > 0 && (
          <div className="mt-5">
            <SdgChipList sdgs={publication.sdgs} max={5} />
          </div>
        )}

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
          <h2 className="mb-3 text-xl font-semibold text-stone-900">Abstract</h2>
          <p className="whitespace-pre-line text-base leading-relaxed text-stone-700">{publication.abstract}</p>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {publication.pdfUrl && (
            <a
              href={publication.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonCls("primary", "md")}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </a>
          )}
          <Link to="/research" className={buttonCls("secondary", "md")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to research repository
          </Link>
        </div>

        {publication.isDemo && (
          <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <strong>Demonstration record.</strong> This publication entry and any attached sample
            PDF are illustrative content included to demonstrate the repository. They do not
            represent verified research output and must be replaced by the SDG Office.
          </p>
        )}
      </article>
    </>
  );
}
