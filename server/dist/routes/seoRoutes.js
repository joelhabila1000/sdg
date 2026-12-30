"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seoRouter = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
const settings_1 = require("../services/settings");
exports.seoRouter = (0, express_1.Router)();
async function siteBaseUrl() {
    const seo = await (0, settings_1.getSetting)("seo");
    const raw = typeof seo.siteUrl === "string" && seo.siteUrl.trim() ? seo.siteUrl.trim() : env_1.config.PUBLIC_URL;
    return raw.replace(/\/+$/, "");
}
function escapeXml(value) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}
exports.seoRouter.get("/robots.txt", async (_req, res) => {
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
exports.seoRouter.get("/sitemap.xml", async (_req, res) => {
    const base = await siteBaseUrl();
    const PUBLISHED = { status: client_1.ContentStatus.PUBLISHED, deletedAt: null };
    const [sdgs, projects, news, events, publications] = await Promise.all([
        prisma_1.prisma.sdg.findMany({ select: { slug: true, updatedAt: true }, orderBy: { number: "asc" } }),
        prisma_1.prisma.project.findMany({
            where: PUBLISHED,
            select: { slug: true, updatedAt: true },
            orderBy: { publishedAt: "desc" },
        }),
        prisma_1.prisma.newsArticle.findMany({
            where: PUBLISHED,
            select: { slug: true, updatedAt: true },
            orderBy: { publishedAt: "desc" },
        }),
        prisma_1.prisma.event.findMany({
            where: PUBLISHED,
            select: { slug: true, updatedAt: true },
            orderBy: { startDate: "desc" },
        }),
        prisma_1.prisma.publication.findMany({
            where: PUBLISHED,
            select: { id: true, updatedAt: true },
            orderBy: { publicationDate: "desc" },
        }),
    ]);
    const urls = [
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
    for (const s of sdgs)
        urls.push({ loc: `${base}/goals/${s.slug}`, lastmod: s.updatedAt, changefreq: "monthly", priority: "0.8" });
    for (const p of projects)
        urls.push({ loc: `${base}/projects/${p.slug}`, lastmod: p.updatedAt, changefreq: "monthly", priority: "0.7" });
    for (const n of news)
        urls.push({ loc: `${base}/news/${n.slug}`, lastmod: n.updatedAt, changefreq: "monthly", priority: "0.6" });
    for (const e of events)
        urls.push({ loc: `${base}/events/${e.slug}`, lastmod: e.updatedAt, changefreq: "monthly", priority: "0.6" });
    for (const p of publications)
        urls.push({ loc: `${base}/research/${p.id}`, lastmod: p.updatedAt, changefreq: "yearly", priority: "0.6" });
    const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls
            .map((u) => {
            const parts = [`    <loc>${escapeXml(u.loc)}</loc>`];
            if (u.lastmod)
                parts.push(`    <lastmod>${u.lastmod.toISOString()}</lastmod>`);
            if (u.changefreq)
                parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
            if (u.priority)
                parts.push(`    <priority>${u.priority}</priority>`);
            return `  <url>\n${parts.join("\n")}\n  </url>`;
        })
            .join("\n") +
        "\n</urlset>\n";
    res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(body);
});
//# sourceMappingURL=seoRoutes.js.map