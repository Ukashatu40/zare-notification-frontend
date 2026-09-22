import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import * as ep from '@/api/endpoints';
import { ApiError } from '@/api/errors';
import type { Preview as PreviewResult } from '@/api/schemas';
import { Button, ErrorState, Field, PageHeader, Panel, Select, TextInput } from '@/components/ui';
import { EVENT_CATALOG, EVENT_TYPES, buildPayload, initialValues, type EventType } from '@/features/events/catalog';
import { PayloadFields } from '@/features/events/PayloadFields';
import { isUuid, shortId } from '@/lib/format';
import { useRecentUsers } from '@/lib/recentUsers';

/** Language names in their own language: they do not change with the interface language. */
const LOCALES = [
  ['', ''],
  ['en', 'English'],
  ['ha', 'Hausa'],
  ['pcm', 'Nigerian Pidgin'],
  ['yo', 'Yorùbá'],
  ['ig', 'Igbo'],
  ['hi', 'हिन्दी'],
  ['mr', 'मराठी'],
  ['ta', 'தமிழ்'],
  ['te', 'తెలుగు'],
] as const;

export default function Preview() {
  const { t } = useTranslation();
  const recent = useRecentUsers();
  const [type, setType] = useState<EventType>('TXNX-005');
  const [userId, setUserId] = useState(recent[0] ?? '');
  const [locale, setLocale] = useState('');
  const [values, setValues] = useState(() => initialValues(EVENT_CATALOG['TXNX-005'].fields));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [invalidUser, setInvalidUser] = useState(false);
  const [result, setResult] = useState<PreviewResult | null>(null);

  const def = EVENT_CATALOG[type];

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isUuid(userId)) return setInvalidUser(true);
    setBusy(true);
    setError(null);
    try {
      setResult(
        await ep.notifications.preview({
          userId: userId.trim(),
          eventType: type,
          payload: buildPayload(def.fields, values),
          localeOverride: locale || undefined,
        }),
      );
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError || err instanceof Error ? err : new Error('unknown'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={t('preview.title')} lead={t('preview.lead')} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label={t('events.user')} error={invalidUser ? t('events.invalidUser') : undefined}>
            {({ id, describedBy, invalid }) => (
              <TextInput id={id} value={userId} onChange={(e) => { setUserId(e.target.value); setInvalidUser(false); }} list="preview-users" spellCheck={false} autoComplete="off" aria-describedby={describedBy} invalid={invalid} />
            )}
          </Field>
          <datalist id="preview-users">
            {recent.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
          <Field label={t('events.eventType')}>
            {({ id }) => (
              <Select
                id={id}
                value={type}
                onChange={(e) => {
                  const next = e.target.value as EventType;
                  setType(next);
                  setValues(initialValues(EVENT_CATALOG[next].fields));
                }}
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {et} · {t(`events.names.${et}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('preview.language')}>
            {({ id }) => (
              <Select id={id} value={locale} onChange={(e) => setLocale(e.target.value)}>
                {LOCALES.map(([code, name]) => (
                  <option key={code} value={code}>
                    {code === '' ? t('preview.auto') : name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <PayloadFields fields={def.fields} values={values} errors={{}} onChange={(k, v) => setValues((cur) => ({ ...cur, [k]: v }))} />
          <Button type="submit" variant="primary" icon="eye" busy={busy}>
            {busy ? t('preview.working') : t('preview.submit')}
          </Button>
        </form>

        <div>
          {error !== null && (
            <Panel>
              <ErrorState error={error} />
            </Panel>
          )}
          {result && (
            <div className="space-y-3">
              <h2 className="text-lg">{t('preview.result', { user: shortId(result.user_id) })}</h2>
              {result.channels.map((c) => (
                <Panel key={c.channel} title={t(`channels.${c.channel as 'sms'}`, { defaultValue: c.channel })}>
                  <div className="space-y-2 px-4 py-3">
                    {!c.enabled ? (
                      <p className="text-ink3">{t('preview.off')}</p>
                    ) : c.renderError ? (
                      <p className="text-bad">{t('preview.renderError', { error: c.renderError })}</p>
                    ) : (
                      <>
                        {c.subject && <p className="font-medium">{c.subject}</p>}
                        {c.title && <p className="font-medium">{c.title}</p>}
                        <p className="whitespace-pre-wrap">{c.body}</p>
                      </>
                    )}
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
