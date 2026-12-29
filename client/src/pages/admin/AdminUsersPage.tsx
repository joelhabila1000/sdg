import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { api, apiPage, buildQuery, errorMessage } from "../../lib/api";
import type { AdminUser, Role, Sdg } from "../../lib/types";
import { formatDate, formatDateTime, roleLabel } from "../../lib/format";
import { useAsync } from "../../hooks/useAsync";
import { useDebounce } from "../../hooks/useDebounce";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Checkbox, Field, SdgSelector } from "../../components/admin/ui";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  Pagination,
  buttonCls,
  inputCls,
} from "../../components/ui";

interface UserForm {
  name: string;
  title: string;
  email: string;
  role: Role;
  password: string;
  isActive: boolean;
  sdgIds: string[];
}

const EMPTY: UserForm = {
  name: "",
  title: "",
  email: "",
  role: "EDITOR",
  password: "",
  isActive: true,
  sdgIds: [],
};

export function AdminUsersPage() {
  usePageMeta({ title: "Users & permissions", noindex: true });
  const toast = useToast();
  const { user: me } = useAuth();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);

  const [panel, setPanel] = useState<"closed" | "create" | "edit">("closed");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UserForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: sdgs } = useAsync(() => api<Sdg[]>("/api/admin/sdgs"), []);
  const { data, loading, error, reload } = useAsync(
    () => apiPage<AdminUser>(`/api/admin/users${buildQuery({ page, limit: 10, search: debounced })}`),
    [page, debounced]
  );

  useEffect(() => {
    if (panel === "closed") setFormError(null);
  }, [panel]);

  const set = <K extends keyof UserForm>(key: K, value: UserForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  function openCreate() {
    setForm(EMPTY);
    setEditingId(null);
    setPanel("create");
  }

  function openEdit(u: AdminUser) {
    setForm({
      name: u.name,
      title: u.title ?? "",
      email: u.email,
      role: u.role,
      password: "",
      isActive: u.isActive,
      sdgIds: u.sdgIds ?? [],
    });
    setEditingId(u.id);
    setPanel("edit");
  }

  async function submit() {
    setFormError(null);
    setSaving(true);
    try {
      if (panel === "create") {
        await api("/api/admin/users", {
          method: "POST",
          body: {
            email: form.email,
            name: form.name,
            title: form.title || null,
            role: form.role,
            password: form.password,
            isActive: form.isActive,
            sdgIds: form.role === "SDG_COORDINATOR" ? form.sdgIds : [],
          },
        });
        toast.success("User created.");
      } else if (editingId) {
        await api(`/api/admin/users/${editingId}`, {
          method: "PATCH",
          body: {
            name: form.name,
            title: form.title || null,
            role: form.role,
            isActive: form.isActive,
            ...(form.password ? { password: form.password } : {}),
            sdgIds: form.role === "SDG_COORDINATOR" ? form.sdgIds : [],
          },
        });
        toast.success("User updated.");
      }
      setPanel("closed");
      reload();
    } catch (err) {
      const msg = errorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function remove(u: AdminUser) {
    if (!window.confirm(`Remove ${u.name} (${u.email})? They will lose access immediately.`)) return;
    try {
      await api(`/api/admin/users/${u.id}`, { method: "DELETE" });
      toast.success("User removed.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Users & permissions"
        description="Create staff accounts and assign role-based permissions. Only a super administrator can manage users."
        actions={
          <button type="button" onClick={openCreate} className={buttonCls("primary", "md")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New user
          </button>
        }
      />

      {/* Role guide */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { role: "Super Administrator", text: "Full access. Manages users, site settings and all content." },
          { role: "Administrator", text: "Publishes content, approves submissions, manages messages and subscribers." },
          { role: "Editor", text: "Creates and edits content and submits it for approval. Cannot publish." },
          { role: "SDG Coordinator", text: "Manages assigned SDG categories and content linked to those goals." },
        ].map((r) => (
          <div key={r.role} className="rounded-xl border border-stone-200 bg-white p-3.5 text-xs shadow-card">
            <p className="font-semibold text-stone-800">{r.role}</p>
            <p className="mt-1 leading-relaxed text-stone-500">{r.text}</p>
          </div>
        ))}
      </div>

      {panel !== "closed" && (
        <div className="mb-6">
          <AdminCard
            title={panel === "create" ? "Create user" : "Edit user"}
            actions={
              <button
                type="button"
                onClick={() => setPanel("closed")}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
                aria-label="Close form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          >
            {formError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {formError}
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name" htmlFor="user-name" required>
                <input
                  id="user-name"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Job title / description" htmlFor="user-title">
                <input
                  id="user-title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className={inputCls}
                  placeholder="e.g. SDG Coordinator — Climate Action"
                />
              </Field>
              <Field label="Email address" htmlFor="user-email" required>
                <input
                  id="user-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  disabled={panel === "edit"}
                  className={inputCls}
                />
              </Field>
              <Field label="Role" htmlFor="user-role" required>
                <select
                  id="user-role"
                  value={form.role}
                  onChange={(e) => set("role", e.target.value as Role)}
                  className={inputCls}
                >
                  <option value="SUPER_ADMIN">Super Administrator</option>
                  <option value="ADMIN">Administrator</option>
                  <option value="EDITOR">Editor</option>
                  <option value="SDG_COORDINATOR">SDG Coordinator</option>
                </select>
              </Field>
              <Field
                label={panel === "create" ? "Password" : "Reset password (optional)"}
                htmlFor="user-password"
                required={panel === "create"}
                hint="At least 10 characters, including letters and numbers. Leave blank when editing to keep the current password."
              >
                <input
                  id="user-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  autoComplete="new-password"
                  className={inputCls}
                />
              </Field>
              <div className="flex items-end pb-2">
                <Checkbox
                  id="user-active"
                  label="Account is active"
                  checked={form.isActive}
                  onChange={(v) => set("isActive", v)}
                />
              </div>
              {form.role === "SDG_COORDINATOR" && (
                <div className="sm:col-span-2">
                  <p className="mb-2 text-sm font-medium text-stone-700">
                    Assigned SDG categories <span className="font-normal text-stone-400">(coordinators can only manage content for these goals)</span>
                  </p>
                  <SdgSelector
                    sdgs={sdgs ?? []}
                    selected={form.sdgIds}
                    onChange={(ids) => set("sdgIds", ids)}
                  />
                </div>
              )}
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={submit} disabled={saving} className={buttonCls("primary", "md")}>
                {saving ? "Saving…" : panel === "create" ? "Create user" : "Save changes"}
              </button>
              <button type="button" onClick={() => setPanel("closed")} className={buttonCls("secondary", "md")}>
                Cancel
              </button>
            </div>
          </AdminCard>
        </div>
      )}

      <div className="mb-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
        <label htmlFor="user-search" className="sr-only">
          Search users
        </label>
        <input
          id="user-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search users by name or email…"
          className={inputCls}
        />
      </div>

      {loading && <LoadingBlock label="Loading users…" />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && !loading && (
        <>
          {data.data.length === 0 ? (
            <EmptyState title="No users found" message="Try a different search." />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-card">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs tracking-wide text-stone-500 uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">User</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Assigned SDGs</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Last sign-in</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.data.map((u) => (
                    <tr key={u.id} className="hover:bg-stone-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-stone-900">
                          {u.name} {me?.id === u.id && <span className="text-xs font-normal text-stone-400">(you)</span>}
                        </p>
                        <p className="text-xs text-stone-500">{u.email}</p>
                        {u.title && <p className="mt-0.5 text-xs text-stone-400">{u.title}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                          {roleLabel(u.role)}
                        </span>
                        {u.mfaEnabled && <p className="mt-1 text-[11px] font-medium text-brand-700">MFA enabled</p>}
                      </td>
                      <td className="px-4 py-3">
                        {u.sdgs?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {u.sdgs.map((s) => (
                              <span
                                key={s.id}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold text-white"
                                style={{ backgroundColor: s.color }}
                                title={s.title}
                              >
                                {s.number}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-stone-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.isActive
                              ? "border-brand-200 bg-brand-50 text-brand-800"
                              : "border-stone-300 bg-stone-100 text-stone-600"
                          }`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500">
                        {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Never"}
                        <span className="block text-stone-400">Joined {formatDate(u.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => openEdit(u)} className={buttonCls("secondary", "sm")}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          {me?.id !== u.id && (
                            <button
                              type="button"
                              onClick={() => remove(u)}
                              className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700"
                              aria-label={`Delete ${u.name}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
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
