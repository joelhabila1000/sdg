import { useEffect, useState } from "react";
import { Mail, Save, Trash2 } from "lucide-react";
import { api, apiPage, buildQuery, errorMessage } from "../../lib/api";
import type { ContactMessage, MessageStatus } from "../../lib/types";
import { formatDateTime } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Field } from "../../components/admin/ui";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  Pagination,
  StatusPill,
  buttonCls,
  inputCls,
} from "../../components/ui";

const TABS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "NEW", label: "New" },
  { value: "READ", label: "Read" },
  { value: "REPLIED", label: "Replied" },
  { value: "ARCHIVED", label: "Archived" },
];

export function AdminMessagesPage() {
  usePageMeta({ title: "Contact messages", noindex: true });
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<MessageStatus>("NEW");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () =>
      apiPage<ContactMessage>(
        `/api/admin/messages${buildQuery({ page, limit: 12, status, search: debounced })}`
      ),
    [page, status, debounced]
  );

  const selected = data?.data.find((m) => m.id === selectedId) ?? data?.data[0] ?? null;

  useEffect(() => {
    if (selected) {
      setSelectedId(selected.id);
      setDraftStatus(selected.status);
      setAdminNote(selected.adminNote ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  async function saveMessage() {
    if (!selected) return;
    setSaving(true);
    try {
      await api(`/api/admin/messages/${selected.id}`, {
        method: "PATCH",
        body: { status: draftStatus, adminNote: adminNote || null },
      });
      toast.success("Message updated.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function removeMessage(id: string) {
    if (!window.confirm("Delete this message permanently?")) return;
    try {
      await api(`/api/admin/messages/${id}`, { method: "DELETE" });
      toast.success("Message deleted.");
      setSelectedId(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Contact messages"
        description="Submissions from the public contact form. Mark messages as read or replied and keep internal notes."
      />

      <div className="mb-5 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-card sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="msg-search" className="sr-only">
            Search messages
          </label>
          <input
            id="msg-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email or subject…"
            className={inputCls}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={status === tab.value ? buttonCls("primary", "sm") : buttonCls("secondary", "sm")}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingBlock label="Loading messages…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && (
        <>
          {data.data.length === 0 ? (
            <EmptyState
              title="No messages found"
              message="Contact form submissions will appear here."
              icon={<Mail className="h-6 w-6" aria-hidden="true" />}
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
              <div className="space-y-2">
                {data.data.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    className={`block w-full rounded-xl border px-4 py-3 text-left transition ${
                      selected?.id === m.id
                        ? "border-brand-300 bg-brand-50/70"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-stone-900">{m.subject}</p>
                      <StatusPill status={m.status} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-stone-500">
                      {m.name} · {m.email}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-400">{formatDateTime(m.createdAt)}</p>
                  </button>
                ))}
              </div>

              {selected && (
                <AdminCard>
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold text-stone-900">{selected.subject}</h2>
                        <p className="mt-1 text-sm text-stone-600">
                          From <strong>{selected.name}</strong> ({selected.email})
                          {selected.phone ? ` · ${selected.phone}` : ""}
                        </p>
                        <p className="text-xs text-stone-400">{formatDateTime(selected.createdAt)}</p>
                      </div>
                      <StatusPill status={selected.status} />
                    </div>

                    <div className="whitespace-pre-line rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-sm leading-relaxed text-stone-800">
                      {selected.message}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Status" htmlFor="msg-status">
                        <select
                          id="msg-status"
                          value={draftStatus}
                          onChange={(e) => setDraftStatus(e.target.value as MessageStatus)}
                          className={inputCls}
                        >
                          <option value="NEW">New</option>
                          <option value="READ">Read</option>
                          <option value="REPLIED">Replied</option>
                          <option value="ARCHIVED">Archived</option>
                        </select>
                      </Field>
                      <div className="flex items-end">
                        <a
                          href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                          className={buttonCls("secondary", "md", "w-full")}
                        >
                          <Mail className="h-4 w-4" aria-hidden="true" />
                          Reply by email
                        </a>
                      </div>
                    </div>

                    <Field label="Internal note" htmlFor="msg-note" hint="Visible to administrators only.">
                      <textarea
                        id="msg-note"
                        rows={3}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        className={inputCls}
                      />
                    </Field>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
                      <button
                        type="button"
                        onClick={() => removeMessage(selected.id)}
                        className={buttonCls("danger", "sm")}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete message
                      </button>
                      <button
                        type="button"
                        onClick={saveMessage}
                        disabled={saving}
                        className={buttonCls("primary", "md")}
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </div>
                </AdminCard>
              )}
            </div>
          )}
          <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
