import { useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { ImpactStat, Sdg } from "../../lib/types";
import { useAsync } from "../../hooks/useAsync";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useToast } from "../../contexts/toastContext";
import { AdminPageHeader, Checkbox, Field, ImpactStatsEditor } from "../../components/admin/ui";
import { DemoBadge, ErrorState, LoadingBlock, buttonCls, inputCls } from "../../components/ui";
import { SdgNumberTile } from "../../components/SdgBits";

interface AdminSdg extends Sdg {
  coordinators: { id: string; name: string; email: string }[];
  _count: { projects: number; publications: number; news: number; events: number };
  canEdit: boolean;
}

interface EditState {
  longDescription: string;
  universityContribution: string;
  impactStats: ImpactStat[];
  isDemo: boolean;
}

export function AdminSdgsPage() {
  usePageMeta({ title: "SDGs", noindex: true });
  const toast = useToast();
  const { data: sdgs, loading, error, reload } = useAsync(() => api<AdminSdg[]>("/api/admin/sdgs"), []);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(sdg: AdminSdg) {
    setEditingId(sdg.id);
    setForm({
      longDescription: sdg.longDescription ?? "",
      universityContribution: sdg.universityContribution ?? "",
      impactStats: (sdg.impactStats ?? []).map((s) => ({ ...s })),
      isDemo: sdg.isDemo,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(null);
  }

  async function save(id: string) {
    if (!form) return;
    setSaving(true);
    try {
      const stats = form.impactStats
        .filter((s) => s.label.trim() && s.value.trim())
        .map((s) => ({ label: s.label.trim(), value: s.value.trim(), note: s.note?.trim() || undefined }));

      await api(`/api/admin/sdgs/${id}`, {
        method: "PATCH",
        body: {
          longDescription: form.longDescription,
          universityContribution: form.universityContribution,
          impactStats: stats,
          isDemo: form.isDemo,
        },
      });
      toast.success("SDG content updated.");
      cancelEdit();
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Sustainable Development Goals"
        description="Manage ACU's stated contribution, description and impact figures for each of the 17 goals. Coordinators can only edit their assigned goals."
      />

      {loading && <LoadingBlock label="Loading goals…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {sdgs && (
        <div className="grid gap-5 lg:grid-cols-2">
          {sdgs.map((sdg) => {
            const editing = editingId === sdg.id && form;
            return (
              <article
                key={sdg.id}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card"
              >
                <div
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-white"
                  style={{ backgroundColor: sdg.color }}
                >
                  <div className="flex items-center gap-3">
                    <SdgNumberTile number={sdg.number} color="rgba(0,0,0,0.18)" size="md" />
                    <h2 className="text-base font-semibold leading-snug">{sdg.title}</h2>
                  </div>
                  {sdg.isDemo && <DemoBadge label="Sample content" />}
                </div>

                <div className="p-5">
                  <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-stone-500">
                    <span>{sdg._count.projects} projects</span>
                    <span>{sdg._count.publications} publications</span>
                    <span>{sdg._count.news} news</span>
                    <span>{sdg._count.events} events</span>
                    {sdg.coordinators.length > 0 && (
                      <span className="text-stone-600">
                        Coordinators: {sdg.coordinators.map((c) => c.name).join(", ")}
                      </span>
                    )}
                  </div>

                  {editing ? (
                    <div className="space-y-4">
                      <Field label="Goal description (long)" htmlFor={`long-${sdg.id}`}>
                        <textarea
                          id={`long-${sdg.id}`}
                          rows={3}
                          value={form.longDescription}
                          onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                          className={inputCls}
                        />
                      </Field>
                      <Field
                        label="ACU's contribution to this goal"
                        htmlFor={`contrib-${sdg.id}`}
                        hint="Shown on the goal page. Replace sample text with verified institutional information."
                      >
                        <textarea
                          id={`contrib-${sdg.id}`}
                          rows={5}
                          value={form.universityContribution}
                          onChange={(e) => setForm({ ...form, universityContribution: e.target.value })}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Impact statistics">
                        <ImpactStatsEditor
                          value={form.impactStats}
                          onChange={(stats) => setForm({ ...form, impactStats: stats })}
                        />
                      </Field>
                      <Checkbox
                        id={`demo-${sdg.id}`}
                        label="Mark as demonstration content"
                        hint="Displays a 'Sample contribution' badge on the public goal page until verified."
                        checked={form.isDemo}
                        onChange={(isDemo) => setForm({ ...form, isDemo })}
                      />
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => save(sdg.id)}
                          disabled={saving}
                          className={buttonCls("primary", "md")}
                        >
                          <Save className="h-4 w-4" aria-hidden="true" />
                          {saving ? "Saving…" : "Save changes"}
                        </button>
                        <button type="button" onClick={cancelEdit} className={buttonCls("secondary", "md")}>
                          <X className="h-4 w-4" aria-hidden="true" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed text-stone-600 line-clamp-3">
                        {sdg.universityContribution || "No ACU contribution recorded yet."}
                      </p>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                        <span className="text-xs text-stone-400">{sdg.description}</span>
                        {sdg.canEdit ? (
                          <button
                            type="button"
                            onClick={() => startEdit(sdg)}
                            className={buttonCls("secondary", "sm", "shrink-0")}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        ) : (
                          <span className="text-xs text-stone-400">View only</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
