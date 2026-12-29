import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, apiPage, buildQuery, errorMessage } from "../../lib/api";
import type { ContentStatus, Role, Sdg } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminPageHeader } from "./ui";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  Pagination,
  StatusPill,
  buttonCls,
  inputCls,
  labelCls,
} from "../ui";

export interface ListItem {
  id: string;
  status: ContentStatus;
  isDemo: boolean;
  reviewNote?: string | null;
  updatedAt: string;
}

interface Column<T> {
  header: string;
  render: (item: T) => ReactNode;
  className?: string;
}

interface ResourceListProps<T extends ListItem> {
  title: string;
  description: string;
  singular: string;
  apiBase: string;
  workflowResource: string;
  newPath: string;
  editPath: (id: string) => string;
  columns: Column<T>[];
  hasSdgs?: boolean;
  canCreate?: (role: Role) => boolean;
}

/**
 * Generic, role-aware admin table with search, status/SDG filters,
 * pagination and approval-workflow actions.
 */
export function ResourceList<T extends ListItem>({
  title,
  description,
  singular,
  apiBase,
  workflowResource,
  newPath,
  editPath,
  columns,
  hasSdgs = false,
  canCreate = () => true,
}: ResourceListProps<T>) {
  const { user } = useAuth();
  const toast = useToast();
  const canPublish = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [sdg, setSdg] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 350);

  const { data: sdgs } = useAsync(() => api<Sdg[]>("/api/admin/sdgs"), []);
  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<T>(
        `${apiBase}${buildQuery({ page, limit: 10, status, sdg, search: debouncedSearch })}`
      ),
    [page, status, sdg, debouncedSearch]
  );

  async function action(id: string, actionName: "submit" | "approve" | "reject") {
    let body: unknown = undefined;
    if (actionName === "reject") {
      const note = window.prompt("Reason for rejection (shown to the author):");
      if (!note || note.trim().length < 3) return;
      body = { note: note.trim() };
    }
    setBusyId(id);
    try {
      await api(`/api/admin/workflow/${workflowResource}/${id}/${actionName}`, {
        method: "POST",
        body,
      });
      toast.success(
        actionName === "submit"
          ? "Submitted for review."
          : actionName === "approve"
            ? "Approved and published."
            : "Content rejected."
      );
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    if (!window.confirm(`Delete this ${singular}? It will be removed from the website.`)) return;
    setBusyId(id);
    try {
      await api(`${apiBase}/${id}`, { method: "DELETE" });
      toast.success(`${singular} deleted.`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const showCreate = user && canCreate(user.role);

  return (
    <div>
      <AdminPageHeader
        title={title}
        description={description}
        actions={
          showCreate ? (
            <Link to={newPath} className={buttonCls("primary", "md")}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New {singular.toLowerCase()}
            </Link>
          ) : undefined
        }
      />

      <div className="mb-5 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-card sm:grid-cols-[1fr_11rem_14rem]">
        <div>
          <label htmlFor="list-search" className={labelCls}>
            Search
          </label>
          <input
            id="list-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`Search ${title.toLowerCase()}…`}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="list-status" className={labelCls}>
            Status
          </label>
          <select
            id="list-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={inputCls}
          >
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="PUBLISHED">Published</option>
            <option value="REJECTED">Rejected</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
        {hasSdgs && (
          <div>
            <label htmlFor="list-sdg" className={labelCls}>
              SDG
            </label>
            <select
              id="list-sdg"
              value={sdg}
              onChange={(e) => {
                setSdg(e.target.value);
                setPage(1);
              }}
              className={inputCls}
            >
              <option value="">All goals</option>
              {(sdgs ?? []).map((s) => (
                <option key={s.id} value={s.slug}>
                  Goal {s.number}: {s.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading && <LoadingBlock label={`Loading ${title.toLowerCase()}…`} />}
      {error && (
        <div className="mb-5">
          <ErrorState message={error} onRetry={reload} />
        </div>
      )}

      {data && !loading && (
        <>
          {data.data.length === 0 ? (
            <EmptyState
              title={`No ${title.toLowerCase()} found`}
              message="Adjust your filters or create a new item."
              action={
                showCreate ? (
                  <Link to={newPath} className={buttonCls("primary", "sm")}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    New {singular.toLowerCase()}
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-card">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs tracking-wide text-stone-500 uppercase">
                  <tr>
                    {columns.map((c) => (
                      <th key={c.header} scope="col" className={`px-4 py-3 font-semibold ${c.className ?? ""}`}>
                        {c.header}
                      </th>
                    ))}
                    <th scope="col" className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.data.map((item) => {
                    const busy = busyId === item.id;
                    return (
                      <tr key={item.id} className="align-top hover:bg-stone-50/60">
                        {columns.map((c) => (
                          <td key={c.header} className={`px-4 py-3.5 ${c.className ?? ""}`}>
                            {c.render(item)}
                          </td>
                        ))}
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Link
                              to={editPath(item.id)}
                              className={buttonCls("secondary", "sm", "!px-2.5 !py-1.5")}
                            >
                              Edit
                            </Link>

                            {(item.status === "DRAFT" || item.status === "REJECTED") && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => action(item.id, "submit")}
                                className={buttonCls("ghost", "sm", "!px-2.5 !py-1.5")}
                              >
                                Submit
                              </button>
                            )}

                            {canPublish && item.status === "PENDING_REVIEW" && (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => action(item.id, "approve")}
                                  className={buttonCls("primary", "sm", "!px-2.5 !py-1.5")}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => action(item.id, "reject")}
                                  className={buttonCls("danger", "sm", "!px-2.5 !py-1.5")}
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {canPublish && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => remove(item.id)}
                                className="rounded-lg px-2 py-1.5 text-xs font-medium text-stone-500 hover:bg-red-50 hover:text-red-700"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          {item.reviewNote && item.status === "REJECTED" && (
                            <p className="mt-1 text-right text-[11px] text-red-700">Rejected: {item.reviewNote}</p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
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

export function StatusCell({ status }: { status: ContentStatus }) {
  return <StatusPill status={status} />;
}
