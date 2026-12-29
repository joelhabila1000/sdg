import { useEffect } from "react";
import { useSite } from "../contexts/SiteContext";

export interface PageMeta {
  title?: string;
  description?: string;
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
}

function setMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function toAbsolute(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** Sets document title, description and social metadata for the current page. */
export function usePageMeta(meta: PageMeta): void {
  const { settings } = useSite();

  useEffect(() => {
    const seo = settings?.seo;
    const defaultTitle = seo?.defaultTitle || "Ajayi Crowther University SDG Portal";
    const template = seo?.titleTemplate || "%s | ACU SDG Portal";
    const fullTitle = meta.title ? template.replace("%s", meta.title) : defaultTitle;
    document.title = fullTitle;

    const description = meta.description || seo?.description || "";
    if (description) setMeta("name", "description", description);
    if (seo?.keywords) setMeta("name", "keywords", seo.keywords);

    setMeta("property", "og:title", fullTitle);
    if (description) setMeta("property", "og:description", description);
    setMeta("property", "og:type", meta.type ?? "website");
    setMeta("property", "og:url", window.location.href);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", fullTitle);
    if (description) setMeta("name", "twitter:description", description);

    const ogImage = toAbsolute(meta.image ?? seo?.ogImage ?? null);
    if (ogImage) {
      setMeta("property", "og:image", ogImage);
      setMeta("name", "twitter:image", ogImage);
    }

    setMeta("name", "robots", meta.noindex ? "noindex, nofollow" : "index, follow");

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${window.location.origin}${window.location.pathname}`);
  }, [meta.title, meta.description, meta.image, meta.type, meta.noindex, settings]);
}
