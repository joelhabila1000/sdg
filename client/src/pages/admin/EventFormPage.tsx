import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError, errorMessage } from "../../lib/api";
import type { EventItem, Sdg } from "../../lib/types";
import { toDateTimeInput } from "../../lib/format";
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
  location: string;
  startDate: string;
  endDate: string;
  description: string;
  imageUrl: string;
  isDemo: boolean;
  status: string;
  sdgIds: string[];
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  category: "",
  location: "",
  startDate: "",
  endDate: "",
  description: "",
  imageUrl: "",
  isDemo: false,
  status: "DRAFT",
  sdgIds: [],
};

export function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  usePageMeta({ title: isEdit ? "Edit event" : "New event", noindex: true });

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
    api<EventItem>(`/api/admin/events/${id}`)
      .then((ev) => {
        if (cancelled) return;
        setForm({
          title: ev.title,
          slug: ev.slug,
          category: ev.category ?? "",
          location: ev.location ?? "",
          startDate: toDateTimeInput(ev.startDate),
          endDate: toDateTimeInput(ev.endDate),
          description: ev.description,
          imageUrl: ev.imageUrl ?? "",
          isDemo: ev.isDemo,
          status: ev.status,
          sdgIds: ev.sdgs.map((s) => s.id),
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
        location: form.location || null,
        startDate: form.startDate,
        endDate: form.endDate || null,
        description: form.description,
        imageUrl: form.imageUrl || null,
        isDemo: form.isDemo,
        status: statusOverride ?? form.status,
        sdgIds: form.sdgIds,
      };

      if (isEdit) {
        await api(`/api/admin/events/${id}`, { method: "PATCH", body: payload });
        toast.success("Event updated.");
      } else {
        await api("/api/admin/events", { method: "POST", body: payload });
        toast.success("Event created.");
      }
      navigate("/admin/events");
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

  if (loading) return <LoadingBlock label="Loading event…" />;

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? "Edit event" : "New event"}
        description={
          isEdit ? "Update this event listing." : "Add a conference, workshop, symposium or outreach event."
        }
        actions={<BackToList to="/admin/events" label="Back to events" />}
      />

      <FormError message={error} details={details} />

      <div className="space-y-6">
        <AdminCard title="Event details">
          <div className="grid gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Title" htmlFor="event-title" required>
                <input
                  id="event-title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="URL slug" htmlFor="event-slug" hint="Leave blank to generate from the title.">
                <input
                  id="event-slug"
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Category" htmlFor="event-category" hint="e.g. Conference, Workshop, Outreach, Symposium.">
                <input
                  id="event-category"
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Location / venue" htmlFor="event-location">
                <input
                  id="event-location"
                  value={form.location}
                  onChange={(e) => set("location", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Start date & time" htmlFor="event-start" required>
                <input
                  id="event-start"
                  type="datetime-local"
                  value={form.startDate}
                  onChange={(e) => set("startDate", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="End date & time" htmlFor="event-end">
                <input
                  id="event-end"
                  type="datetime-local"
                  value={form.endDate}
                  onChange={(e) => set("endDate", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Description" htmlFor="event-description" required hint="Separate paragraphs with a blank line.">
              <textarea
                id="event-description"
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

        <AdminCard title="Sustainable Development Goals">
          <SdgSelector sdgs={availableSdgs} selected={form.sdgIds} onChange={(ids) => set("sdgIds", ids)} />
        </AdminCard>

        <AdminCard title="Visibility">
          <Checkbox
            id="event-demo"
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
        saveLabel={isEdit ? "Save changes" : "Create event"}
      />

      <div className="pt-4">
        <button type="button" onClick={() => navigate("/admin/events")} className={buttonCls("ghost", "sm")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
