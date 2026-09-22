import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { api } from '../src/api/client';
import { getSession, setSession } from '../src/auth/session';

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (expSeconds: number) => `${b64({ alg: 'HS256' })}.${b64({ role: 'ADMIN', typ: 'access', exp: expSeconds })}.sig`;
const nowSec = () => Math.floor(Date.now() / 1000);

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('token refresh', () => {
  const calls: { url: string; auth: string | null }[] = [];

  beforeEach(() => {
    calls.length = 0;
    // An access token that has already expired, with a refresh token to trade in.
    setSession({ accessToken: jwt(nowSec() - 60), refreshToken: 'refresh-1', role: 'ADMIN', expiresAt: Date.now() - 60_000 });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    setSession(null);
  });

  it('shares ONE refresh request between concurrent calls (the server treats a reused refresh token as theft)', async () => {
    const fresh = jwt(nowSec() + 3600);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({ url, auth: new Headers(init?.headers).get('authorization') });
        if (url.endsWith('/auth/refresh')) return json({ access_token: fresh, refresh_token: 'refresh-2' });
        return json({ ok: true });
      }),
    );

    const results = await Promise.all([1, 2, 3].map(() => api('/api/v1/thing', { schema: z.object({ ok: z.boolean() }) })));

    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(calls.filter((c) => c.url.endsWith('/auth/refresh'))).toHaveLength(1);
    expect(calls.filter((c) => c.url.endsWith('/thing')).every((c) => c.auth === `Bearer ${fresh}`)).toBe(true);
    expect(getSession()?.refreshToken).toBe('refresh-2');
  });

  it('signs out when the refresh token is rejected', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ error: 'UNAUTHORIZED', message: 'nope' }, 401)));

    await expect(api('/api/v1/thing', { schema: z.unknown() })).rejects.toMatchObject({ status: 401 });
    expect(getSession()).toBeNull();
  });

  it('keeps the session when the network is down (offline is not signed out)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));

    await expect(api('/api/v1/thing', { schema: z.unknown() })).rejects.toMatchObject({ name: 'NetworkError' });
    expect(getSession()?.refreshToken).toBe('refresh-1');
  });
});
