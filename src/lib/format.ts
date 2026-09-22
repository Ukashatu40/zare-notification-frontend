import i18n from '@/i18n';

/** Intl has no locale for Nigerian Pidgin; English (Nigeria) formats dates and numbers the way readers expect. */
export function intlLocale(lng: string = i18n.language): string {
  return lng === 'ha' ? 'ha-NG' : 'en-NG';
}

export const fmtNumber = (n: number) => new Intl.NumberFormat(intlLocale()).format(n);
export const fmtPercent = (ratio: number, digits = 1) =>
  new Intl.NumberFormat(intlLocale(), { style: 'percent', maximumFractionDigits: digits }).format(ratio);
export const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '–';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '–';
  return new Intl.DateTimeFormat(intlLocale(), { dateStyle: 'medium', timeStyle: 'medium' }).format(d);
}

export function fmtTime(iso: string | number | Date): string {
  return new Intl.DateTimeFormat(intlLocale(), { timeStyle: 'medium' }).format(new Date(iso));
}

export function fmtRelative(iso: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}

/** Ids are opaque and long; show the head and keep the full value available. */
export const shortId = (id: string) => (id.length > 13 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id);
export const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v.trim());
