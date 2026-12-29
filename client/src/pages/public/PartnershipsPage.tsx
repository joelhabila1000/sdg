import { Handshake } from "lucide-react";
import { api } from "../../lib/api";
import type { Partnership, PartnershipType } from "../../lib/types";
import { partnershipTypeLabel } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import { DemoBadge, EmptyState, ErrorState, LoadingBlock, SectionHeading } from "../../components/ui";
import { PartnershipCard } from "../../components/cards";

const TYPE_ORDER: PartnershipType[] = [
  "GOVERNMENT",
  "NGO",
  "INTERNATIONAL",
  "RESEARCH",
  "PRIVATE_SECTOR",
  "UNIVERSITY",
  "OTHER",
];

export function PartnershipsPage() {
  usePageMeta({
    title: "Partnerships",
    description:
      "Ajayi Crowther University's collaborations with government institutions, NGOs, international organisations, research institutions, private-sector organisations and universities in pursuit of the SDGs.",
  });

  const { data: partnerships, loading, error, reload } = useAsync(
    () => api<Partnership[]>("/api/public/partnerships"),
    []
  );

  const grouped = TYPE_ORDER.map((type) => ({
    type,
    label: partnershipTypeLabel(type),
    items: (partnerships ?? []).filter((p) => p.type === type),
  })).filter((g) => g.items.length > 0);

  const hasDemo = (partnerships ?? []).some((p) => p.isDemo);

  return (
    <>
      <PageBanner
        eyebrow="Collaboration"
        title="Strategic partnerships for the Global Goals"
        subtitle="Achieving the 2030 Agenda requires collaboration across sectors. ACU works with government, NGOs, international organisations, research institutions, industry and universities."
      />

      <section className="py-12 sm:py-16">
        <div className="container-page">
          {hasDemo && (
            <div className="mb-8 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <DemoBadge />
              <span>
                All partnership entries shown below are demonstration placeholders pending
                verification by the SDG Office. No actual partnership is represented.
              </span>
            </div>
          )}

          {loading && <LoadingBlock label="Loading partnerships…" />}
          {error && <ErrorState message={error} onRetry={reload} />}

          {partnerships && !loading && (
            <>
              {grouped.length === 0 ? (
                <EmptyState
                  title="Partnerships coming soon"
                  message="Verified partnership records will be listed here."
                  icon={<Handshake className="h-6 w-6" aria-hidden="true" />}
                />
              ) : (
                <div className="space-y-14">
                  {grouped.map((group) => (
                    <div key={group.type}>
                      <SectionHeading title={group.label} />
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {group.items.map((p) => (
                          <PartnershipCard key={p.id} partnership={p} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
