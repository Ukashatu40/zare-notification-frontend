import { useSyncExternalStore } from 'react';
import { local } from './storage';

export type ThemeChoice = 'system' | 'light' | 'dark';
const KEY = 'nc.theme';
const listeners = new Set<() => void>();

export const getTheme = (): ThemeChoice => {
  const v = local.get(KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
};

export function setTheme(choice: ThemeChoice): void {
  if (choice === 'system') {
    local.remove(KEY);
    delete document.documentElement.dataset.theme;
  } else {
    local.set(KEY, choice);
    document.documentElement.dataset.theme = choice;
  }
  listeners.forEach((l) => l());
}

export const useTheme = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getTheme,
    () => 'system' as ThemeChoice,
  );
