import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError, errorMessage } from "../../lib/api";
import type { Partnership } from "../../lib/types";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Checkbox, Field, UploadField } from "../../components/admin/ui";
import { BackToList, FormError, WorkflowFooter } from "../../components/admin/formUtils";
import { LoadingBlock, buttonCls, inputCls } from "../../components/ui";

interface FormState {
  name: string;
  type: string;
  description: string;
  logoUrl: string;
  website: string;
  country: string;
  sortOrder: string;
  isDemo: boolean;
  status: string;
}

const EMPTY: FormState = {
  name: "",
  type: "GOVERNMENT",
  description: "",
  logoUrl: "",
  website: "",
  country: "",
  sortOrder: "0",
  isDemo: false,
  status: "DRAFT",
};

export function PartnershipFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta({ title: isEdit ? "Edit partnership" : "New partnership", noindex: true });

  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const canPublish = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN";

  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    api<Partnership>(`/api/admin/partnerships/${id}`)
      .then((p) => {
        if (cancelled) return;
        setForm({
          name: p.name,
          type: p.type,
          description: p.description,
          logoUrl: p.logoUrl ?? "",
          website: p.website ?? "",
          country: p.country ?? "",
          sortOrder: String(p.sortOrder ?? 0),
          isDemo: p.isDemo,
          status: p.status,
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

  async function save(statusOverride?: string) {
    setError(null);
    setDetails([]);
    setSubmitting(true);
    try {
      const payload = {
        name: form.name,
        type: form.type,
        description: form.description,
        logoUrl: form.logoUrl || null,
        website: form.website || null,
        country: form.country || null,
        sortOrder: Number(form.sortOrder) || 0,
        isDemo: form.isDemo,
        status: statusOverride ?? form.status,
      };

      if (isEdit) {
        await api(`/api/admin/partnerships/${id}`, { method: "PATCH", body: payload });
        toast.success("Partnership updated.");
      } else {
        await api("/api/admin/partnerships", { method: "POST", body: payload });
        toast.success("Partnership created.");
      }
      navigate("/admin/partnerships");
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

  if (loading) return <LoadingBlock label="Loading partnership…" />;

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? "Edit partnership" : "New partnership"}
        description="Record a verified collaboration. Do not publish unverified partnership claims."
        actions={<BackToList to="/admin/partnerships" label="Back to partnerships" />}
      />

      <FormError message={error} details={details} />

      <div className="space-y-6">
        <AdminCard title="Partner details">
          <div className="grid gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Partner name" htmlFor="partner-name" required>
                <input
                  id="partner-name"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Partnership type" htmlFor="partner-type" required>
                <select
                  id="partner-type"
                  value={form.type}
                  onChange={(e) => set("type", e.target.value)}
                  className={inputCls}
                >
                  <option value="GOVERNMENT">Government institution</option>
                  <option value="NGO">NGO / civil society</option>
                  <option value="INTERNATIONAL">International organisation</option>
                  <option value="RESEARCH">Research institution</option>
                  <option value="PRIVATE_SECTOR">Private sector</option>
                  <option value="UNIVERSITY">University</option>
                  <option value="OTHER">Other</option>
                </select>
              </Field>
            </div>
            <Field label="Description" htmlFor="partner-description" required>
              <textarea
                id="partner-description"
                rows={4}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                className={inputCls}
              />
            </Field>
            <UploadField
              label="Partner logo"
              kind="image"
              value={form.logoUrl}
              onChange={(url) => set("logoUrl", url)}
              hint="Optional. JPG, PNG or WebP up to 5 MB, or paste a URL/path."
            />
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Website" htmlFor="partner-website">
                <input
                  id="partner-website"
                  value={form.website}
                  onChange={(e) => set("website", e.target.value)}
                  className={inputCls}
                  placeholder="https://…"
                />
              </Field>
              <Field label="Country / scope" htmlFor="partner-country">
                <input
                  id="partner-country"
                  value={form.country}
                  onChange={(e) => set("country", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Display order" htmlFor="partner-order" hint="Lower numbers appear first.">
                <input
                  id="partner-order"
                  type="number"
                  min={0}
                  max={999}
                  value={form.sortOrder}
                  onChange={(e) => set("sortOrder", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Visibility">
          <Checkbox
            id="partner-demo"
            label="Mark as demonstration content"
            hint="Use only for placeholder entries pending verification."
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
        saveLabel={isEdit ? "Save changes" : "Create partnership"}
      />

      <div className="pt-4">
        <button type="button" onClick={() => navigate("/admin/partnerships")} className={buttonCls("ghost", "sm")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
