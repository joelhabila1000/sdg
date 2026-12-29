import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowUp, ImagePlus, Trash2, Upload } from "lucide-react";
import { api, ApiError, errorMessage } from "../../lib/api";
import type { Gallery, GalleryImage, MediaItem } from "../../lib/types";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Checkbox, Field } from "../../components/admin/ui";
import { BackToList, FormError, WorkflowFooter } from "../../components/admin/formUtils";
import { LoadingBlock, Spinner, buttonCls, inputCls } from "../../components/ui";

interface FormState {
  title: string;
  slug: string;
  description: string;
  isDemo: boolean;
  status: string;
  images: GalleryImage[];
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  description: "",
  isDemo: false,
  status: "DRAFT",
  images: [],
};

export function GalleryFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta({ title: isEdit ? "Edit gallery" : "New gallery", noindex: true });

  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const canPublish = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [newUrl, setNewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    api<Gallery>(`/api/admin/galleries/${id}`)
      .then((g) => {
        if (cancelled) return;
        setForm({
          title: g.title,
          slug: g.slug,
          description: g.description ?? "",
          isDemo: g.isDemo,
          status: g.status,
          images: g.images.map((img) => ({ url: img.url, alt: img.alt ?? "", caption: img.caption ?? "" })),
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

  const updateImage = (index: number, patch: Partial<GalleryImage>) =>
    set(
      "images",
      form.images.map((img, i) => (i === index ? { ...img, ...patch } : img))
    );

  const removeImage = (index: number) =>
    set("images", form.images.filter((_, i) => i !== index));

  const moveImage = (index: number, dir: -1 | 1) => {
    const next = [...form.images];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("images", next);
  };

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const media = await api<MediaItem>("/api/admin/media?kind=image", { method: "POST", body: fd });
      set("images", [...form.images, { url: media.url, alt: "", caption: "" }]);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function addByUrl() {
    const url = newUrl.trim();
    if (!url) return;
    set("images", [...form.images, { url, alt: "", caption: "" }]);
    setNewUrl("");
  }

  async function save(statusOverride?: string) {
    setError(null);
    setDetails([]);
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug || undefined,
        description: form.description || null,
        isDemo: form.isDemo,
        status: statusOverride ?? form.status,
        images: form.images
          .filter((img) => img.url.trim())
          .map((img) => ({
            url: img.url.trim(),
            alt: img.alt?.trim() || null,
            caption: img.caption?.trim() || null,
          })),
      };

      if (isEdit) {
        await api(`/api/admin/galleries/${id}`, { method: "PATCH", body: payload });
        toast.success("Gallery updated.");
      } else {
        await api("/api/admin/galleries", { method: "POST", body: payload });
        toast.success("Gallery created.");
      }
      navigate("/admin/galleries");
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

  if (loading) return <LoadingBlock label="Loading gallery…" />;

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? "Edit gallery" : "New gallery"}
        description="Create a photo gallery with captions and alt text for accessibility."
        actions={<BackToList to="/admin/galleries" label="Back to galleries" />}
      />

      <FormError message={error} details={details} />

      <div className="space-y-6">
        <AdminCard title="Gallery details">
          <div className="grid gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Title" htmlFor="gallery-title" required>
                <input
                  id="gallery-title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="URL slug" htmlFor="gallery-slug" hint="Leave blank to generate from the title.">
                <input
                  id="gallery-slug"
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Description" htmlFor="gallery-description">
              <textarea
                id="gallery-description"
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
        </AdminCard>

        <AdminCard title="Images" description="Upload images or add them by URL. Use the arrows to reorder.">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={onUpload}
              aria-label="Upload gallery image"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className={buttonCls("secondary", "md")}
            >
              {uploading ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
              {uploading ? "Uploading…" : "Upload image"}
            </button>
            <div className="flex flex-1 gap-2">
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="…or paste an image URL/path"
                className={`${inputCls} flex-1`}
              />
              <button type="button" onClick={addByUrl} className={buttonCls("secondary", "md")}>
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Add URL
              </button>
            </div>
          </div>

          {form.images.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
              No images added yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {form.images.map((img, i) => (
                <li key={i} className="flex flex-col gap-3 rounded-xl border border-stone-200 p-3 sm:flex-row">
                  <img
                    src={img.url}
                    alt=""
                    className="h-24 w-full rounded-lg bg-stone-100 object-cover sm:w-36"
                  />
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    <input
                      aria-label={`Image ${i + 1} alt text`}
                      placeholder="Alt text (describe the image)"
                      value={img.alt}
                      onChange={(e) => updateImage(i, { alt: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      aria-label={`Image ${i + 1} caption`}
                      placeholder="Caption (optional)"
                      value={img.caption ?? ""}
                      onChange={(e) => updateImage(i, { caption: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      aria-label={`Image ${i + 1} URL`}
                      value={img.url}
                      onChange={(e) => updateImage(i, { url: e.target.value })}
                      className={`${inputCls} sm:col-span-2`}
                    />
                  </div>
                  <div className="flex shrink-0 flex-row gap-1 sm:flex-col">
                    <button
                      type="button"
                      onClick={() => moveImage(i, -1)}
                      disabled={i === 0}
                      className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 disabled:opacity-40"
                      aria-label={`Move image ${i + 1} up`}
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(i, 1)}
                      disabled={i === form.images.length - 1}
                      className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-50 disabled:opacity-40"
                      aria-label={`Move image ${i + 1} down`}
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="rounded-md border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      aria-label={`Remove image ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard title="Visibility">
          <Checkbox
            id="gallery-demo"
            label="Mark as demonstration content"
            checked={form.isDemo}
            onChange={(v) => set("isDemo", v)}
          />
        </AdminCard>
      </div>

      <WorkflowFooter
        canPublish={canPublish}
        status={form.status}
        setStatus={(s) => set("status", s)}
        submitting={submitting}
        onSave={save}
        saveLabel={isEdit ? "Save changes" : "Create gallery"}
      />

      <div className="pt-4">
        <button type="button" onClick={() => navigate("/admin/galleries")} className={buttonCls("ghost", "sm")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
