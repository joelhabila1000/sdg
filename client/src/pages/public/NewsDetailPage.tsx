import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { NewsArticle } from "../../lib/types";
import { formatDate, splitParagraphs } from "../../lib/format";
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
import { SdgChipList } from "../../components/SdgBits";

export function NewsDetailPage() {
  const { slug = "" } = useParams();
  const { data: article, loading, error, reload } = useAsync(
    () =>
      api<NewsArticle>(`/api/public/news/${encodeURIComponent(slug)}`).catch((err) => {
        throw new Error(errorMessage(err));
      }),
    [slug]
  );

  usePageMeta({
    title: article?.title ?? "News article",
    description: article?.excerpt,
    image: article?.imageUrl,
    type: "article",
  });

  if (loading) return <LoadingBlock label="Loading article…" />;
  if (error || !article) {
    return (
      <div className="container-page py-12">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "News", to: "/news" }, { label: "Article" }]} />
        <ErrorState message={error ?? "News article not found."} onRetry={reload} />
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
              { label: "News", to: "/news" },
              { label: article.title },
            ]}
          />
        </div>
      </div>

      <article className="container-page max-w-3xl py-10 sm:py-14">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-stone-500">
          {article.category && (
            <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold tracking-wide text-brand-800 uppercase">
              {article.category}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(article.publishedAt)}
          </span>
          {article.isDemo && <DemoBadge label="Sample article" />}
        </div>

        <h1 className="font-display text-3xl leading-tight font-semibold text-stone-900 sm:text-4xl">
          {article.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-stone-600">{article.excerpt}</p>

        {article.imageUrl && (
          <ImageWithFallback
            src={article.imageUrl}
            alt={article.title}
            eager
            className="mt-7 aspect-[16/9] w-full rounded-2xl object-cover shadow-card"
          />
        )}

        <div className="mt-8 space-y-4 text-base leading-relaxed text-stone-700">
          {splitParagraphs(article.content).map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>

        {article.sdgs.length > 0 && (
          <div className="mt-9 border-t border-stone-200 pt-6">
            <p className="mb-2 text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
              Related Sustainable Development Goals
            </p>
            <SdgChipList sdgs={article.sdgs} max={5} />
          </div>
        )}

        <div className="mt-9">
          <Link to="/news" className={buttonCls("secondary", "md")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to news
          </Link>
        </div>

        {article.isDemo && (
          <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <strong>Demonstration article.</strong> This news item is sample content illustrating
            the portal. It does not represent verified university news and will be replaced by the
            SDG Office.
          </p>
        )}
      </article>
    </>
  );
}
