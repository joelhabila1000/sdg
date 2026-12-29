import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { api, ApiError, errorMessage } from "../../lib/api";
import type { Publication, PublicationAuthor, Sdg } from "../../lib/types";
import { toDateInput } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Checkbox, Field, SdgSelector, UploadField } from "../../components/admin/ui";
import { BackToList, FormError, WorkflowFooter } from "../../components/admin/formUtils";
import { LoadingBlock, buttonCls, inputCls } from "../../components/ui";

interface FormState {
  title: string;
  abstract: string;
  journal: string;
  publicationDate: string;
  pdfUrl: string;
  doi: string;
  featured: boolean;
  isDemo: boolean;
  status: string;
  sdgIds: string[];
  authors: PublicationAuthor[];
}

const EMPTY: FormState = {
  title: "",
  abstract: "",
  journal: "",
  publicationDate: "",
  pdfUrl: "",
  doi: "",
  featured: false,
  isDemo: false,
  status: "DRAFT",
  sdgIds: [],
  authors: [{ name: "", affiliation: "" }],
};

export function PublicationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta({ title: isEdit ? "Edit publication" : "New publication", noindex: true });

  const navigate = useNavigate();
  const toast = useToast();
  const { user, sdgIds } = useAuth();
  const canPublish = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const { data: sdgs } = useAsync(() => api<Sdg[]>("/api/admin/sdgs"), []);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    api<Publication>(`/api/admin/publications/${id}`)
      .then((p) => {
        if (cancelled) return;
        setForm({
          title: p.title,
          abstract: p.abstract,
          journal: p.journal ?? "",
          publicationDate: toDateInput(p.publicationDate),
          pdfUrl: p.pdfUrl ?? "",
          doi: p.doi ?? "",
          featured: p.featured,
          isDemo: p.isDemo,
          status: p.status,
          sdgIds: p.sdgs.map((s) => s.id),
          authors: p.authors.length
            ? p.authors.map((a) => ({ name: a.name, affiliation: a.affiliation ?? "" }))
            : [{ name: "", affiliation: "" }],
        });
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const updateAuthor = (index: number, patch: Partial<PublicationAuthor>) =>
    set(
      "authors",
      form.authors.map((a, i) => (i === index ? { ...a, ...patch } : a))
    );

  const availableSdgs = (sdgs ?? []).filter(
    (s) => user?.role !== "SDG_COORDINATOR" || sdgIds.includes(s.id)
  );

  async function save(statusOverride?: string) {
    setError(null);
    setDetails([]);
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        abstract: form.abstract,
        journal: form.journal || null,
        publicationDate: form.publicationDate || null,
        pdfUrl: form.pdfUrl || null,
        doi: form.doi || null,
        featured: form.featured,
        isDemo: form.isDemo,
        status: statusOverride ?? form.status,
        sdgIds: form.sdgIds,
        authors: form.authors
          .filter((a) => a.name.trim())
          .map((a) => ({ name: a.name.trim(), affiliation: a.affiliation?.trim() || null })),
      };

      if (isEdit) {
        await api(`/api/admin/publications/${id}`, { method: "PATCH", body: payload });
        toast.success("Publication updated.");
      } else {
        await api("/api/admin/publications", { method: "POST", body: payload });
        toast.success("Publication created.");
      }
      navigate("/admin/publications");
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      if (err instanceof ApiError && Array.isArray(err.details)) {
        setDetails(
          (err.details as { path?: string; message?: string }[]).map((d) =>
            d.path ? `${d.path}: ${d.message}` : String(d.message ?? "")
          )
        );
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading publication…" />;

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? "Edit publication" : "New publication"}
        description={
          isEdit
            ? "Update this research record, authors and downloadable document."
            : "Add a research publication to the repository."
        }
        actions={<BackToList to="/admin/publications" label="Back to publications" />}
      />

      <FormError message={error} details={details} />

      <div className="space-y-6">
        <AdminCard title="Publication details">
          <div className="grid gap-5">
            <Field label="Title" htmlFor="pub-title" required>
              <input
                id="pub-title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Abstract" htmlFor="pub-abstract" required>
              <textarea
                id="pub-abstract"
                rows={6}
                value={form.abstract}
                onChange={(e) => set("abstract", e.target.value)}
                className={inputCls}
              />
            </Field>
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Journal / publication source" htmlFor="pub-journal">
                <input
                  id="pub-journal"
                  value={form.journal}
                  onChange={(e) => set("journal", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Publication date" htmlFor="pub-date">
                <input
                  id="pub-date"
                  type="date"
                  value={form.publicationDate}
                  onChange={(e) => set("publicationDate", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="DOI" htmlFor="pub-doi">
                <input
                  id="pub-doi"
                  value={form.doi}
                  onChange={(e) => set("doi", e.target.value)}
                  className={inputCls}
                  placeholder="10.xxxx/xxxxx"
                />
              </Field>
            </div>
            <UploadField
              label="Downloadable PDF"
              kind="pdf"
              value={form.pdfUrl}
              onChange={(url) => set("pdfUrl", url)}
              hint="PDF up to 15 MB, or paste a URL/path."
            />
          </div>
        </AdminCard>

        <AdminCard title="Authors" description="Add authors in the order they should appear.">
          <div className="space-y-2">
            {form.authors.map((author, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  aria-label={`Author ${i + 1} name`}
                  placeholder="Author name"
                  value={author.name}
                  onChange={(e) => updateAuthor(i, { name: e.target.value })}
                  className={inputCls}
                />
                <input
                  aria-label={`Author ${i + 1} affiliation`}
                  placeholder="Affiliation (optional)"
                  value={author.affiliation ?? ""}
                  onChange={(e) => updateAuthor(i, { affiliation: e.target.value })}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => set("authors", form.authors.filter((_, idx) => idx !== i))}
                  disabled={form.authors.length <= 1}
                  className="inline-flex items-center justify-center rounded-lg border border-stone-200 px-2.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                  aria-label={`Remove author ${i + 1}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => set("authors", [...form.authors, { name: "", affiliation: "" }])}
              className={buttonCls("secondary", "sm")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add author
            </button>
          </div>
        </AdminCard>

        <AdminCard title="Sustainable Development Goals">
          <SdgSelector sdgs={availableSdgs} selected={form.sdgIds} onChange={(ids) => set("sdgIds", ids)} />
        </AdminCard>

        <AdminCard title="Visibility">
          <div className="grid gap-4 sm:grid-cols-2">
            <Checkbox
              id="pub-featured"
              label="Feature on the homepage"
              checked={form.featured}
              onChange={(v) => set("featured", v)}
            />
            <Checkbox
              id="pub-demo"
              label="Mark as demonstration content"
              checked={form.isDemo}
              onChange={(v) => set("isDemo", v)}
            />
          </div>
        </AdminCard>
      </div>

      <WorkflowFooter
        canPublish={canPublish}
        status={form.status}
        setStatus={(s) => set("status", s)}
        submitting={submitting}
        onSave={save}
        saveLabel={isEdit ? "Save changes" : "Create publication"}
      />

      <div className="pt-4">
        <button type="button" onClick={() => navigate("/admin/publications")} className={buttonCls("ghost", "sm")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
