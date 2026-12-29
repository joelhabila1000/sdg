import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { apiPage } from "../../lib/api";
import type { Gallery, GalleryImage } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import { DemoBadge, EmptyState, ErrorState, ImageWithFallback, LoadingBlock } from "../../components/ui";

interface LightboxState {
  images: GalleryImage[];
  index: number;
  title: string;
}

export function GalleryPage() {
  usePageMeta({
    title: "Photo Gallery",
    description:
      "Photo galleries of Ajayi Crowther University's SDG projects, community outreach, research and campus sustainability activities.",
  });

  const { data, loading, error, reload } = useAsync(
    () => apiPage<Gallery>("/api/public/galleries?limit=50"),
    []
  );
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const close = useCallback(() => setLightbox(null), []);
  const step = useCallback((delta: number) => {
    setLightbox((prev) => {
      if (!prev) return prev;
      const next = (prev.index + delta + prev.images.length) % prev.images.length;
      return { ...prev, index: next };
    });
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, close, step]);

  const galleries = data?.data ?? [];

  return (
    <>
      <PageBanner
        eyebrow="Photo Gallery"
        title="Campus life and community impact in pictures"
        subtitle="Photo galleries showcasing SDG-related activities at Ajayi Crowther University."
      />

      <section className="py-12 sm:py-16">
        <div className="container-page">
          {loading && <LoadingBlock label="Loading galleries…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {data && !loading && (
            <>
              {galleries.length === 0 ? (
                <EmptyState
                  title="No galleries yet"
                  message="Photo galleries published by the SDG Office will appear here."
                  icon={<Images className="h-6 w-6" aria-hidden="true" />}
                />
              ) : (
                <div className="space-y-14">
                  {galleries.map((gallery) => (
                    <section key={gallery.id} aria-labelledby={`gallery-${gallery.id}`}>
                      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <h2
                            id={`gallery-${gallery.id}`}
                            className="text-2xl font-semibold text-stone-900 sm:text-3xl"
                          >
                            {gallery.title}
                          </h2>
                          {gallery.description && (
                            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
                              {gallery.description}
                            </p>
                          )}
                        </div>
                        {gallery.isDemo && <DemoBadge label="Sample gallery" />}
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {gallery.images.map((img, index) => (
                          <button
                            key={img.id ?? `${img.url}-${index}`}
                            type="button"
                            onClick={() =>
                              setLightbox({ images: gallery.images, index, title: gallery.title })
                            }
                            className="group relative overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2"
                            aria-label={`Open image ${index + 1} of ${gallery.images.length} in ${gallery.title}`}
                          >
                            <ImageWithFallback
                              src={img.url}
                              alt={img.alt || gallery.title}
                              className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                            />
                            {img.caption && (
                              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pt-8 pb-2.5 text-left text-xs font-medium text-white">
                                {img.caption}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${lightbox.title} — image viewer`}
            onClick={close}
          >
            <button
              type="button"
              onClick={close}
              className="absolute top-4 right-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
              aria-label="Close image viewer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                step(-1);
              }}
              className="absolute left-3 z-10 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:left-6"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                step(1);
              }}
              className="absolute right-3 z-10 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 sm:right-6"
              aria-label="Next image"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <figure
              className="flex max-h-full max-w-5xl flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={lightbox.images[lightbox.index].url}
                alt={lightbox.images[lightbox.index].alt || lightbox.title}
                className="max-h-[78vh] w-auto rounded-lg object-contain shadow-2xl"
              />
              <figcaption className="mt-4 max-w-2xl text-center text-sm text-white/90">
                {lightbox.images[lightbox.index].caption || lightbox.images[lightbox.index].alt || lightbox.title}
                <span className="mt-1 block text-xs text-white/60">
                  {lightbox.index + 1} / {lightbox.images.length}
                </span>
              </figcaption>
            </figure>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
