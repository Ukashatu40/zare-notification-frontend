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
};

export const useHealth = () =>
  useQuery({ queryKey: keys.health, queryFn: ({ signal }) => ep.system.health(signal), refetchInterval: 15_000, staleTime: 5_000 });

export const useRealtime = () =>
  useQuery({ queryKey: keys.realtime, queryFn: ep.analytics.realtime, refetchInterval: 10_000 });
export const useRates = (period: string) => useQuery({ queryKey: keys.rates(period), queryFn: () => ep.analytics.deliveryRates(period) });
export const usePerformance = (period: string) => useQuery({ queryKey: keys.perf(period), queryFn: () => ep.analytics.channelPerformance(period) });
export const useOptOut = (period: string) => useQuery({ queryKey: keys.optOut(period), queryFn: () => ep.analytics.optOutTrends(period) });

export const useNotification = (id: string) => useQuery({ queryKey: keys.notification(id), queryFn: () => ep.notifications.get(id) });
export const useUserNotifications = (userId: string, page: number) =>
  useQuery({
    queryKey: keys.userNotifications(userId, page),
    queryFn: () => ep.notifications.forUser(userId, { page, limit: 15 }),
    placeholderData: keepPreviousData,
  });

export const usePreferences = (userId: string) => useQuery({ queryKey: keys.prefs(userId), queryFn: () => ep.preferences.get(userId) });
export const useConsentStatus = (userId: string) => useQuery({ queryKey: keys.consentStatus(userId), queryFn: () => ep.consent.status(userId) });
export const useConsentHistory = (userId: string, page: number) =>
  useQuery({ queryKey: keys.consentHistory(userId, page), queryFn: () => ep.consent.history(userId, { page, limit: 10 }), placeholderData: keepPreviousData });

export const useDlq = (classification: string, page: number) =>
  useQuery({
    queryKey: keys.dlq(classification, page),
    queryFn: () => ep.dlq.list({ page, limit: 20, classification: classification || undefined }),
    placeholderData: keepPreviousData,
  });

export function useInvalidatingMutation<V, R>(fn: (v: V) => Promise<R>, invalidate: readonly (readonly unknown[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((queryKey) => qc.invalidateQueries({ queryKey }))),
  });
}
