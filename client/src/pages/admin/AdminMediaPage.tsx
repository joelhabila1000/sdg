import { useRef, useState } from "react";
import { Copy, FileText, Trash2, Upload } from "lucide-react";
import { api, apiPage, buildQuery, errorMessage } from "../../lib/api";
import type { MediaItem } from "../../lib/types";
import { formatBytes, formatDate } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader } from "../../components/admin/ui";
import { EmptyState, ErrorState, ImageWithFallback, LoadingBlock, Pagination, Spinner, buttonCls, inputCls, labelCls } from "../../components/ui";

export function AdminMediaPage() {
  usePageMeta({ title: "Media library", noindex: true });
  const toast = useToast();
  const { user } = useAuth();
  const canDelete = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("");
  const [uploadKind, setUploadKind] = useState<"image" | "pdf">("image");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, loading, error, reload } = useAsync(
    () => apiPage<MediaItem>(`/api/admin/media${buildQuery({ page, limit: 24, kind })}`),
    [page, kind]
  );

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      await api<MediaItem>(`/api/admin/media?kind=${uploadKind}`, { method: "POST", body: fd });
      toast.success("File uploaded.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${url}`);
      toast.success("URL copied to clipboard.");
    } catch {
      toast.info(url);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this file permanently? Published content referencing it will lose the file.")) return;
    try {
      await api(`/api/admin/media/${id}`, { method: "DELETE" });
      toast.success("File deleted.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Media library"
        description="Upload images and PDF documents. Files are validated by type and size on the server."
      />

      <div className="mb-6">
        <AdminCard title="Upload a file">
          <div className="grid gap-4 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
            <div>
              <label htmlFor="upload-kind" className={labelCls}>
                File type
              </label>
              <select
                id="upload-kind"
                value={uploadKind}
                onChange={(e) => setUploadKind(e.target.value as "image" | "pdf")}
                className={inputCls}
              >
                <option value="image">Image (JPG, PNG, WebP — max 5 MB)</option>
                <option value="pdf">PDF document (max 15 MB)</option>
              </select>
            </div>
            <div>
              <label htmlFor="upload-file" className={labelCls}>
                Choose file
              </label>
              <input
                ref={fileRef}
                id="upload-file"
                type="file"
                accept={uploadKind === "image" ? "image/jpeg,image/png,image/webp" : "application/pdf"}
                onChange={onUpload}
                className={inputCls}
              />
            </div>
            <div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className={buttonCls("primary", "md", "w-full sm:w-auto")}
              >
                {uploading ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
                {uploading ? "Uploading…" : "Select & upload"}
              </button>
            </div>
          </div>
        </AdminCard>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {[
          { value: "", label: "All files" },
          { value: "IMAGE", label: "Images" },
          { value: "PDF", label: "PDF documents" },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setKind(tab.value);
              setPage(1);
            }}
            className={
              kind === tab.value
                ? buttonCls("primary", "sm")
                : buttonCls("secondary", "sm")
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && <LoadingBlock label="Loading media…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && (
        <>
          {data.data.length === 0 ? (
            <EmptyState title="No files yet" message="Upload images and PDFs to use across the portal." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.data.map((m) => (
                <article key={m.id} className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card">
                  <div className="flex h-40 items-center justify-center bg-stone-100">
                    {m.kind === "IMAGE" ? (
                      <ImageWithFallback src={m.url} alt={m.originalName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-stone-500">
                        <FileText className="h-10 w-10" aria-hidden="true" />
                        <span className="text-xs font-semibold">PDF document</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <p className="truncate text-sm font-semibold text-stone-900" title={m.originalName}>
                      {m.originalName}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {formatBytes(m.size)} · {formatDate(m.createdAt)}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-stone-400">{m.url}</p>
                    <div className="mt-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyUrl(m.url)}
                        className={buttonCls("secondary", "sm", "flex-1")}
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy URL
                      </button>
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonCls("ghost", "sm")}
                      >
                        Open
                      </a>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => remove(m.id)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${m.originalName}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
