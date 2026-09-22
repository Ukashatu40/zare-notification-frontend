import { createContext, use, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { auth as authApi } from '@/api/endpoints';
import { acceptTokens, refreshSession } from '@/api/client';
import { getSession, getStoredRefreshToken, setSession, subscribeSession, type Role, type Session } from './session';

type Status = 'restoring' | 'anonymous' | 'authenticated';

interface AuthValue {
  status: Status;
  role: Role | null;
  signIn: (key: string, role: Role) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Runs once per page load, even under StrictMode's double effect. */
let restoring: Promise<void> | null = null;
function restoreOnce(): Promise<void> {
  restoring ??= (async () => {
    if (!getStoredRefreshToken()) return;
    try {
      await refreshSession();
    } catch {
      // Offline at load: stay signed out locally but keep the stored token for the next attempt.
    }
  })();
  return restoring;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore<Session | null>(subscribeSession, getSession);
  const [booting, setBooting] = useState(() => getStoredRefreshToken() !== null);

  useEffect(() => {
    let live = true;
    void restoreOnce().finally(() => live && setBooting(false));
    return () => {
      live = false;
    };
  }, []);

  const signIn = useCallback(async (key: string, role: Role) => {
    acceptTokens(await authApi.login(key, role));
  }, []);
  const signOut = useCallback(() => setSession(null), []);

  const value = useMemo<AuthValue>(
    () => ({
      status: session ? 'authenticated' : booting ? 'restoring' : 'anonymous',
      role: session?.role ?? null,
      signIn,
      signOut,
    }),
    [session, booting, signIn, signOut],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const v = use(AuthContext);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}

/** What each role may do, mirroring the backend's @Roles(). The server still enforces it. */
export const PERMISSIONS = {
  live: ['ADMIN', 'OPERATOR'],
  analytics: ['ADMIN', 'OPERATOR'],
  dlqView: ['ADMIN', 'OPERATOR'],
  dlqResolve: ['ADMIN'],
  audit: ['ADMIN', 'OPERATOR'],
  ingest: ['ADMIN', 'SERVICE'],
  preferencesWrite: ['ADMIN', 'SERVICE'],
  consentWrite: ['ADMIN', 'SERVICE'],
  markRead: ['ADMIN', 'SERVICE'],
  erase: ['ADMIN'],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof PERMISSIONS;

export function useCan(permission: Permission): boolean {
  const { role } = useAuth();
  return role !== null && (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
