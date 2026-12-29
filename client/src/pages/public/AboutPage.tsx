import { Link } from "react-router-dom";
import { ArrowRight, Building2, Compass, Eye, Flag, Globe2, HeartHandshake, Lightbulb, ShieldCheck } from "lucide-react";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useSite } from "../../contexts/SiteContext";
import { PageBanner } from "../../components/PageBanner";
import { SectionHeading, buttonCls } from "../../components/ui";

const STRATEGY = [
  {
    step: "01",
    title: "Curriculum & teaching",
    text: "Integrating sustainable development themes into academic programmes and student projects across faculties.",
  },
  {
    step: "02",
    title: "Research & publications",
    text: "Encouraging research that addresses local and global sustainability challenges and disseminating findings openly.",
  },
  {
    step: "03",
    title: "Campus operations",
    text: "Improving energy efficiency, water management, waste reduction and green spaces on campus.",
  },
  {
    step: "04",
    title: "Community engagement",
    text: "Working with host communities through outreach, service learning and collaborative projects.",
  },
  {
    step: "05",
    title: "Partnerships & advocacy",
    text: "Collaborating with government, NGOs, industry, universities and international organisations to scale impact.",
  },
];

const FRAMEWORK = [
  {
    icon: Building2,
    title: "SDG Office",
    text: "Provides coordination, oversight and reporting for the university's sustainable development agenda.",
  },
  {
    icon: Compass,
    title: "SDG Coordinators",
    text: "Coordinate designated goal areas and the projects, publications and activities linked to them.",
  },
  {
    icon: HeartHandshake,
    title: "Faculties & departments",
    text: "Embed the SDGs in teaching, research and community engagement through projects and outreach.",
  },
  {
    icon: Globe2,
    title: "Partners",
    text: "Government, NGOs, research institutions, industry and universities collaborating on shared goals.",
  },
];

export function AboutPage() {
  usePageMeta({
    title: "About ACU SDGs",
    description:
      "Learn about Ajayi Crowther University's commitment to the United Nations Sustainable Development Goals — our vision, mission, implementation strategy and institutional framework.",
  });
  const { settings } = useSite();
  const intro = settings?.homepage.intro;

  return (
    <>
      <PageBanner
        eyebrow="About the initiative"
        title="Ajayi Crowther University and the Sustainable Development Goals"
        subtitle="Education, innovation and community impact in service of the 2030 Agenda for Sustainable Development."
      />

      <section className="py-16 sm:py-20">
        <div className="container-page grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <SectionHeading
              eyebrow="The SDG initiative"
              title="What this portal is about"
            />
            <div className="space-y-4 text-base leading-relaxed text-stone-600">
              <p>
                In 2015, all United Nations Member States adopted the 2030 Agenda for Sustainable
                Development — a shared blueprint for peace and prosperity for people and the planet,
                now and into the future. At its heart are the 17 Sustainable Development Goals
                (SDGs), which are an urgent call for action by all countries in a global partnership.
              </p>
              <p>
                Universities play a unique role in advancing the SDGs through education, research,
                innovation, community engagement and the way they operate their campuses. Ajayi
                Crowther University recognises this responsibility and has established this portal
                as a single point of reference for its SDG-related activities.
              </p>
              <p>
                The portal documents ACU&apos;s projects, research and publications, news, events and
                partnerships across the 17 goals. It is managed by the university&apos;s SDG Office
                and is progressively updated as information is verified and approved for publication.
              </p>
              {intro?.body?.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-700 text-white">
                  <Eye className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-xl font-semibold text-stone-900">Our vision</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-stone-700">
                A university community that models sustainability in its teaching, research and
                operations, and contributes meaningfully to sustainable development in Nigeria and beyond.
              </p>
            </div>
            <div className="rounded-2xl border border-gold-100 bg-gold-50/70 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-500 text-white">
                  <Flag className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-xl font-semibold text-stone-900">Our mission</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-stone-700">
                To advance the Sustainable Development Goals through quality education, impactful
                research, community engagement, responsible campus operations and strategic partnerships.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-stone-50 py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Sustainability commitment"
            title="How the university contributes"
            description="Our commitment spans the full SDG agenda — from people and prosperity to planet, peace and partnerships."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Lightbulb, title: "People", text: "Education, health, inclusion and well-being for students, staff and communities." },
              { icon: Building2, title: "Prosperity", text: "Skills, enterprise and innovation that support decent work and economic growth." },
              { icon: Globe2, title: "Planet", text: "Climate action, clean energy, water stewardship and protection of ecosystems." },
              { icon: ShieldCheck, title: "Peace", text: "Ethical governance, justice, transparency and strong institutions." },
              { icon: HeartHandshake, title: "Partnership", text: "Collaboration across sectors and borders to achieve the Global Goals." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold text-stone-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Implementation strategy"
            title="Five pathways to impact"
            description="A holistic approach that connects academics, campus operations and community engagement to the 17 goals."
          />
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {STRATEGY.map((item) => (
              <li key={item.step} className="relative rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
                <span className="font-display text-3xl font-semibold text-brand-200">{item.step}</span>
                <h3 className="mt-2 text-base font-semibold text-stone-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{item.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-brand-950 py-16 text-white sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Institutional framework"
            title="Who does what"
            description="The portal is governed by clear roles so that SDG content remains accurate, verified and up to date."
            light
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FRAMEWORK.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-brand-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-brand-100/80">{text}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-sm leading-relaxed text-brand-100/75">
            Coordination and leadership details for the SDG Office are being confirmed and will be
            published on this portal. For enquiries in the meantime, please use the{" "}
            <Link to="/contact" className="font-semibold text-white underline underline-offset-4">
              contact page
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container-page flex flex-col items-start justify-between gap-6 rounded-3xl border border-brand-100 bg-brand-50/70 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900">Explore the university&apos;s SDG work</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
              Browse all 17 goals, discover projects and research, or reach out to collaborate with us.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/goals" className={buttonCls("primary", "md")}>
              The 17 Goals
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/contact" className={buttonCls("secondary", "md")}>
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
