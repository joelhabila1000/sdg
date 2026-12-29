import { useRef, useState, type ReactNode } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import type { ImpactStat, SdgRef } from "../../lib/types";
import { api, errorMessage } from "../../lib/api";
import type { MediaItem } from "../../lib/types";
import { buttonCls, inputCls, labelCls, Spinner } from "../ui";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-stone-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminCard({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-stone-200 bg-white shadow-card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold text-stone-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  required,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelCls}>
        {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-stone-500">{hint}</p>}
    </div>
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
  hint,
  id,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  id?: string;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500"
      />
      <span>
        <span className="block text-sm font-medium text-stone-700">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

export function SdgSelector({
  sdgs,
  selected,
  onChange,
  disabledIds,
}: {
  sdgs: SdgRef[];
  selected: string[];
  onChange: (ids: string[]) => void;
  disabledIds?: string[];
}) {
  const toggle = (id: string) => {
    if (disabledIds?.includes(id)) return;
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  };

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {sdgs.map((sdg) => {
        const active = selected.includes(sdg.id);
        const disabled = disabledIds?.includes(sdg.id);
        return (
          <button
            key={sdg.id}
            type="button"
            onClick={() => toggle(sdg.id)}
            disabled={disabled}
            aria-pressed={active}
            className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition ${
              active
                ? "border-brand-400 bg-brand-50 font-semibold text-brand-900"
                : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
            } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
              style={{ backgroundColor: sdg.color }}
              aria-hidden="true"
            >
              {sdg.number}
            </span>
            <span className="truncate">{sdg.title}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ImpactStatsEditor({
  value,
  onChange,
}: {
  value: ImpactStat[];
  onChange: (stats: ImpactStat[]) => void;
}) {
  const update = (index: number, patch: Partial<ImpactStat>) => {
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="space-y-2">
      {value.map((row, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_8rem_1fr_auto]">
          <input
            aria-label={`Statistic ${i + 1} label`}
            placeholder="Label (e.g. Students engaged)"
            value={row.label}
            onChange={(e) => update(i, { label: e.target.value })}
            className={inputCls}
          />
          <input
            aria-label={`Statistic ${i + 1} value`}
            placeholder="Value"
            value={row.value}
            onChange={(e) => update(i, { value: e.target.value })}
            className={inputCls}
          />
          <input
            aria-label={`Statistic ${i + 1} note (optional)`}
            placeholder="Note (optional)"
            value={row.note ?? ""}
            onChange={(e) => update(i, { note: e.target.value })}
            className={inputCls}
          />
          <button
            type="button"
            onClick={() => onChange(value.filter((_, idx) => idx !== i))}
            className="inline-flex items-center justify-center rounded-lg border border-stone-200 px-2.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            aria-label={`Remove statistic ${i + 1}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { label: "", value: "" }])}
        className={buttonCls("secondary", "sm")}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add statistic
      </button>
    </div>
  );
}

/**
 * Upload + URL field. Files are validated server-side by magic bytes.
 * `kind` selects the upload validation ("image" or "pdf").
 */
export function UploadField({
  kind,
  value,
  onChange,
  label,
  accept,
  hint,
}: {
  kind: "image" | "pdf";
  value: string;
  onChange: (url: string) => void;
  label: string;
  accept?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const media = await api<MediaItem>(`/api/admin/media?kind=${kind}`, {
        method: "POST",
        body: fd,
      });
      onChange(media.url);
      setFileName(media.originalName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Field label={label} hint={hint}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={kind === "image" ? "/uploads/... or https://..." : "/uploads/...pdf"}
            className={`${inputCls} flex-1`}
          />
          <input
            ref={inputRef}
            type="file"
            accept={accept ?? (kind === "image" ? "image/jpeg,image/png,image/webp" : "application/pdf")}
            onChange={onFile}
            className="hidden"
            aria-label={`Upload ${label}`}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className={buttonCls("secondary", "md", "shrink-0")}
          >
            {uploading ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
            {uploading ? "Uploading…" : "Upload"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setFileName(null);
              }}
              className="rounded-lg border border-stone-200 p-2 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              aria-label="Clear file"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {error && <p className="text-xs text-red-700">{error}</p>}
        {fileName && <p className="text-xs text-stone-500">Uploaded: {fileName}</p>}
        {kind === "image" && value && (
          <img
            src={value}
            alt="Preview"
            className="h-32 w-auto rounded-lg border border-stone-200 object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        )}
        {kind === "pdf" && value && (
          <a href={value} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-700 underline">
            Open current PDF
          </a>
        )}
      </div>
    </Field>
  );
}

/** Shared status selector for administrators who can publish. */
export function StatusSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor="form-status" className={labelCls}>
        Publishing status
      </label>
      <select
        id="form-status"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      >
        <option value="DRAFT">Draft — not visible on the website</option>
        <option value="PENDING_REVIEW">Pending review</option>
        <option value="PUBLISHED">Published — visible on the website</option>
        <option value="ARCHIVED">Archived — hidden</option>
      </select>
    </div>
  );
}
