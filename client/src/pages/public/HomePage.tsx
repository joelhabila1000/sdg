import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Leaf, Sparkles, Users } from "lucide-react";
import { api } from "../../lib/api";
import type { HomeData } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import {
  DemoBadge,
  EmptyState,
  ErrorState,
  ImageWithFallback,
  LoadingBlock,
  SectionHeading,
  buttonCls,
} from "../../components/ui";
import { SdgTileGrid } from "../../components/SdgBits";
import { EventCard, NewsCard, PartnershipCard, ProjectCard, PublicationCard } from "../../components/cards";
import { NewsletterForm } from "../../components/NewsletterForm";

export function HomePage() {
  usePageMeta({});
  const { data, loading, error, reload } = useAsync(() => api<HomeData>("/api/public/home"), []);

  if (loading) return <LoadingBlock label="Loading the SDG portal…" />;
  if (error || !data) return <ErrorState message={error ?? "Unable to load the portal."} onRetry={reload} />;

  const { settings, sdgs, featuredProjects, latestNews, featuredPublications, upcomingEvents, partnerships } = data;
  const home = settings.homepage;
  const hero = home.hero;
  const counts = Object.fromEntries(
    sdgs.map((s) => [s.slug, { projects: s._count?.projects ?? 0 }])
  );

  return (
    <>
      {/* ───────────────────────────── Hero ───────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-brand-950 text-white">
        <ImageWithFallback
          src={hero.image}
          alt="University students on campus"
          eager
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-950/95 via-brand-950/80 to-brand-900/55"
          aria-hidden="true"
        />
        <div
          className="absolute -right-24 -bottom-24 -z-10 h-96 w-96 rounded-full bg-gold-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-page relative py-24 sm:py-32 lg:py-36">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="max-w-3xl"
          >
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.16em] uppercase backdrop-blur">
              <Leaf className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
              Ajayi Crowther University · SDG Portal
            </p>
            <h1 className="font-display text-4xl leading-[1.1] font-semibold sm:text-5xl lg:text-6xl">
              {hero.headline}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-50/90 sm:text-lg">
              {hero.subheadline}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={hero.ctaPrimary?.to || "/goals"} className={buttonCls("light", "lg")}>
                {hero.ctaPrimary?.label || "Explore the 17 Goals"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to={hero.ctaSecondary?.to || "/projects"} className={buttonCls("outlineLight", "lg")}>
                {hero.ctaSecondary?.label || "Discover Our Projects"}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─────────────────────────── Impact stats ─────────────────────────── */}
      {home.impactStats.length > 0 && (
        <section className="relative z-10 -mt-10">
          <div className="container-page">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
              <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
                {home.impactStats.map((stat, i) => (
                  <div key={`${stat.label}-${i}`} className="text-center lg:text-left">
                    <dd className="font-display text-3xl font-semibold text-brand-800 sm:text-4xl">
                      {stat.value}
                      {stat.suffix || ""}
                      {stat.note && (
                        <span className="ml-1 align-middle text-xs font-sans font-medium text-stone-400">
                          {stat.note}
                        </span>
                      )}
                    </dd>
                    <dt className="mt-1 text-sm font-medium text-stone-600">{stat.label}</dt>
                  </div>
                ))}
              </dl>
              {home.statsDisclaimer && (
                <p className="mt-5 flex items-start gap-2 border-t border-stone-100 pt-4 text-xs leading-relaxed text-stone-500">
                  <DemoBadge className="shrink-0" />
                  <span>{home.statsDisclaimer}</span>
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ─────────────────────────── Introduction ─────────────────────────── */}
      <section className="py-20 sm:py-24">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-600 uppercase">
              {home.intro.eyebrow || "Our Commitment"}
            </p>
            <h2 className="text-3xl font-semibold text-stone-900 sm:text-4xl">
              {home.intro.heading || "Education for a sustainable future"}
            </h2>
            <div className="mt-5 space-y-4 text-base leading-relaxed text-stone-600">
              {(home.intro.body.length
                ? home.intro.body
                : [
                    "Ajayi Crowther University is committed to advancing the United Nations Sustainable Development Goals through teaching, research, community engagement and partnerships.",
                  ]
              ).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/about" className={buttonCls("primary", "md")}>
                About ACU SDGs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/projects" className={buttonCls("secondary", "md")}>
                Our projects
              </Link>
            </div>
            <ul className="mt-9 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Leaf, label: "Sustainability" },
                { icon: Sparkles, label: "Innovation" },
                { icon: Users, label: "Community impact" },
              ].map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2.5 text-sm font-medium text-stone-700">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative grid grid-cols-2 gap-4">
            <ImageWithFallback
              src="/media/demo/graduates.jpg"
              alt="University students together on campus (demonstration image)"
              className="col-span-2 aspect-[16/9] w-full rounded-2xl object-cover object-center shadow-card"
            />
            <ImageWithFallback
              src="/media/demo/sapling.jpg"
              alt="Hands holding a young plant (demonstration image)"
              className="aspect-square w-full rounded-2xl object-cover shadow-card"
            />
            <ImageWithFallback
              src="/media/demo/classroom.jpg"
              alt="Teacher and pupils in a classroom (demonstration image)"
              className="aspect-square w-full rounded-2xl object-cover shadow-card"
            />
            <p className="col-span-2 text-xs text-stone-400">
              Portal images are demonstration photographs and will be replaced with official ACU photography.
            </p>
          </div>
        </div>
      </section>

      {/* ───────────────────────────── 17 Goals ───────────────────────────── */}
      <section className="bg-stone-50 py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="The Global Goals"
            title="The 17 Sustainable Development Goals"
            description="The United Nations 2030 Agenda for Sustainable Development sets out 17 interconnected goals. Explore each goal to see how Ajayi Crowther University contributes through projects, research and engagement."
            action={
              <Link to="/goals" className={buttonCls("secondary", "md")}>
                View all goals
              </Link>
            }
          />
          <SdgTileGrid sdgs={sdgs} counts={counts} />
        </div>
      </section>

      {/* ───────────────────────── Featured projects ───────────────────────── */}
      <section className="py-20 sm:py-24">
        <div className="container-page">
          <SectionHeading
            eyebrow="Projects & Initiatives"
            title="Featured SDG projects"
            description="Demonstration project records illustrating how ACU’s SDG projects will be showcased across teaching, research and community engagement."
            action={
              <Link to="/projects" className={buttonCls("secondary", "md")}>
                All projects
              </Link>
            }
          />
          {featuredProjects.length ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <EmptyState title="No projects published yet" message="Projects approved by the SDG Office will appear here." />
          )}
        </div>
      </section>

      {/* ─────────────────────── News & Research ─────────────────────── */}
      <section className="bg-stone-50 py-20 sm:py-24">
        <div className="container-page space-y-20">
          <div>
            <SectionHeading
              eyebrow="Newsroom"
              title="Latest SDG news & announcements"
              description="University activities, research updates and announcements from the SDG Office."
              action={
                <Link to="/news" className={buttonCls("secondary", "md")}>
                  All news
                </Link>
              }
            />
            {latestNews.length ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <NewsCard article={latestNews[0]} featured />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {latestNews.slice(1, 3).map((n) => (
                    <NewsCard key={n.id} article={n} />
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState title="No news yet" message="The latest SDG news will appear here." />
            )}
          </div>

          <div>
            <SectionHeading
              eyebrow="Research & Publications"
              title="Research highlights"
              description="Selected research and publications linked to the Sustainable Development Goals."
              action={
                <Link to="/research" className={buttonCls("secondary", "md")}>
                  Research repository
                </Link>
              }
            />
            {featuredPublications.length ? (
              <div className="grid gap-6 md:grid-cols-2">
                {featuredPublications.map((p) => (
                  <PublicationCard key={p.id} publication={p} />
                ))}
              </div>
            ) : (
              <EmptyState title="No publications yet" message="Featured research will appear here." />
            )}
          </div>
        </div>
      </section>

      {/* ─────────────────────── Events & Partnerships ─────────────────────── */}
      <section className="py-20 sm:py-24">
        <div className="container-page grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="What's on"
              title="Upcoming events"
              action={
                <Link to="/events" className={buttonCls("secondary", "sm")}>
                  All events
                </Link>
              }
            />
            {upcomingEvents.length ? (
              <div className="space-y-4">
                {upcomingEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No upcoming events"
                message="Upcoming conferences, workshops and outreach activities will be listed here."
                icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
              />
            )}
          </div>

          <div>
            <SectionHeading
              eyebrow="Collaboration"
              title="Strategic partnerships"
              description="ACU collaborates across government, NGOs, research institutions, industry and universities to advance the Global Goals."
              action={
                <Link to="/partnerships" className={buttonCls("secondary", "sm")}>
                  All partners
                </Link>
              }
            />
            {partnerships.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {partnerships.slice(0, 4).map((p) => (
                  <PartnershipCard key={p.id} partnership={p} />
                ))}
              </div>
            ) : (
              <EmptyState title="Partnerships coming soon" message="Verified partnership records will be listed here." />
            )}
          </div>
        </div>
      </section>

      {/* ───────────────────────────── CTA ───────────────────────────── */}
      <section className="pb-20 sm:pb-24">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 px-6 py-12 text-white shadow-card sm:px-12 sm:py-16">
            <div
              className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-gold-400/25 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative max-w-2xl">
              <h2 className="font-display text-3xl font-semibold sm:text-4xl">{home.cta.title}</h2>
              <p className="mt-3 text-base leading-relaxed text-brand-50/90">{home.cta.text}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={home.cta.buttonLink || "/contact"} className={buttonCls("light", "lg")}>
                  {home.cta.buttonLabel || "Get in touch"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/partnerships" className={buttonCls("outlineLight", "lg")}>
                  Explore partnerships
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────────── Newsletter ───────────────────────────── */}
      <section id="newsletter" className="border-t border-brand-100 bg-brand-50/70 py-16">
        <div className="container-page grid items-center gap-8 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-brand-600 uppercase">Newsletter</p>
            <h2 className="text-2xl font-semibold text-stone-900 sm:text-3xl">
              {home.newsletter.heading || "Stay informed"}
            </h2>
            <p className="mt-3 max-w-lg text-base leading-relaxed text-stone-600">
              {home.newsletter.text || "Subscribe to receive SDG news, events and research updates."}
            </p>
          </div>
          <div className="rounded-2xl border border-brand-100 bg-white p-6 shadow-card">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </>
  );
}
