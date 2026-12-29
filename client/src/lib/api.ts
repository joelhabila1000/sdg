import type { PaginationMeta } from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code = "ERROR", details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const CSRF_COOKIE = "acu_sdg_csrf";

export function getCookie(name: string): string | null {
  const pattern = new RegExp(
    "(?:^|; )" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "=([^;]*)"
  );
  const match = document.cookie.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

let csrfMemory: string | null = null;

export function rememberCsrfToken(token: string | null | undefined): void {
  if (token) csrfMemory = token;
}

async function ensureCsrfToken(): Promise<string> {
  const fromCookie = getCookie(CSRF_COOKIE);
  if (fromCookie) {
    csrfMemory = fromCookie;
    return fromCookie;
  }
  if (csrfMemory) return csrfMemory;

  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    if (res.ok) {
      const json = (await res.json()) as { data?: { csrfToken?: string | null } };
      const token = json.data?.csrfToken ?? null;
      if (token) {
        csrfMemory = token;
        return token;
      }
      const cookieAfter = getCookie(CSRF_COOKIE);
      if (cookieAfter) {
        csrfMemory = cookieAfter;
        return cookieAfter;
      }
    }
  } catch {
    // ignore
  }
  return "";
}

export interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

interface Envelope<T> {
  data: T;
  meta?: PaginationMeta;
}

async function request<T>(path: string, options: ApiOptions = {}): Promise<Envelope<T>> {
  const { body, headers, ...rest } = options;
  const method = (rest.method ?? "GET").toUpperCase();
  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const token = await ensureCsrfToken();
    if (token) finalHeaders.set("X-CSRF-Token", token);
  }

  const url = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(url, {
    ...rest,
    method,
    headers: finalHeaders,
    body: payload,
    credentials: "include",
  });

  let json: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const err = (json as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error;
    throw new ApiError(
      err?.message ?? `Request failed with status ${res.status}`,
      res.status,
      err?.code ?? "ERROR",
      err?.details
    );
  }

  const envelope = (json ?? {}) as Envelope<T>;
  return envelope;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const env = await request<T>(path, options);
  return env.data;
}

export async function apiPage<T>(
  path: string,
  options: ApiOptions = {}
): Promise<{ data: T[]; meta: PaginationMeta }> {
  const env = await request<T[]>(path, options);
  return {
    data: env.data ?? [],
    meta: env.meta ?? { page: 1, limit: (env.data ?? []).length, total: (env.data ?? []).length, totalPages: 1 },
  };
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.set(key, String(value));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}
