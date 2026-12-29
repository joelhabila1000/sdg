import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError, errorMessage } from "../../lib/api";
import type { ImpactStat, Project, Sdg } from "../../lib/types";
import { toDateInput } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Checkbox, Field, ImpactStatsEditor, SdgSelector, UploadField } from "../../components/admin/ui";
import { BackToList, FormError, WorkflowFooter } from "../../components/admin/formUtils";
import { LoadingBlock, buttonCls, inputCls } from "../../components/ui";

interface FormState {
  title: string;
  slug: string;
  summary: string;
  description: string;
  imageUrl: string;
  location: string;
  department: string;
  coordinator: string;
  startDate: string;
  endDate: string;
  stage: string;
  status: string;
  outcomes: string;
  impact: string;
  impactStats: ImpactStat[];
  featured: boolean;
  isDemo: boolean;
  sdgIds: string[];
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  summary: "",
  description: "",
  imageUrl: "",
  location: "",
  department: "",
  coordinator: "",
  startDate: "",
  endDate: "",
  stage: "PLANNED",
  status: "DRAFT",
  outcomes: "",
  impact: "",
  impactStats: [],
  featured: false,
  isDemo: false,
  sdgIds: [],
};

export function ProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta({ title: isEdit ? "Edit project" : "New project", noindex: true });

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
    api<Project>(`/api/admin/projects/${id}`)
      .then((p) => {
        if (cancelled) return;
        setForm({
          title: p.title,
          slug: p.slug,
          summary: p.summary,
          description: p.description,
          imageUrl: p.imageUrl ?? "",
          location: p.location ?? "",
          department: p.department ?? "",
          coordinator: p.coordinator ?? "",
          startDate: toDateInput(p.startDate),
          endDate: toDateInput(p.endDate),
          stage: p.stage,
          status: p.status,
          outcomes: p.outcomes ?? "",
          impact: p.impact ?? "",
          impactStats: p.impactStats ?? [],
          featured: p.featured,
          isDemo: p.isDemo,
          sdgIds: p.sdgs.map((s) => s.id),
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
      const stats = form.impactStats
        .filter((s) => s.label.trim() && s.value.trim())
        .map((s) => ({ label: s.label.trim(), value: s.value.trim(), note: s.note?.trim() || undefined }));

      const payload = {
        title: form.title,
        slug: form.slug || undefined,
        summary: form.summary,
        description: form.description,
        imageUrl: form.imageUrl || null,
        location: form.location || null,
        department: form.department || null,
        coordinator: form.coordinator || null,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        stage: form.stage,
        status: statusOverride ?? form.status,
        outcomes: form.outcomes || null,
        impact: form.impact || null,
        impactStats: stats,
        featured: form.featured,
        isDemo: form.isDemo,
        sdgIds: form.sdgIds,
      };

      if (isEdit) {
        await api(`/api/admin/projects/${id}`, { method: "PATCH", body: payload });
        toast.success("Project updated.");
      } else {
        await api("/api/admin/projects", { method: "POST", body: payload });
        toast.success("Project created.");
      }
      navigate("/admin/projects");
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

  if (loading) return <LoadingBlock label="Loading project…" />;

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? "Edit project" : "New project"}
        description={
          isEdit
            ? "Update this project's details, media and SDG links."
            : "Add a new SDG-linked project or initiative to the portal."
        }
        actions={<BackToList to="/admin/projects" label="Back to projects" />}
      />

      <FormError message={error} details={details} />

      <div className="space-y-6">
        <AdminCard title="Project details">
          <div className="grid gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Title" htmlFor="project-title" required>
                <input
                  id="project-title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className={inputCls}
                  placeholder="Project title"
                />
              </Field>
              <Field label="URL slug" htmlFor="project-slug" hint="Leave blank to generate from the title.">
                <input
                  id="project-slug"
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  className={inputCls}
                  placeholder="e.g. campus-solar-microgrid"
                />
              </Field>
            </div>
            <Field label="Summary" htmlFor="project-summary" required hint="Short description shown on project cards.">
              <textarea
                id="project-summary"
                rows={2}
                value={form.summary}
                onChange={(e) => set("summary", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Full description" htmlFor="project-description" required>
              <textarea
                id="project-description"
                rows={6}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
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

        <AdminCard title="Implementation details">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Department / Faculty" htmlFor="project-department">
              <input
                id="project-department"
                value={form.department}
                onChange={(e) => set("department", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Project coordinator" htmlFor="project-coordinator">
              <input
                id="project-coordinator"
                value={form.coordinator}
                onChange={(e) => set("coordinator", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Location" htmlFor="project-location">
              <input
                id="project-location"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Project stage" htmlFor="project-stage">
              <select
                id="project-stage"
                value={form.stage}
                onChange={(e) => set("stage", e.target.value)}
                className={inputCls}
              >
                <option value="PLANNED">Planned</option>
                <option value="ONGOING">Ongoing</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </Field>
            <Field label="Start date" htmlFor="project-start">
              <input
                id="project-start"
                type="date"
                value={form.startDate}
                onChange={(e) => set("startDate", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="End date" htmlFor="project-end">
              <input
                id="project-end"
                type="date"
                value={form.endDate}
                onChange={(e) => set("endDate", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Outcomes" htmlFor="project-outcomes" className="md:col-span-2">
              <textarea
                id="project-outcomes"
                rows={3}
                value={form.outcomes}
                onChange={(e) => set("outcomes", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Impact" htmlFor="project-impact" className="md:col-span-2">
              <textarea
                id="project-impact"
                rows={3}
                value={form.impact}
                onChange={(e) => set("impact", e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Impact statistics" className="md:col-span-2" hint="Shown on the project page. Use verified figures only.">
              <ImpactStatsEditor value={form.impactStats} onChange={(v) => set("impactStats", v)} />
            </Field>
          </div>
        </AdminCard>

        <AdminCard title="Sustainable Development Goals" description="Select at least one goal this project contributes to.">
          <SdgSelector
            sdgs={availableSdgs}
            selected={form.sdgIds}
            onChange={(ids) => set("sdgIds", ids)}
          />
        </AdminCard>

        <AdminCard title="Visibility">
          <div className="grid gap-4 sm:grid-cols-2">
            <Checkbox
              id="project-featured"
              label="Feature on the homepage"
              checked={form.featured}
              onChange={(v) => set("featured", v)}
            />
            <Checkbox
              id="project-demo"
              label="Mark as demonstration content"
              hint="Shows a 'Sample content' badge on the public site until verified."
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
        saveLabel={isEdit ? "Save changes" : "Create project"}
      />

      <div className="pt-4">
        <button
          type="button"
          onClick={() => navigate("/admin/projects")}
          className={buttonCls("ghost", "sm")}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
