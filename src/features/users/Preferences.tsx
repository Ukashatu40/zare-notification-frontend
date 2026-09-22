import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as ep from '@/api/endpoints';
import { CHANNELS, type Preferences as Prefs } from '@/api/schemas';
import { useCan } from '@/auth/AuthProvider';
import { Button, ErrorState, Panel, Select, Skeleton, EmptyState, toast } from '@/components/ui';
import { keys, useInvalidatingMutation, useMyPreferences, usePreferences } from '@/hooks/useApi';
import { errorMessage } from '@/lib/errors';

type Category = Prefs['category_preferences'][number];
const MODES = ['IMMEDIATE', 'HOURLY', 'DAILY'] as const;
const CATEGORY_CODES = ['TXNX', 'RISK', 'SIPX', 'MKTX', 'REGX'] as const;

interface UpdateBody {
  category: string;
  channels: Record<string, boolean>;
  digestMode: string;
}

const normaliseMode = (m: string | null | undefined): (typeof MODES)[number] => {
  const up = (m ?? '').toUpperCase();
  return (MODES as readonly string[]).includes(up) ? (up as (typeof MODES)[number]) : 'IMMEDIATE';
};

function CategoryRow({
  item,
  canWrite,
  updateFn,
  invalidateKeys,
}: {
  item: Category;
  canWrite: boolean;
  updateFn: (body: UpdateBody) => Promise<unknown>;
  invalidateKeys: readonly (readonly unknown[])[];
}) {
  const { t } = useTranslation();
  const [channels, setChannels] = useState<Record<string, boolean>>(item.channels);
  const [digest, setDigest] = useState(normaliseMode(item.digest_mode));
  const save = useInvalidatingMutation((body: UpdateBody) => updateFn(body), invalidateKeys);

  const dirty = digest !== normaliseMode(item.digest_mode) || CHANNELS.some((c) => (channels[c] ?? false) !== (item.channels[c] ?? false));
  const known = (CATEGORY_CODES as readonly string[]).includes(item.category);

  return (
    <fieldset className="grid gap-x-6 gap-y-3 border-b border-line px-4 py-4 last:border-0 lg:grid-cols-[11rem_1fr_auto]" disabled={!canWrite}>
      <legend className="sr-only">{item.category}</legend>
      <p className="font-medium">{known ? t(`prefs.categories.${item.category as 'TXNX'}`) : item.category}</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {CHANNELS.map((c) => (
          <label key={c} className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={channels[c] ?? false}
              onChange={(e) => setChannels((cur) => ({ ...cur, [c]: e.target.checked }))}
              className="size-4 accent-[var(--c-dye)]"
            />
            {t(`channels.${c}`)}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={digest} onChange={(e) => setDigest(e.target.value as (typeof MODES)[number])} aria-label={`${item.category}: ${t('prefs.digest')}`} className="!w-auto !py-1.5 !text-sm">
          {MODES.map((m) => (
            <option key={m} value={m}>
              {t(`prefs.modes.${m}`)}
            </option>
          ))}
        </Select>
        {canWrite && (
          <Button
            variant="primary"
            disabled={!dirty}
            busy={save.isPending}
            onClick={() =>
              save.mutate(
                { category: item.category, channels, digestMode: digest },
                { onSuccess: () => toast(t('prefs.saved')), onError: (e) => toast(errorMessage(t, e).text, 'bad') },
              )
            }
          >
            {t('prefs.save')}
          </Button>
        )}
      </div>
    </fieldset>
  );
}

/** Ops view of someone's preferences (`userId`), or the signed-in end user's own (`me`). */
type PreferencesProps = { userId: string; me?: false } | { userId?: undefined; me: true };

export function Preferences(props: PreferencesProps) {
  const { t } = useTranslation();
  const canWrite = useCan('preferencesWrite');
  const opsQuery = usePreferences(props.userId ?? '', { enabled: !props.me });
  const myQuery = useMyPreferences({ enabled: props.me === true });
  const { data, error, isPending, refetch } = props.me ? myQuery : opsQuery;

  if (isPending) return <Skeleton lines={6} />;
  if (error || !data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const updateFn = props.me
    ? (body: UpdateBody) => ep.me.preferences.update(body)
    : (body: UpdateBody) => ep.preferences.update(props.userId!, body);
  const invalidateKeys = [props.me ? keys.myPrefs : keys.prefs(props.userId!)];

  const g = data.global_preferences;
  return (
    <div className="space-y-6">
      <Panel>
        <dl className="grid gap-x-8 gap-y-2 px-4 py-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-ink2">{t('prefs.quiet')}</dt>
            <dd>{g.quiet_hours ? t('prefs.quietValue', { start: g.quiet_hours.start, end: g.quiet_hours.end, tz: g.quiet_hours.timezone }) : t('prefs.noQuiet')}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink2">{t('prefs.language')}</dt>
            <dd className="uppercase">{g.language ?? '–'}</dd>
          </div>
        </dl>
      </Panel>

      <Panel title={t('prefs.title')}>
        <p className="border-b border-line px-4 py-2.5 text-sm text-ink3">{t('prefs.lead')} {t('prefs.mandatory')}</p>
        {!canWrite && <p className="border-b border-line px-4 py-2.5 text-sm text-held">{t('prefs.readOnly')}</p>}
        {data.category_preferences.length === 0 ? (
          <EmptyState title={t('prefs.empty')} />
        ) : (
          data.category_preferences.map((c) => (
            <CategoryRow
              key={`${c.category}-${JSON.stringify(c.channels)}-${c.digest_mode}`}
              item={c}
              canWrite={canWrite}
              updateFn={updateFn}
              invalidateKeys={invalidateKeys}
            />
          ))
        )}
      </Panel>
    </div>
  );
}
