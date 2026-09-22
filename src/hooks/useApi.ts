import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ep from '@/api/endpoints';

/** One place for cache keys so a mutation can invalidate exactly what it changed. */
export const keys = {
  health: ['health'] as const,
  realtime: ['analytics', 'realtime'] as const,
  rates: (p: string) => ['analytics', 'rates', p] as const,
  perf: (p: string) => ['analytics', 'perf', p] as const,
  optOut: (p: string) => ['analytics', 'optout', p] as const,
  notification: (id: string) => ['notification', id] as const,
  userNotifications: (u: string, page: number) => ['user', u, 'notifications', page] as const,
  prefs: (u: string) => ['user', u, 'prefs'] as const,
  consentStatus: (u: string) => ['user', u, 'consent', 'status'] as const,
  consentHistory: (u: string, page: number) => ['user', u, 'consent', 'history', page] as const,
  dlq: (cls: string, page: number) => ['dlq', cls, page] as const,
  users: (search: string, page: number) => ['users', search, page] as const,
  me: ['me'] as const,
  myNotifications: (page: number) => ['me', 'notifications', page] as const,
  myPrefs: ['me', 'prefs'] as const,
  myConsentStatus: ['me', 'consent', 'status'] as const,
  myConsentHistory: (page: number) => ['me', 'consent', 'history', page] as const,
};

interface QueryOpts {
  enabled?: boolean;
}

export const useHealth = () =>
  useQuery({ queryKey: keys.health, queryFn: ({ signal }) => ep.system.health(signal), refetchInterval: 15_000, staleTime: 5_000 });

export const useRealtime = () =>
  useQuery({ queryKey: keys.realtime, queryFn: ep.analytics.realtime, refetchInterval: 10_000 });
export const useRates = (period: string) => useQuery({ queryKey: keys.rates(period), queryFn: () => ep.analytics.deliveryRates(period) });
export const usePerformance = (period: string) => useQuery({ queryKey: keys.perf(period), queryFn: () => ep.analytics.channelPerformance(period) });
export const useOptOut = (period: string) => useQuery({ queryKey: keys.optOut(period), queryFn: () => ep.analytics.optOutTrends(period) });

export const useNotification = (id: string) => useQuery({ queryKey: keys.notification(id), queryFn: () => ep.notifications.get(id) });
export const useUserNotifications = (userId: string, page: number, opts: QueryOpts = {}) =>
  useQuery({
    queryKey: keys.userNotifications(userId, page),
    queryFn: () => ep.notifications.forUser(userId, { page, limit: 15 }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    ...opts,
  });

export const usePreferences = (userId: string, opts: QueryOpts = {}) =>
  useQuery({ queryKey: keys.prefs(userId), queryFn: () => ep.preferences.get(userId), ...opts });
export const useConsentStatus = (userId: string, opts: QueryOpts = {}) =>
  useQuery({ queryKey: keys.consentStatus(userId), queryFn: () => ep.consent.status(userId), ...opts });
export const useConsentHistory = (userId: string, page: number, opts: QueryOpts = {}) =>
  useQuery({
    queryKey: keys.consentHistory(userId, page),
    queryFn: () => ep.consent.history(userId, { page, limit: 10 }),
    placeholderData: keepPreviousData,
    ...opts,
  });

/* --------------------------------------------------------------------- me */
// The end-user self-service surface: same shapes as the ops hooks above, but
// scoped to the signed-in USER token's own id (never a userId argument).

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: ep.me.get });

export const useMyNotifications = (page: number, opts: QueryOpts = {}) =>
  useQuery({
    queryKey: keys.myNotifications(page),
    queryFn: () => ep.me.notifications.forMe({ page, limit: 15 }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    ...opts,
  });

export const useMyPreferences = (opts: QueryOpts = {}) =>
  useQuery({ queryKey: keys.myPrefs, queryFn: ep.me.preferences.get, ...opts });
export const useMyConsentStatus = (opts: QueryOpts = {}) =>
  useQuery({ queryKey: keys.myConsentStatus, queryFn: ep.me.consent.status, ...opts });
export const useMyConsentHistory = (page: number, opts: QueryOpts = {}) =>
  useQuery({
    queryKey: keys.myConsentHistory(page),
    queryFn: () => ep.me.consent.history({ page, limit: 10 }),
    placeholderData: keepPreviousData,
    ...opts,
  });

export const useDlq = (classification: string, page: number) =>
  useQuery({
    queryKey: keys.dlq(classification, page),
    queryFn: () => ep.dlq.list({ page, limit: 20, classification: classification || undefined }),
    placeholderData: keepPreviousData,
  });

export const useUsers = (search: string, page: number) =>
  useQuery({
    queryKey: keys.users(search, page),
    queryFn: ({ signal }) => ep.users.list({ page, limit: 20, search: search || undefined }, signal),
    placeholderData: keepPreviousData,
  });

export function useInvalidatingMutation<V, R>(fn: (v: V) => Promise<R>, invalidate: readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((queryKey) => qc.invalidateQueries({ queryKey }))),
  });
}
