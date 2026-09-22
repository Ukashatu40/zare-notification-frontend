import type { TFunction } from 'i18next';
import { ApiError, NetworkError } from '@/api/errors';

/** Turns any thrown value into a sentence a person can act on, in their language. */
export function errorMessage(t: TFunction, err: unknown): { text: string; reference?: string } {
  if (err instanceof ApiError) {
    const reference = err.correlationId;
    if (err.status === 401) return { text: t('errors.badCredentials'), reference };
    if (err.status === 403) return { text: t('errors.forbidden'), reference };
    if (err.status === 404) return { text: t('errors.notFound'), reference };
    if (err.status === 429) return { text: t('errors.rateLimited'), reference };
    // Validation and business-rule errors carry a message written for people; show it.
    if (err.status === 422 || err.status === 409 || err.status === 400) {
      const detail = err.issues.map((i) => `${i.field}: ${i.error}`).join('; ');
      return { text: detail || err.message, reference };
    }
    return { text: t('errors.generic'), reference };
  }
  if (err instanceof NetworkError) {
    return { text: err.message.includes('format') ? t('errors.contract') : t('errors.network') };
  }
  return { text: t('errors.generic') };
}
