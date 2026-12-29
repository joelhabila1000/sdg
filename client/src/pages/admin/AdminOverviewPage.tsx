import { Link } from "react-router-dom";
import {
  CalendarDays,
  FileText,
  FolderKanban,
  Handshake,
  Images,
  Mail,
  Newspaper,
  Timer,
} from "lucide-react";
import { api } from "../../lib/api";
import type { ContentStatus, OverviewData } from "../../lib/types";
import { relativeTime, statusLabel } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { AdminCard, AdminPageHeader } from "../../components/admin/ui";
import { ErrorState, LoadingBlock, StatusPill, buttonCls } from "../../components/ui";

const STATUS_ORDER: ContentStatus[] = ["PUBLISHED", "DRAFT", "PENDING_REVIEW", "REJECTED", "ARCHIVED"];

const SECTIONS: {
  key: keyof OverviewData["byStatus"];
  label: string;
  icon: typeof FolderKanban;
  href: string;
}[] = [
  { key: "projects", label: "Projects", icon: FolderKanban, href: "/admin/projects" },
  { key: "publications", label: "Publications", icon: FileText, href: "/admin/publications" },
  { key: "news", label: "News", icon: Newspaper, href: "/admin/news" },
  { key: "events", label: "Events", icon: CalendarDays, href: "/admin/events" },
  { key: "partnerships", label: "Partnerships", icon: Handshake, href: "/admin/partnerships" },
  { key: "galleries", label: "Galleries", icon: Images, href: "/admin/galleries" },
];

export function AdminOverviewPage() {
  usePageMeta({ title: "Dashboard", noindex: true });
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api<OverviewData>("/api/admin/overview"), []);
  const isAdminRole = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const visibleSections = isAdminRole ? SECTIONS : SECTIONS.filter((s) => s.key !== "partnerships" && s.key !== "galleries");

  if (loading) return <LoadingBlock label="Loading dashboard…" />;
  if (error || !data) return <ErrorState message={error ?? "Unable to load dashboard."} onRetry={reload} />;

  const { totals, byStatus, recentActivity, recentMessages } = data;

  const cards = [
    { label: "Projects", value: totals.projects, icon: FolderKanban },
    { label: "Publications", value: totals.publications, icon: FileText },
    { label: "News articles", value: totals.news, icon: Newspaper },
    { label: "Events", value: totals.events, icon: CalendarDays },
    ...(isAdminRole
      ? [
          { label: "Partnerships", value: totals.partnerships, icon: Handshake },
          { label: "Galleries", value: totals.galleries, icon: Images },
        ]
      : []),
  ];

  return (
    <div>
      <AdminPageHeader
        title="Dashboard overview"
        description={`Welcome back, ${user?.name ?? "there"}. Here is an overview of the ACU SDG portal content, moderation queue and recent activity.`}
        actions={
          <Link to="/admin/projects/new" className={buttonCls("primary", "md")}>
            New project
          </Link>
        }
      />

      {/* Headline metrics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-amber-800 uppercase">Pending review</span>
            <Timer className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-3xl font-semibold text-amber-900">{totals.pendingReview}</p>
          <p className="mt-1 text-xs text-amber-800/80">Items awaiting administrator approval</p>
        </div>

        {isAdminRole && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Unread messages</span>
                <Mail className="h-4 w-4 text-brand-600" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-stone-900">{totals.unreadMessages}</p>
              <Link to="/admin/messages" className="mt-1 inline-block text-xs font-medium text-brand-700 hover:underline">
                Open inbox
              </Link>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <span className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                Active subscribers
              </span>
              <p className="mt-2 font-display text-3xl font-semibold text-stone-900">{totals.subscribers}</p>
              <Link to="/admin/subscribers" className="mt-1 inline-block text-xs font-medium text-brand-700 hover:underline">
                View subscribers
              </Link>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-card">
              <span className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Portal users</span>
              <p className="mt-2 font-display text-3xl font-semibold text-stone-900">{totals.users}</p>
              <p className="mt-1 text-xs text-stone-500">
                {user?.role === "SUPER_ADMIN" ? (
                  <Link to="/admin/users" className="font-medium text-brand-700 hover:underline">
                    Manage users
                  </Link>
                ) : (
                  "Managed by the super administrator"
                )}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Content totals */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
            <div className="flex items-center gap-2 text-stone-500">
              <card.icon className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-medium">{card.label}</span>
            </div>
            <p className="mt-2 font-display text-2xl font-semibold text-stone-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Status breakdown */}
        <div className="xl:col-span-2">
          <AdminCard title="Content by status" description="Counts across each content type, scoped to your access.">
            <div className="space-y-4">
              {visibleSections.map((section) => (
                <div key={section.key} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <section.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-stone-800">{section.label}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {STATUS_ORDER.map((st) => {
                      const count = byStatus[section.key][st] ?? 0;
                      if (count === 0 && st !== "PUBLISHED") return null;
                      return (
                        <span key={st} className="inline-flex items-center gap-1">
                          <StatusPill status={st} />
                          <span className="text-sm font-semibold text-stone-700">{count}</span>
                        </span>
                      );
                    })}
                    <Link to={section.href} className={buttonCls("ghost", "sm", "ml-1 !px-2 !py-1")}>
                      Manage
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>

        {/* Recent activity */}
        <div className="space-y-6">
          <AdminCard title="Recent activity" description="Audit log of administrative actions.">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-stone-500">No activity recorded yet.</p>
            ) : (
              <ul className="space-y-3.5">
                {recentActivity.slice(0, 8).map((log) => (
                  <li key={log.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-stone-800">
                        {log.action}{" "}
                        <span className="font-normal text-stone-500">({log.entity})</span>
                      </p>
                      <p className="text-xs text-stone-500">
                        {log.user?.name ?? log.actorEmail ?? "System"} · {relativeTime(log.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {(user?.role === "SUPER_ADMIN" || user?.role === "ADMIN") && (
              <Link to="/admin/activity" className={buttonCls("secondary", "sm", "mt-4 w-full")}>
                View full activity log
              </Link>
            )}
          </AdminCard>

          {isAdminRole && (
            <AdminCard title="Latest messages" description="Recent contact form submissions.">
              {recentMessages.length === 0 ? (
                <p className="text-sm text-stone-500">No messages yet.</p>
              ) : (
                <ul className="space-y-3">
                  {recentMessages.map((m) => (
                    <li key={m.id} className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-stone-800">{m.subject}</p>
                        <StatusPill status={m.status} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-stone-500">
                        {m.name} · {m.email} · {relativeTime(m.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/admin/messages" className={buttonCls("secondary", "sm", "mt-4 w-full")}>
                Open messages
              </Link>
            </AdminCard>
          )}
        </div>
      </div>

      {/* status labels helper for screen readers */}
      <span className="sr-only">{STATUS_ORDER.map((s) => statusLabel(s)).join(", ")}</span>
    </div>
  );
}
