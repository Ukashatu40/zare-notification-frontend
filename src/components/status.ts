import type { IconName } from './Icon';

export type Tone = 'ok' | 'held' | 'bad' | 'progress';

const OK = new Set(['DELIVERED', 'READ', 'DIGESTED']);
const HELD = new Set(['CAPPED', 'QUIET', 'DIGEST_PENDING', 'DND', 'NO_CONSENT', 'DEDUPLICATED']);
const BAD = new Set(['FAILED', 'DLQ', 'BOUNCED']);

/** Held is a deliberate, policy-driven outcome (DND, quiet hours, consent); it is not a failure. */
export function toneOf(status: string): Tone {
  if (OK.has(status)) return 'ok';
  if (HELD.has(status)) return 'held';
  if (BAD.has(status)) return 'bad';
  return 'progress';
}

export const TONE_ICON: Record<Tone, IconName> = {
  ok: 'checkCircle',
  held: 'pause',
  bad: 'alert',
  progress: 'dot',
};

export const TONE_CLASS: Record<Tone, string> = {
  ok: 'bg-ok-wash text-ok',
  held: 'bg-held-wash text-held',
  bad: 'bg-bad-wash text-bad',
  progress: 'bg-dye-wash text-dye',
};

/** The main road a notification travels. */
export const THREAD_STAGES = ['CREATED', 'ROUTED', 'QUEUED', 'SENT', 'DELIVERED'] as const;

/** How far along the thread each status has got (index into THREAD_STAGES; READ sits past the end). */
export function reachedIndex(status: string): number {
  switch (status) {
    case 'CREATED':
    case 'ENRICHED':
    case 'DEDUPLICATED':
      return 0;
    case 'ROUTED':
    case 'CAPPED':
    case 'QUIET':
    case 'DIGEST_PENDING':
    case 'DIGESTED':
      return 1;
    case 'QUEUED':
    case 'DND':
    case 'NO_CONSENT':
    case 'FAILED':
    case 'RETRYING':
    case 'DLQ':
      return 2;
    case 'SENT':
    case 'BOUNCED':
      return 3;
    case 'DELIVERED':
    case 'READ':
      return 4;
    default:
      return 0;
  }
}
