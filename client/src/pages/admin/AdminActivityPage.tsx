import { useState } from "react";
import { ScrollText } from "lucide-react";
import { api, apiPage, buildQuery } from "../../lib/api";
import type { ActivityLogRow } from "../../lib/types";
import { formatDateTime } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { AdminPageHeader } from "../../components/admin/ui";
import { EmptyState, ErrorState, LoadingBlock, Pagination, inputCls } from "../../components/ui";

export function AdminActivityPage() {
  usePageMeta({ title: "Activity log", noindex: true });
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);

  const { data: meta } = useAsync(() => api<{ entities: string[] }>("/api/admin/activity-logs/meta"), []);
  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<ActivityLogRow>(
        `/api/admin/activity-logs${buildQuery({ page, limit: 25, entity, search: debounced })}`
      ),
    [page, entity, debounced]
  );

  return (
    <div>
      <AdminPageHeader
        title="Activity log"
        description="A chronological audit trail of sign-ins, content changes, approvals, uploads and administrative actions."
      />

      <div className="mb-5 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-card sm:grid-cols-[1fr_14rem]">
        <div>
          <label htmlFor="log-search" className="sr-only">
            Search activity
          </label>
          <input
            id="log-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by action or email…"
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="log-entity" className="sr-only">
            Filter by entity
          </label>
          <select
            id="log-entity"
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value);
              setPage(1);
            }}
            className={inputCls}
          >
            <option value="">All entity types</option>
            {(meta?.entities ?? []).map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <LoadingBlock label="Loading activity log…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && (
        <>
          {data.data.length === 0 ? (
            <EmptyState
              title="No activity found"
              message="Administrative actions will be recorded here."
              icon={<ScrollText className="h-6 w-6" aria-hidden="true" />}
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-card">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs tracking-wide text-stone-500 uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Time</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Actor</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Action</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Entity</th>
                    <th scope="col" className="px-4 py-3 font-semibold">IP</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.data.map((log) => (
                    <tr key={log.id} className="align-top hover:bg-stone-50/60">
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-stone-500">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-stone-800">{log.user?.name ?? "—"}</p>
                        <p className="text-xs text-stone-500">{log.actorEmail ?? log.user?.email ?? ""}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-800">{log.action}</td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {log.entity}
                        {log.entityId && (
                          <span className="block truncate font-mono text-[10px] text-stone-400">
                            {log.entityId}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-500">{log.ip ?? "—"}</td>
                      <td className="max-w-[16rem] px-4 py-3">
                        {log.details ? (
                          <code
                            className="block truncate text-[11px] text-stone-500"
                            title={JSON.stringify(log.details, null, 2)}
                          >
                            {JSON.stringify(log.details)}
                          </code>
                        ) : (
                          <span className="text-xs text-stone-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
