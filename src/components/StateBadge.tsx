import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import { TONE_CLASS, TONE_ICON, toneOf } from './status';

const KNOWN = new Set([
  'CREATED', 'ENRICHED', 'ROUTED', 'QUEUED', 'SENT', 'DELIVERED', 'READ', 'CAPPED', 'QUIET', 'DND',
  'FAILED', 'RETRYING', 'DLQ', 'DEDUPLICATED', 'BOUNCED', 'NO_CONSENT', 'DIGEST_PENDING', 'DIGESTED',
]);

/** Colour is never the only signal: every state carries an icon and its name. */
export function StateBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const tone = toneOf(status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-sm font-medium ${TONE_CLASS[tone]}`}>
      <Icon name={TONE_ICON[tone]} size={14} />
      {KNOWN.has(status) ? t(`status.${status as 'CREATED'}`) : status}
    </span>
  );
}
