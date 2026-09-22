import { z } from 'zod';
import { session as tab } from '@/lib/storage';

export type Role = 'ADMIN' | 'OPERATOR' | 'SERVICE' | 'USER';

export interface Session {
  accessToken: string;
  refreshToken: string;
  role: Role;
  /** epoch ms */
  expiresAt: number;
}

const REFRESH_KEY = 'nc.refresh';

const claims = z.object({
  role: z.enum(['ADMIN', 'OPERATOR', 'SERVICE', 'USER']),
  exp: z.number(),
  typ: z.literal('access'),
});

/** Reads the claims for display and scheduling only. The server verifies the token. */
export function readClaims(token: string): { role: Role; expiresAt: number } | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = claims.safeParse(JSON.parse(json));
    return parsed.success ? { role: parsed.data.role, expiresAt: parsed.data.exp * 1000 } : null;
  } catch {
    return null;
  }
}

/*
 * The access token lives in memory only. The refresh token is kept in
 * sessionStorage so a reload does not sign you out; it is gone when the tab
 * closes. (The backend has no cookie flow, so an httpOnly cookie is not an option.)
 */
let current: Session | null = null;
const listeners = new Set<() => void>();

export const getSession = (): Session | null => current;
export const getStoredRefreshToken = (): string | null => tab.get(REFRESH_KEY);

export function setSession(next: Session | null): void {
  current = next;
  if (next) tab.set(REFRESH_KEY, next.refreshToken);
  else tab.remove(REFRESH_KEY);
  listeners.forEach((l) => l());
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
