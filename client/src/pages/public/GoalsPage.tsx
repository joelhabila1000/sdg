import { api } from "../../lib/api";
import type { Sdg } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import { ErrorState, LoadingBlock, SectionHeading } from "../../components/ui";
import { SdgGoalCard } from "../../components/SdgBits";

export function GoalsPage() {
  usePageMeta({
    title: "The 17 Sustainable Development Goals",
    description:
      "Explore all 17 United Nations Sustainable Development Goals and Ajayi Crowther University's contribution to each goal through projects, research, news and events.",
  });

  const { data: sdgs, loading, error, reload } = useAsync(() => api<Sdg[]>("/api/public/sdgs"), []);

  return (
    <>
      <PageBanner
        eyebrow="2030 Agenda"
        title="The 17 Sustainable Development Goals"
        subtitle="The Sustainable Development Goals are a universal call to action to end poverty, protect the planet and ensure that all people enjoy peace and prosperity by 2030."
      />

      <section className="py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="Explore the goals"
            title="Every goal. Every contribution."
            description="Select a goal to see ACU's stated contribution, related projects, research publications, news and events."
          />

          {loading && <LoadingBlock label="Loading the goals…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {sdgs && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sdgs.map((sdg) => (
                <SdgGoalCard
                  key={sdg.id}
                  sdg={sdg}
                  projectCount={sdg._count?.projects ?? 0}
                  publicationCount={sdg._count?.publications ?? 0}
                  newsCount={sdg._count?.news ?? 0}
                  eventCount={sdg._count?.events ?? 0}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
