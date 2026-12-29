export function formatDate(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDateRange(start?: string | null, end?: string | null): string {
  if (!start && !end) return "";
  if (start && end) {
    const s = new Date(start);
    const e = new Date(end);
    if (s.toDateString() === e.toDateString()) {
      return `${formatDate(start)}, ${formatTime(start)} – ${formatTime(end)}`;
    }
    return `${formatDate(start)} – ${formatDate(end)}`;
  }
  return formatDate(start ?? end);
}

export function monthAbbr(value?: string | null): { day: string; month: string; year: string } {
  if (!value) return { day: "", month: "", year: "" };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { day: "", month: "", year: "" };
  return {
    day: new Intl.DateTimeFormat("en-GB", { day: "2-digit" }).format(d),
    month: new Intl.DateTimeFormat("en-GB", { month: "short" }).format(d).toUpperCase(),
    year: new Intl.DateTimeFormat("en-GB", { year: "numeric" }).format(d),
  };
}

/** Input date (YYYY-MM-DD) for <input type="date"> from ISO string */
export function toDateInput(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

/** Input datetime-local value from ISO string */
export function toDateTimeInput(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function relativeTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  const diff = Date.now() - d.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}

export function stageLabel(stage: string): string {
  const map: Record<string, string> = {
    PLANNED: "Planned",
    ONGOING: "Ongoing",
    COMPLETED: "Completed",
  };
  return map[stage] ?? stage;
}

export function partnershipTypeLabel(type: string): string {
  const map: Record<string, string> = {
    GOVERNMENT: "Government institutions",
    NGO: "NGOs & civil society",
    INTERNATIONAL: "International organisations",
    RESEARCH: "Research institutions",
    PRIVATE_SECTOR: "Private sector",
    UNIVERSITY: "Universities",
    OTHER: "Other partners",
  };
  return map[type] ?? type;
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    DRAFT: "Draft",
    PENDING_REVIEW: "Pending review",
    PUBLISHED: "Published",
    REJECTED: "Rejected",
    ARCHIVED: "Archived",
    NEW: "New",
    READ: "Read",
    REPLIED: "Replied",
  };
  return map[status] ?? status;
}

export function roleLabel(role: string): string {
  const map: Record<string, string> = {
    SUPER_ADMIN: "Super Administrator",
    ADMIN: "Administrator",
    EDITOR: "Editor",
    SDG_COORDINATOR: "SDG Coordinator",
  };
  return map[role] ?? role;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
