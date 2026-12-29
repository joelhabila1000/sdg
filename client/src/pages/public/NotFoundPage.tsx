import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { usePageMeta } from "../../hooks/usePageMeta";
import { buttonCls } from "../../components/ui";

export function NotFoundPage() {
  usePageMeta({ title: "Page not found", noindex: true });

  return (
    <section className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="font-display text-6xl font-semibold text-brand-800">404</p>
      <h1 className="mt-3 text-2xl font-semibold text-stone-900">This page could not be found</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-600">
        The page you are looking for may have been moved, or the address may be incorrect.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className={buttonCls("primary", "md")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to homepage
        </Link>
        <Link to="/goals" className={buttonCls("secondary", "md")}>
          Explore the 17 Goals
        </Link>
      </div>
    </section>
  );
}
