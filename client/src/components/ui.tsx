import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ChevronLeft, ChevronRight, FlaskConical, Inbox, Loader2, RefreshCw } from "lucide-react";
import { statusLabel } from "../lib/format";

// ─────────────────────────── button styles ───────────────────────────

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const btnVariants = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 focus-visible:outline-brand-700",
  secondary:
    "border border-stone-300 bg-white text-stone-800 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-900",
  ghost: "text-brand-800 hover:bg-brand-50",
  danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  gold: "bg-gold-500 text-white hover:bg-gold-600 focus-visible:outline-gold-600",
  light: "bg-white text-brand-900 shadow-sm hover:bg-brand-50",
  outlineLight: "border border-white/70 text-white hover:bg-white/10 focus-visible:outline-white",
} as const;

const btnSizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
} as const;

export function buttonCls(
  variant: keyof typeof btnVariants = "primary",
  size: keyof typeof btnSizes = "md",
  extra = ""
): string {
  return `${btnBase} ${btnVariants[variant]} ${btnSizes[size]} ${extra}`;
}

export const inputCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 shadow-sm transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:bg-stone-100 disabled:text-stone-500";

export const labelCls = "mb-1.5 block text-sm font-medium text-stone-700";

// ─────────────────────────── status & loading ───────────────────────────

const statusTones: Record<string, string> = {
  PUBLISHED: "border-brand-200 bg-brand-50 text-brand-800",
  DRAFT: "border-stone-300 bg-stone-100 text-stone-700",
  PENDING_REVIEW: "border-amber-300 bg-amber-50 text-amber-800",
  REJECTED: "border-red-300 bg-red-50 text-red-800",
  ARCHIVED: "border-stone-300 bg-stone-100 text-stone-500",
  NEW: "border-sky-300 bg-sky-50 text-sky-800",
  READ: "border-stone-300 bg-stone-100 text-stone-700",
  REPLIED: "border-brand-200 bg-brand-50 text-brand-800",
  PLANNED: "border-stone-300 bg-stone-100 text-stone-700",
  ONGOING: "border-amber-300 bg-amber-50 text-amber-800",
  COMPLETED: "border-brand-200 bg-brand-50 text-brand-800",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
        statusTones[status] ?? "border-stone-300 bg-stone-100 text-stone-700"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function DemoBadge({ label = "Sample content", className = "" }: { label?: string; className?: string }) {
  return (
    <span
      title="Demonstration content — not verified official university information. To be reviewed by the SDG Office."
      className={`inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ${className}`}
    >
      <FlaskConical className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-20 text-stone-500">
      <Spinner className="h-7 w-7 text-brand-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto my-12 flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center"
    >
      <AlertTriangle className="h-8 w-8 text-red-500" aria-hidden="true" />
      <p className="text-sm leading-relaxed text-red-800">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={buttonCls("secondary", "sm")}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  icon,
  action,
}: {
  title: string;
  message?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50/60 px-6 py-16 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="text-lg font-semibold text-stone-800">{title}</h3>
      {message && <p className="mt-1 max-w-md text-sm text-stone-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ───────────────────────── images & headings ─────────────────────────

export function ImageWithFallback({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-brand-100 via-brand-50 to-gold-100 ${className}`}
      >
        <svg viewBox="0 0 64 64" className="h-12 w-12 opacity-55" aria-hidden="true">
          <circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-brand-700" />
          <path d="M32 12c7 6 11 12.5 11 20s-4 14-11 20c-7-6-11-12.5-11-20s4-14 11-20z" fill="none" stroke="currentColor" strokeWidth="2" className="text-brand-700" />
          <path d="M12 32h40" stroke="currentColor" strokeWidth="2" className="text-brand-700" />
          <path d="M32 34c6-8 13-8 18-6-2 8-8 13-16 12-1 4-4 7-9 8 1-6 1-10 7-14z" className="fill-brand-500" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  light = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: "left" | "center";
  light?: boolean;
}) {
  const centered = align === "center";
  return (
    <div
      className={`mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${
        centered ? "sm:flex-col sm:items-center sm:text-center" : ""
      }`}
    >
      <div className={centered ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && (
          <p
            className={`mb-2 text-xs font-semibold tracking-[0.18em] uppercase ${
              light ? "text-brand-200" : "text-brand-600"
            }`}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={`text-2xl font-semibold sm:text-3xl ${
            light ? "text-white" : "text-stone-900"
          }`}
        >
          {title}
        </h2>
        {description && (
          <p
            className={`mt-3 text-base leading-relaxed ${
              light ? "text-brand-100/90" : "text-stone-600"
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-stone-500">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />}
            {item.to ? (
              <Link to={item.to} className="hover:text-brand-700 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span className="text-stone-700">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// ───────────────────────────── pagination ─────────────────────────────

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let i = Math.max(1, end - 4); i <= end; i++) pages.push(i);

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className={buttonCls("secondary", "sm")}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Previous
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? "page" : undefined}
          className={
            p === page
              ? buttonCls("primary", "sm", "min-w-9")
              : buttonCls("secondary", "sm", "min-w-9")
          }
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className={buttonCls("secondary", "sm")}
        aria-label="Next page"
      >
        Next
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
