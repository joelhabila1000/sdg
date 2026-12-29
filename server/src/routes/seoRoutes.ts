import { Router } from "express";
import { ContentStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { config } from "../config/env";
import { getSetting } from "../services/settings";

export const seoRouter = Router();

async function siteBaseUrl(): Promise<string> {
  const seo = await getSetting("seo");
  const raw = typeof seo.siteUrl === "string" && seo.siteUrl.trim() ? seo.siteUrl.trim() : config.PUBLIC_URL;
  return raw.replace(/\/+$/, "");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

seoRouter.get("/robots.txt", async (_req, res) => {
  const base = await siteBaseUrl();
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");

  res.type("text/plain").set("Cache-Control", "public, max-age=3600").send(body);
});

seoRouter.get("/sitemap.xml", async (_req, res) => {
  const base = await siteBaseUrl();
  const PUBLISHED = { status: ContentStatus.PUBLISHED, deletedAt: null } as const;

  const [sdgs, projects, news, events, publications] = await Promise.all([
    prisma.sdg.findMany({ select: { slug: true, updatedAt: true }, orderBy: { number: "asc" } }),
    prisma.project.findMany({
      where: PUBLISHED,
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.newsArticle.findMany({
      where: PUBLISHED,
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.event.findMany({
      where: PUBLISHED,
      select: { slug: true, updatedAt: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.publication.findMany({
      where: PUBLISHED,
      select: { id: true, updatedAt: true },
      orderBy: { publicationDate: "desc" },
    }),
  ]);

  type Url = { loc: string; lastmod?: Date; changefreq?: string; priority?: string };
  const urls: Url[] = [
    { loc: `${base}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${base}/about`, changefreq: "monthly", priority: "0.7" },
    { loc: `${base}/goals`, changefreq: "monthly", priority: "0.9" },
    { loc: `${base}/projects`, changefreq: "weekly", priority: "0.8" },
    { loc: `${base}/research`, changefreq: "weekly", priority: "0.8" },
    { loc: `${base}/news`, changefreq: "daily", priority: "0.8" },
    { loc: `${base}/events`, changefreq: "weekly", priority: "0.7" },
    { loc: `${base}/partnerships`, changefreq: "monthly", priority: "0.6" },
    { loc: `${base}/gallery`, changefreq: "monthly", priority: "0.5" },
    { loc: `${base}/contact`, changefreq: "yearly", priority: "0.5" },
  ];

  for (const s of sdgs) urls.push({ loc: `${base}/goals/${s.slug}`, lastmod: s.updatedAt, changefreq: "monthly", priority: "0.8" });
  for (const p of projects) urls.push({ loc: `${base}/projects/${p.slug}`, lastmod: p.updatedAt, changefreq: "monthly", priority: "0.7" });
  for (const n of news) urls.push({ loc: `${base}/news/${n.slug}`, lastmod: n.updatedAt, changefreq: "monthly", priority: "0.6" });
  for (const e of events) urls.push({ loc: `${base}/events/${e.slug}`, lastmod: e.updatedAt, changefreq: "monthly", priority: "0.6" });
  for (const p of publications) urls.push({ loc: `${base}/research/${p.id}`, lastmod: p.updatedAt, changefreq: "yearly", priority: "0.6" });

  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((u) => {
        const parts = [`    <loc>${escapeXml(u.loc)}</loc>`];
        if (u.lastmod) parts.push(`    <lastmod>${u.lastmod.toISOString()}</lastmod>`);
        if (u.changefreq) parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
        if (u.priority) parts.push(`    <priority>${u.priority}</priority>`);
        return `  <url>\n${parts.join("\n")}\n  </url>`;
      })
      .join("\n") +
    "\n</urlset>\n";

  res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(body);
});
