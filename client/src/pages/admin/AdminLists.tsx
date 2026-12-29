import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { EventItem, Gallery, NewsArticle, Partnership, Project, Publication, Sdg } from "../../lib/types";
import { formatDate, formatDateRange, partnershipTypeLabel, stageLabel } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { ResourceList, StatusCell } from "../../components/admin/ResourceList";
import { SdgChipList } from "../../components/SdgBits";
import { DemoBadge } from "../../components/ui";

function TitleCell({
  to,
  title,
  sub,
  isDemo,
}: {
  to: string;
  title: string;
  sub?: ReactNode;
  isDemo: boolean;
}) {
  return (
    <div className="min-w-[14rem] max-w-sm">
      <Link to={to} className="font-semibold text-stone-900 hover:text-brand-700">
        {title}
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {isDemo && <DemoBadge />}
      </div>
      {sub && <p className="mt-1 text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

// ─────────────────────────────── Projects ───────────────────────────────

export function AdminProjectsPage() {
  return (
    <ResourceList<Project>
      title="Projects"
      description="Manage university SDG projects and initiatives. Editors and coordinators submit for review; administrators publish."
      singular="Project"
      apiBase="/api/admin/projects"
      workflowResource="projects"
      newPath="/admin/projects/new"
      editPath={(id) => `/admin/projects/${id}/edit`}
      hasSdgs
      columns={[
        {
          header: "Project",
          render: (p) => (
            <TitleCell
              to={`/admin/projects/${p.id}/edit`}
              title={p.title}
              sub={[p.department, p.location].filter(Boolean).join(" · ")}
              isDemo={p.isDemo}
            />
          ),
        },
        { header: "SDGs", render: (p) => <SdgChipList sdgs={p.sdgs} max={1} link={false} showTitle={false} /> },
        { header: "Stage", render: (p) => <span className="text-xs font-medium text-stone-600">{stageLabel(p.stage)}</span> },
        { header: "Status", render: (p) => <StatusCell status={p.status} /> },
        { header: "Updated", render: (p) => <span className="text-xs text-stone-500">{formatDate(p.updatedAt)}</span> },
      ]}
    />
  );
}

// ───────────────────────────── Publications ─────────────────────────────

export function AdminPublicationsPage() {
  return (
    <ResourceList<Publication>
      title="Publications"
      description="Manage the research and publications repository, including authors, abstracts and downloadable PDFs."
      singular="Publication"
      apiBase="/api/admin/publications"
      workflowResource="publications"
      newPath="/admin/publications/new"
      editPath={(id) => `/admin/publications/${id}/edit`}
      hasSdgs
      columns={[
        {
          header: "Publication",
          render: (p) => (
            <TitleCell
              to={`/admin/publications/${p.id}/edit`}
              title={p.title}
              sub={[p.authors.map((a) => a.name).join(", "), p.journal].filter(Boolean).join(" · ")}
              isDemo={p.isDemo}
            />
          ),
        },
        { header: "SDGs", render: (p) => <SdgChipList sdgs={p.sdgs} max={1} link={false} showTitle={false} /> },
        {
          header: "Published",
          render: (p) => <span className="text-xs text-stone-500">{formatDate(p.publicationDate) || "—"}</span>,
        },
        { header: "Status", render: (p) => <StatusCell status={p.status} /> },
        { header: "Updated", render: (p) => <span className="text-xs text-stone-500">{formatDate(p.updatedAt)}</span> },
      ]}
    />
  );
}

// ──────────────────────────────── News ────────────────────────────────

export function AdminNewsPage() {
  return (
    <ResourceList<NewsArticle>
      title="News"
      description="Manage SDG news, announcements and stories."
      singular="Article"
      apiBase="/api/admin/news"
      workflowResource="news"
      newPath="/admin/news/new"
      editPath={(id) => `/admin/news/${id}/edit`}
      hasSdgs
      columns={[
        {
          header: "Article",
          render: (n) => (
            <TitleCell
              to={`/admin/news/${n.id}/edit`}
              title={n.title}
              sub={[n.category, formatDate(n.publishedAt)].filter(Boolean).join(" · ")}
              isDemo={n.isDemo}
            />
          ),
        },
        { header: "SDGs", render: (n) => <SdgChipList sdgs={n.sdgs} max={1} link={false} showTitle={false} /> },
        { header: "Status", render: (n) => <StatusCell status={n.status} /> },
        { header: "Updated", render: (n) => <span className="text-xs text-stone-500">{formatDate(n.updatedAt)}</span> },
      ]}
    />
  );
}

// ─────────────────────────────── Events ───────────────────────────────

export function AdminEventsPage() {
  return (
    <ResourceList<EventItem>
      title="Events"
      description="Manage upcoming and past events — conferences, workshops, symposia and outreach."
      singular="Event"
      apiBase="/api/admin/events"
      workflowResource="events"
      newPath="/admin/events/new"
      editPath={(id) => `/admin/events/${id}/edit`}
      hasSdgs
      columns={[
        {
          header: "Event",
          render: (e) => (
            <TitleCell
              to={`/admin/events/${e.id}/edit`}
              title={e.title}
              sub={[formatDateRange(e.startDate, e.endDate), e.location].filter(Boolean).join(" · ")}
              isDemo={e.isDemo}
            />
          ),
        },
        { header: "SDGs", render: (e) => <SdgChipList sdgs={e.sdgs} max={1} link={false} showTitle={false} /> },
        { header: "Status", render: (e) => <StatusCell status={e.status} /> },
        { header: "Updated", render: (e) => <span className="text-xs text-stone-500">{formatDate(e.updatedAt)}</span> },
      ]}
    />
  );
}

// ───────────────────────────── Partnerships ─────────────────────────────

export function AdminPartnershipsPage() {
  return (
    <ResourceList<Partnership>
      title="Partnerships"
      description="Manage government, NGO, international, research, private-sector and university collaborations."
      singular="Partnership"
      apiBase="/api/admin/partnerships"
      workflowResource="partnerships"
      newPath="/admin/partnerships/new"
      editPath={(id) => `/admin/partnerships/${id}/edit`}
      columns={[
        {
          header: "Partner",
          render: (p) => (
            <TitleCell
              to={`/admin/partnerships/${p.id}/edit`}
              title={p.name}
              sub={[p.country, p.website].filter(Boolean).join(" · ")}
              isDemo={p.isDemo}
            />
          ),
        },
        { header: "Type", render: (p) => <span className="text-xs text-stone-600">{partnershipTypeLabel(p.type)}</span> },
        { header: "Order", render: (p) => <span className="text-xs text-stone-600">{p.sortOrder}</span> },
        { header: "Status", render: (p) => <StatusCell status={p.status} /> },
        { header: "Updated", render: (p) => <span className="text-xs text-stone-500">{formatDate(p.updatedAt)}</span> },
      ]}
    />
  );
}

// ─────────────────────────────── Galleries ───────────────────────────────

export function AdminGalleriesPage() {
  return (
    <ResourceList<Gallery>
      title="Galleries"
      description="Manage photo galleries and image collections for the public gallery page."
      singular="Gallery"
      apiBase="/api/admin/galleries"
      workflowResource="galleries"
      newPath="/admin/galleries/new"
      editPath={(id) => `/admin/galleries/${id}/edit`}
      columns={[
        {
          header: "Gallery",
          render: (g) => (
            <TitleCell
              to={`/admin/galleries/${g.id}/edit`}
              title={g.title}
              sub={g.description}
              isDemo={g.isDemo}
            />
          ),
        },
        {
          header: "Images",
          render: (g) => <span className="text-xs text-stone-600">{g.images.length} image{g.images.length === 1 ? "" : "s"}</span>,
        },
        { header: "Status", render: (g) => <StatusCell status={g.status} /> },
        { header: "Updated", render: (g) => <span className="text-xs text-stone-500">{formatDate(g.updatedAt)}</span> },
      ]}
    />
  );
}

// Shared SDG options hook used by forms
export function useAdminSdgOptions() {
  return useAsync(() => api<Sdg[]>("/api/admin/sdgs"), []);
}
