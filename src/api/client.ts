import type { ZodType } from 'zod';
import { getSession, getStoredRefreshToken, readClaims, setSession, type Session } from '@/auth/session';
import { ApiError, NetworkError, type FieldIssue } from './errors';
import { tokenPair } from './schemas';

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
/** Refresh this long before the access token expires so a request never carries a dead token. */
const SKEW_MS = 30_000;

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  schema: ZodType<T>;
  signal?: AbortSignal;
  /** false for login/refresh and public probes. */
  auth?: boolean;
}

function url(path: string, query?: Query): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const s = qs.toString();
  return `${BASE}${path}${s ? `?${s}` : ''}`;
}

async function toApiError(res: Response): Promise<ApiError> {
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    /* non-JSON error page from a proxy */
  }
  const details = Array.isArray(body['details']) ? (body['details'] as FieldIssue[]) : [];
  return new ApiError({
    status: res.status,
    code: typeof body['error'] === 'string' ? body['error'] : `HTTP_${res.status}`,
    message: typeof body['message'] === 'string' ? body['message'] : res.statusText,
    issues: details.filter((d) => typeof d?.field === 'string' && typeof d?.error === 'string'),
    correlationId:
      (typeof body['correlation_id'] === 'string' ? body['correlation_id'] : undefined) ??
      res.headers.get('x-correlation-id') ??
      undefined,
  });
}

/* ------------------------------------------------------------------ refresh */

let inFlight: Promise<Session | null> | null = null;

/**
 * Exchanges the refresh token for a new pair. The backend rotates refresh tokens
 * and treats reuse as theft (it revokes the whole family), so concurrent callers
 * MUST share one request. Returns null when the refresh token is no longer good.
 */
export function refreshSession(): Promise<Session | null> {
  inFlight ??= doRefresh().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function doRefresh(): Promise<Session | null> {
  const refreshToken = getSession()?.refreshToken ?? getStoredRefreshToken();
  if (!refreshToken) return null;

  let res: Response;
  try {
    res = await fetch(url('/api/v1/auth/refresh'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch (cause) {
    // Offline is not "signed out": keep the session and let the caller fail softly.
    throw new NetworkError('Could not reach the server', { cause });
  }

  if (!res.ok) {
    setSession(null);
    return null;
  }
  return acceptTokens(await res.json());
}

export function acceptTokens(raw: unknown): Session {
  const pair = tokenPair.parse(raw);
  const claims = readClaims(pair.access_token);
  if (!claims) throw new NetworkError('The server issued a token this app cannot read');
  const next: Session = {
    accessToken: pair.access_token,
    refreshToken: pair.refresh_token,
    role: claims.role,
    expiresAt: claims.expiresAt,
  };
  setSession(next);
  return next;
}

async function currentAccessToken(): Promise<string | null> {
  const s = getSession();
  if (!s) return null;
  if (s.expiresAt - Date.now() > SKEW_MS) return s.accessToken;
  return (await refreshSession())?.accessToken ?? null;
}

/* ------------------------------------------------------------------ request */

export async function api<T>(path: string, opts: RequestOptions<T>): Promise<T> {
  const auth = opts.auth ?? true;
  const send = async (token: string | null): Promise<Response> => {
    try {
      return await fetch(url(path, opts.query), {
        method: opts.method ?? 'GET',
        signal: opts.signal,
        headers: {
          accept: 'application/json',
          ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
      throw new NetworkError('Could not reach the server', { cause });
    }
  };

  let token = auth ? await currentAccessToken() : null;
  if (auth && !token) {
    throw new ApiError({ status: 401, code: 'UNAUTHORIZED', message: 'Not signed in' });
  }

  let res = await send(token);
  if (res.status === 401 && auth) {
    token = (await refreshSession())?.accessToken ?? null;
    if (!token) throw await toApiError(res);
    res = await send(token);
  }
  if (!res.ok) throw await toApiError(res);

  const json: unknown = res.status === 204 ? undefined : await res.json();
  const parsed = opts.schema.safeParse(json);
  if (!parsed.success) {
    // A contract change on the server should be loud here, not a blank screen later.
    console.error(`Unexpected response from ${path}`, parsed.error.issues);
    throw new NetworkError('The server answered in a format this app does not understand');
  }
  return parsed.data;
}
