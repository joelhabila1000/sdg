import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError, errorMessage } from "../../lib/api";
import type { NewsArticle, Sdg } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Checkbox, Field, SdgSelector, UploadField } from "../../components/admin/ui";
import { BackToList, FormError, WorkflowFooter } from "../../components/admin/formUtils";
import { LoadingBlock, buttonCls, inputCls } from "../../components/ui";

interface FormState {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  featured: boolean;
  isDemo: boolean;
  status: string;
  sdgIds: string[];
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  category: "",
  excerpt: "",
  content: "",
  imageUrl: "",
  featured: false,
  isDemo: false,
  status: "DRAFT",
  sdgIds: [],
};

export function NewsFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta({ title: isEdit ? "Edit article" : "New article", noindex: true });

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
    api<NewsArticle>(`/api/admin/news/${id}`)
      .then((n) => {
        if (cancelled) return;
        setForm({
          title: n.title,
          slug: n.slug,
          category: n.category ?? "",
          excerpt: n.excerpt,
          content: n.content,
          imageUrl: n.imageUrl ?? "",
          featured: n.featured,
          isDemo: n.isDemo,
          status: n.status,
          sdgIds: n.sdgs.map((s) => s.id),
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
        slug: form.slug || undefined,
        category: form.category || null,
        excerpt: form.excerpt,
        content: form.content,
        imageUrl: form.imageUrl || null,
        featured: form.featured,
        isDemo: form.isDemo,
        status: statusOverride ?? form.status,
        sdgIds: form.sdgIds,
      };

      if (isEdit) {
        await api(`/api/admin/news/${id}`, { method: "PATCH", body: payload });
        toast.success("Article updated.");
      } else {
        await api("/api/admin/news", { method: "POST", body: payload });
        toast.success("Article created.");
      }
      navigate("/admin/news");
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

  if (loading) return <LoadingBlock label="Loading article…" />;

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? "Edit article" : "New article"}
        description={
          isEdit ? "Update this news article." : "Publish a news story or announcement to the portal."
        }
        actions={<BackToList to="/admin/news" label="Back to news" />}
      />

      <FormError message={error} details={details} />

      <div className="space-y-6">
        <AdminCard title="Article content">
          <div className="grid gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Title" htmlFor="news-title" required>
                <input
                  id="news-title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="URL slug" htmlFor="news-slug" hint="Leave blank to generate from the title.">
                <input
                  id="news-slug"
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Category" htmlFor="news-category" hint="e.g. Announcement, Research, Outreach.">
              <input
                id="news-category"
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Excerpt" htmlFor="news-excerpt" required hint="Short summary shown on cards and search results.">
              <textarea
                id="news-excerpt"
                rows={2}
                value={form.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Article body" htmlFor="news-content" required hint="Separate paragraphs with a blank line.">
              <textarea
                id="news-content"
                rows={12}
                value={form.content}
                onChange={(e) => set("content", e.target.value)}
                className={inputCls}
              />
            </Field>
            <UploadField
              label="Featured image"
              kind="image"
              value={form.imageUrl}
              onChange={(url) => set("imageUrl", url)}
              hint="JPG, PNG or WebP up to 5 MB, or paste a URL/path."
            />
          </div>
        </AdminCard>

        <AdminCard title="Sustainable Development Goals">
          <SdgSelector sdgs={availableSdgs} selected={form.sdgIds} onChange={(ids) => set("sdgIds", ids)} />
        </AdminCard>

        <AdminCard title="Visibility">
          <div className="grid gap-4 sm:grid-cols-2">
            <Checkbox
              id="news-featured"
              label="Feature on the homepage"
              checked={form.featured}
              onChange={(v) => set("featured", v)}
            />
            <Checkbox
              id="news-demo"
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
        saveLabel={isEdit ? "Save changes" : "Create article"}
      />

      <div className="pt-4">
        <button type="button" onClick={() => navigate("/admin/news")} className={buttonCls("ghost", "sm")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
