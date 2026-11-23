import { jwtExpiry, session } from '@/api/session';
import type { PageMeta, Tokens } from '@/api/types';
import { API_URL, REQUEST_TIMEOUT_MS } from '@/lib/config';

/** Backend error envelope: `{ success:false, message, errorCode, details }`. Switch on `code`. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** `VALIDATION_ERROR` details as `{ field: message }`. */
  get fieldErrors(): Record<string, string> {
    if (this.code !== 'VALIDATION_ERROR' || !Array.isArray(this.details)) return {};
    const out: Record<string, string> = {};
    for (const d of this.details as { path: string; message: string }[]) out[d.path || '_'] ??= d.message;
    return out;
  }
}

/** The request never got a response (offline, DNS, timeout). Safe to retry idempotent calls. */
export class NetworkError extends Error {
  constructor(message = 'Network request failed') {
    super(message);
    this.name = 'NetworkError';
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  headers?: Record<string, string>;
  /** Skip the Authorization header and refresh logic (login/register/refresh). */
  anonymous?: boolean;
}

export interface ApiResponse<T> {
  data: T;
  meta: Record<string, unknown>;
  message: string;
}

let onSessionExpired: () => void = () => {};
/** Called when the refresh token is rejected; the auth store signs the user out. */
export function setSessionExpiredHandler(fn: () => void) {
  onSessionExpired = fn;
}

function buildUrl(path: string, query?: Query) {
  const qs = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${API_URL}${path}${qs ? `?${qs}` : ''}`;
}

async function send<T>(path: string, opts: RequestOptions, accessToken: string | null): Promise<ApiResponse<T>> {
  const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData;
  const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers };
  if (opts.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
      signal: controller.signal,
    });
  } catch (e) {
    throw new NetworkError(controller.signal.aborted ? 'Request timed out' : (e as Error)?.message);
  } finally {
    clearTimeout(timer);
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    // non-JSON (proxy error page etc.)
  }
  if (!res.ok || !json?.success) {
    throw new ApiError(
      res.status,
      json?.errorCode ?? `HTTP_${res.status}`,
      json?.message ?? `Request failed (${res.status})`,
      json?.details ?? {},
    );
  }
  return { data: json.data as T, meta: json.meta ?? {}, message: json.message };
}

// Refresh tokens are single-use and reuse revokes the session, so all concurrent callers share one refresh.
let refreshInFlight: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  refreshInFlight ??= (async () => {
    const refreshToken = session.get()?.tokens.refreshToken;
    if (!refreshToken) return null;
    try {
      const { data } = await send<Tokens>('/auth/refresh', { method: 'POST', body: { refreshToken } }, null);
      await session.setTokens(data);
      return data.accessToken;
    } catch (e) {
      if (e instanceof ApiError) {
        await session.save(null);
        onSessionExpired();
        return null;
      }
      throw e; // network error: keep the session, let the caller fail
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/** Returns a usable access token, refreshing first if it expires within 30 s. */
async function freshAccessToken(): Promise<string | null> {
  const token = session.get()?.tokens.accessToken;
  if (!token) return null;
  const exp = jwtExpiry(token);
  if (exp !== null && exp * 1000 - Date.now() < 30_000) return refreshAccessToken();
  return token;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<ApiResponse<T>> {
  if (opts.anonymous) return send<T>(path, opts, null);
  const token = await freshAccessToken();
  try {
    return await send<T>(path, opts, token);
  } catch (e) {
    const expired = e instanceof ApiError && e.status === 401 && (e.code === 'INVALID_TOKEN' || e.code === 'UNAUTHENTICATED');
    if (!expired || !token) throw e;
    const next = await refreshAccessToken();
    if (!next) throw e;
    return send<T>(path, opts, next);
  }
}

export const get = async <T>(path: string, query?: Query) => (await request<T>(path, { query })).data;

export async function getPage<T>(path: string, query?: Query) {
  const res = await request<T[]>(path, { query });
  return { items: res.data, meta: res.meta as unknown as PageMeta };
}

export const post = async <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
  (await request<T>(path, { method: 'POST', body, headers })).data;
export const patch = async <T>(path: string, body?: unknown) => (await request<T>(path, { method: 'PATCH', body })).data;
export const del = async <T>(path: string) => (await request<T>(path, { method: 'DELETE' })).data;
