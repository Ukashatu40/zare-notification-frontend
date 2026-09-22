import { useSyncExternalStore } from 'react';
import { session } from './storage';

const KEY = 'nc.recentUsers';
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const v: unknown = JSON.parse(session.get(KEY) ?? '[]');
    cache = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 6) : [];
  } catch {
    cache = [];
  }
  return cache;
}

/** Ids only, kept per tab (sessionStorage) so nothing about who you looked at outlives the session. */
export function rememberUser(id: string): void {
  cache = [id, ...read().filter((x) => x !== id)].slice(0, 6);
  session.set(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

export const useRecentUsers = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
  );
