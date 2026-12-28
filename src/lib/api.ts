/**
 * HTTP client for the MicroFin Banker API (contract: docs/api-contract/04-api-contract.md).
 * Keeps the token pair in localStorage, refreshes an expired access token once and retries.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");
const BASE = `${API_URL}/api/v1`;
const TOKEN_KEY = "mfb.tokens";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiErrorDetail {
  path?: string;
  message?: string;
  rule?: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Field errors keyed by jsonKey, for forms. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.details) if (d.path && d.message) out[d.path] = d.message;
    return out;
  }
}

export interface ListMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface ListResponse<T> {
  data: T[];
  meta?: ListMeta;
}

export type Params = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

export function getTokens(): Tokens | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

export function setTokens(tokens: Tokens | null): void {
  if (typeof window === "undefined") return;
  if (tokens) window.localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  else window.localStorage.removeItem(TOKEN_KEY);
}

export function buildUrl(path: string, params?: Params): string {
  const clean = path.replace(/^\/+/, "");
  const [base, existing] = clean.split("?");
  const qs = new URLSearchParams(existing ?? "");
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null || v === "") continue;
      qs.set(k, Array.isArray(v) ? v.join(",") : String(v));
    }
  }
  const s = qs.toString();
  return `${BASE}/${base}${s ? `?${s}` : ""}`;
}

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const tokens = getTokens();
  if (!tokens?.refreshToken) return false;
  try {
    const res = await fetch(buildUrl("auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { data: Tokens };
    setTokens({ accessToken: json.data.accessToken, refreshToken: json.data.refreshToken });
    return true;
  } catch {
    return false;
  }
}

function onSessionLost(): void {
  setTokens(null);
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    // A full reload on purpose: it drops every piece of in-memory state of the lost session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
}

async function parseError(res: Response): Promise<ApiError> {
  let code = "INTERNAL";
  let message = res.statusText || "Request failed";
  let details: ApiErrorDetail[] = [];
  try {
    const json = (await res.json()) as { error?: { code?: string; message?: string; details?: ApiErrorDetail[] } };
    if (json.error) {
      code = json.error.code ?? code;
      message = json.error.message ?? message;
      details = json.error.details ?? [];
    }
  } catch {
    /* body is not JSON */
  }
  return new ApiError(res.status, code, message, details);
}

interface RequestOptions {
  params?: Params;
  body?: unknown;
  /** Skip the Authorization header and the refresh/redirect handling (login). */
  anonymous?: boolean;
  /** Return the raw Response (file downloads). */
  raw?: boolean;
}

async function request<T>(method: string, path: string, opts: RequestOptions = {}, retried = false): Promise<T> {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) body = opts.body;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const tokens = getTokens();
  if (!opts.anonymous && tokens) headers.Authorization = `Bearer ${tokens.accessToken}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.params), { method, headers, body });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Please check your connection and try again.");
  }

  if (res.status === 401 && !opts.anonymous) {
    if (!retried) {
      refreshing ??= refreshTokens().finally(() => {
        refreshing = null;
      });
      if (await refreshing) return request<T>(method, path, opts, true);
    }
    onSessionLost();
    throw await parseError(res);
  }
  if (!res.ok) throw await parseError(res);
  if (opts.raw) return res as unknown as T;
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  /** GET returning the whole JSON body (`{ data, meta }`). */
  getRaw: <T>(path: string, params?: Params) => request<T>("GET", path, { params }),
  /** GET returning `body.data`. */
  get: async <T>(path: string, params?: Params) => (await request<{ data: T }>("GET", path, { params })).data,
  list: <T>(path: string, params?: Params) => request<ListResponse<T>>("GET", path, { params }),
  post: async <T>(path: string, body?: unknown, opts: Omit<RequestOptions, "body"> = {}) =>
    (await request<{ data: T } | undefined>("POST", path, { ...opts, body: body ?? {} }))?.data as T,
  put: async <T>(path: string, body?: unknown) =>
    (await request<{ data: T } | undefined>("PUT", path, { body: body ?? {} }))?.data as T,
  patch: async <T>(path: string, body?: unknown) =>
    (await request<{ data: T } | undefined>("PATCH", path, { body: body ?? {} }))?.data as T,
  del: (path: string, body?: unknown) => request<void>("DELETE", path, { body }),
  /** Multipart upload; `method` is PUT for member images, POST for `/files`. */
  upload: async <T>(path: string, form: FormData, method: "POST" | "PUT" = "POST") =>
    (await request<{ data: T }>(method, path, { body: form })).data,
  /** File download (report pdf / xlsx). */
  download: async (path: string, body: unknown): Promise<Blob> =>
    (await request<Response>("POST", path, { body, raw: true })).blob(),
};

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === "VALIDATION_ERROR" && e.details.length) {
      return e.details.map((d) => (d.path ? `${d.path}: ${d.message}` : d.message)).join("; ");
    }
    return e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong!";
}
