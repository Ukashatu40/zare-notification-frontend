import { z } from 'zod';
import { api } from './client';
import * as s from './schemas';

export interface Page {
  page?: number;
  limit?: number;
}

const enc = encodeURIComponent;

export const auth = {
  login: (serviceKey: string, role: 'ADMIN' | 'OPERATOR' | 'SERVICE') =>
    api('/api/v1/auth/login', { method: 'POST', body: { serviceKey, role }, auth: false, schema: z.unknown() }),
};

export const otp = {
  // Exactly one of phone/email — the caller enforces that before calling this.
  request: (identifier: { phone?: string; email?: string }) =>
    api('/api/v1/auth/otp/request', { method: 'POST', body: identifier, auth: false, schema: s.otpRequestResult }),
  verify: (requestId: string, code: string) =>
    api('/api/v1/auth/otp/verify', { method: 'POST', body: { requestId, code }, auth: false, schema: z.unknown() }),
};

export const signup = {
  // Unlike otp.request, this can 409 — an identifier already registered.
  request: (input: { name: string; phone?: string; email?: string; market?: string }) =>
    api('/api/v1/auth/signup/request', { method: 'POST', body: input, auth: false, schema: s.otpRequestResult }),
  verify: (requestId: string, code: string) =>
    api('/api/v1/auth/signup/verify', { method: 'POST', body: { requestId, code }, auth: false, schema: z.unknown() }),
};

export const me = {
  get: () => api('/api/v1/me', { schema: s.myProfile }),
  preferences: {
    get: () => api('/api/v1/me/preferences', { schema: s.preferences }),
    update: (body: {
      category: string;
      channels: Record<string, boolean>;
      digestMode?: string;
      quietHoursStart?: string;
      quietHoursEnd?: string;
    }) => api('/api/v1/me/preferences', { method: 'PUT', body, schema: s.anything }),
  },
  consent: {
    status: () => api('/api/v1/me/consents/status', { schema: s.consentStatus }),
    history: (p: Page) => api('/api/v1/me/consents', { query: { ...p }, schema: s.consentHistory }),
    record: (body: { channel: string; consentType: s.ConsentType; consentText: string }) =>
      api('/api/v1/me/consents', { method: 'POST', body, schema: s.anything }),
  },
  notifications: {
    forMe: (p: Page) => api('/api/v1/me/notifications', { query: { ...p }, schema: s.userNotifications }),
    markRead: (id: string) =>
      api(`/api/v1/me/notifications/${enc(id)}/read`, { method: 'PATCH', schema: s.anything }),
  },
};

export const users = {
  list: (q: Page & { search?: string }, signal?: AbortSignal) =>
    api('/api/v1/users', { query: { ...q }, schema: s.userList, signal }),
};

export const system = {
  health: (signal?: AbortSignal) => api('/health', { auth: false, schema: s.health, signal }),
};

export const analytics = {
  realtime: () => api('/api/v1/analytics/realtime', { schema: s.realtime }),
  deliveryRates: (period: string) =>
    api('/api/v1/analytics/delivery-rates', { query: { period }, schema: s.deliveryRates }),
  channelPerformance: (period: string) =>
    api('/api/v1/analytics/channel-performance', { query: { period }, schema: s.channelPerformance }),
  optOutTrends: (period: string) =>
    api('/api/v1/analytics/opt-out-trends', { query: { period }, schema: s.optOutTrends }),
};

export const notifications = {
  get: (id: string) => api(`/api/v1/notifications/${enc(id)}`, { schema: s.notificationDetail }),
  forUser: (userId: string, p: Page) =>
    api(`/api/v1/users/${enc(userId)}/notifications`, { query: { ...p }, schema: s.userNotifications }),
  // The backend checks userId against the notification's owner and 404s a mismatch or a missing one.
  markRead: (id: string, userId: string) =>
    api(`/api/v1/notifications/${enc(id)}/read`, { method: 'PATCH', body: { userId }, schema: s.anything }),
  preview: (body: { userId: string; eventType: string; payload: Record<string, unknown>; localeOverride?: string }) =>
    api('/api/v1/notifications/preview', { method: 'POST', body, schema: s.preview }),
};

export const events = {
  ingest: (body: Record<string, unknown>) =>
    api('/api/v1/events', { method: 'POST', body, schema: s.ingestAccepted }),
};

export const dlq = {
  list: (q: Page & { classification?: string; reason?: string }) =>
    api('/api/v1/dlq', { query: { ...q }, schema: s.dlqList }),
  resolve: (id: string, action: 'retry' | 'discard', resolvedBy?: string) =>
    api(`/api/v1/dlq/${enc(id)}/resolve`, {
      method: 'PATCH',
      body: { action, resolvedBy },
      schema: s.anything,
    }),
};

export const preferences = {
  get: (userId: string) => api(`/api/v1/users/${enc(userId)}/preferences`, { schema: s.preferences }),
  update: (
    userId: string,
    body: {
      category: string;
      channels: Record<string, boolean>;
      digestMode?: string;
      quietHoursStart?: string;
      quietHoursEnd?: string;
    },
  ) => api(`/api/v1/users/${enc(userId)}/preferences`, { method: 'PUT', body, schema: s.anything }),
};

export const consent = {
  status: (userId: string) => api(`/api/v1/users/${enc(userId)}/consents/status`, { schema: s.consentStatus }),
  history: (userId: string, p: Page) =>
    api(`/api/v1/users/${enc(userId)}/consents`, { query: { ...p }, schema: s.consentHistory }),
  record: (
    userId: string,
    body: { channel: string; consentType: s.ConsentType; consentText: string },
  ) => api(`/api/v1/users/${enc(userId)}/consents`, { method: 'POST', body, schema: s.anything }),
};

export const compliance = {
  sms: (q: Page & { from?: string; to?: string }) =>
    api('/api/v1/compliance/audit/sms', { query: { ...q }, schema: s.smsAudit }),
  promotional: (q: Page & { from?: string; to?: string }) =>
    api('/api/v1/compliance/audit/promotional-consent', { query: { ...q }, schema: s.promoAudit }),
};

export const privacy = {
  erase: (userId: string) => api(`/api/v1/users/${enc(userId)}/data`, { method: 'DELETE', schema: s.anything }),
};
