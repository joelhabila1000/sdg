import { useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { api, apiPage, buildQuery, errorMessage } from "../../lib/api";
import type { Subscriber } from "../../lib/types";
import { formatDate } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useToast } from "../../contexts/toastContext";
import { AdminPageHeader } from "../../components/admin/ui";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  Pagination,
  buttonCls,
  inputCls,
} from "../../components/ui";

export function AdminSubscribersPage() {
  usePageMeta({ title: "Newsletter subscribers", noindex: true });
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [active, setActive] = useState("");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);

  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<Subscriber>(
        `/api/admin/subscribers${buildQuery({ page, limit: 20, active, search: debounced })}`
      ),
    [page, active, debounced]
  );

  async function toggle(sub: Subscriber) {
    try {
      await api(`/api/admin/subscribers/${sub.id}`, {
        method: "PATCH",
        body: { isActive: !sub.isActive },
      });
      toast.success(sub.isActive ? "Subscriber deactivated." : "Subscriber reactivated.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function remove(sub: Subscriber) {
    if (!window.confirm(`Permanently delete ${sub.email} from the newsletter list?`)) return;
    try {
      await api(`/api/admin/subscribers/${sub.id}`, { method: "DELETE" });
      toast.success("Subscriber deleted.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Newsletter subscribers"
        description="People who subscribed to SDG updates through the website. Handle their data in line with applicable data-protection requirements."
      />

      <div className="mb-5 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-card sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="sub-search" className="sr-only">
            Search subscribers
          </label>
          <input
            id="sub-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search email or name…"
            className={inputCls}
          />
        </div>
        <div className="flex gap-1.5">
          {[
            { value: "", label: "All" },
            { value: "true", label: "Active" },
            { value: "false", label: "Inactive" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setActive(tab.value);
                setPage(1);
              }}
              className={active === tab.value ? buttonCls("primary", "sm") : buttonCls("secondary", "sm")}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingBlock label="Loading subscribers…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && (
        <>
          {data.data.length === 0 ? (
            <EmptyState
              title="No subscribers found"
              message="Newsletter sign-ups from the website will appear here."
              icon={<Bell className="h-6 w-6" aria-hidden="true" />}
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-card">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs tracking-wide text-stone-500 uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Email</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Name</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Subscribed</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.data.map((sub) => (
                    <tr key={sub.id} className="hover:bg-stone-50/60">
                      <td className="px-4 py-3 font-medium text-stone-800">{sub.email}</td>
                      <td className="px-4 py-3 text-stone-600">{sub.name || "—"}</td>
                      <td className="px-4 py-3 text-xs text-stone-500">{formatDate(sub.subscribedAt)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            sub.isActive
                              ? "border-brand-200 bg-brand-50 text-brand-800"
                              : "border-stone-300 bg-stone-100 text-stone-600"
                          }`}
                        >
                          {sub.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => toggle(sub)} className={buttonCls("secondary", "sm")}>
                            {sub.isActive ? "Deactivate" : "Reactivate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(sub)}
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700"
                            aria-label={`Delete ${sub.email}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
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
