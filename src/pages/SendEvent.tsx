import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import { ApiError } from '@/api/errors';
import type { IngestAccepted } from '@/api/schemas';
import { Icon } from '@/components/Icon';
import { Button, Field, PageHeader, Panel, Select, TextInput, toast } from '@/components/ui';
import { EVENT_CATALOG, EVENT_TYPES, buildPayload, initialValues, type EventType } from '@/features/events/catalog';
import { PayloadFields } from '@/features/events/PayloadFields';
import { errorMessage } from '@/lib/errors';
import { isUuid } from '@/lib/format';
import { useRecentUsers } from '@/lib/recentUsers';

const PRIORITIES = [1, 2, 3, 5] as const;

/** The server reports problems as `payload.<field>` or `<field>`; map them onto the form. */
function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {};
  return Object.fromEntries(err.issues.map((i) => [i.field.replace(/^payload\./, ''), i.error]));
}

export default function SendEvent() {
  const { t } = useTranslation();
  const recent = useRecentUsers();
  const [type, setType] = useState<EventType>('RISK-001');
  const [userId, setUserId] = useState(recent[0] ?? '');
  const [priority, setPriority] = useState<number>(EVENT_CATALOG['RISK-001'].priority);
  const [values, setValues] = useState(() => initialValues(EVENT_CATALOG['RISK-001'].fields));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<IngestAccepted | null>(null);

  const def = EVENT_CATALOG[type];

  function pickType(next: EventType) {
    setType(next);
    setPriority(EVENT_CATALOG[next].priority);
    setValues(initialValues(EVENT_CATALOG[next].fields));
    setErrors({});
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isUuid(userId)) return setErrors({ userId: t('events.invalidUser') });
    setBusy(true);
    setErrors({});
    const eventId = `EVT-${crypto.randomUUID()}`;
    try {
      const accepted = await ep.events.ingest({
        eventType: type,
        eventId,
        sourceSystem: 'zare-console',
        timestamp: new Date().toISOString(),
        priority,
        userId: userId.trim(),
        payload: buildPayload(def.fields, values),
        idempotencyKey: eventId,
      });
      setDone(accepted);
    } catch (err) {
      const mapped = fieldErrors(err);
      setErrors(mapped);
      // Field problems are shown next to their fields; anything else needs a message of its own.
      if (Object.keys(mapped).length === 0) toast(errorMessage(t, err).text, 'bad');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <>
        <PageHeader title={t('events.title')} />
        <Panel className="max-w-xl">
          <div className="space-y-4 p-5">
            <p className="flex items-center gap-2 font-display text-xl font-bold text-ok">
              <Icon name="checkCircle" size={22} />
              {t('events.accepted')}
            </p>
            <p className="text-ink2">
              {t('events.acceptedHint', { channels: done.channels_targeted.map((c) => t(`channels.${c as 'sms'}`, { defaultValue: c })).join(', ') })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to={`/notifications/${done.notification_id}`} className="inline-flex min-h-9 items-center rounded-md bg-dye px-3.5 text-sm font-medium text-on-dye hover:bg-dye-hover">
                {t('events.follow')}
              </Link>
              <Button onClick={() => { setDone(null); setValues(initialValues(def.fields)); }}>{t('events.another')}</Button>
            </div>
          </div>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t('events.title')} lead={t('events.lead')} />
      <form onSubmit={submit} className="max-w-3xl space-y-6" noValidate>
        <Panel className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('events.eventType')}>
              {({ id }) => (
                <Select id={id} value={type} onChange={(e) => pickType(e.target.value as EventType)}>
                  {EVENT_TYPES.map((et) => (
                    <option key={et} value={et}>
                      {et} · {t(`events.names.${et}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={t('events.priority')}>
              {({ id }) => (
                <Select id={id} value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t(`priority.${String(p) as '1'}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="sm:col-span-2">
              <Field label={t('events.user')} error={errors['userId']}>
                {({ id, describedBy, invalid }) => (
                  <>
                    <TextInput id={id} value={userId} onChange={(e) => setUserId(e.target.value)} list="recent-users" spellCheck={false} autoComplete="off" aria-describedby={describedBy} invalid={invalid} placeholder="36d89330-b487-4835-a231-197dc9834cae" />
                    <datalist id="recent-users">
                      {recent.map((r) => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>
                  </>
                )}
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title={t('events.details')} className="p-0">
          <div className="p-5">
            <PayloadFields fields={def.fields} values={values} errors={errors} onChange={(k, v) => setValues((cur) => ({ ...cur, [k]: v }))} />
          </div>
        </Panel>

        <Button type="submit" variant="primary" icon="send" busy={busy} disabled={userId.trim() === ''}>
          {busy ? t('events.sending') : t('events.submit')}
        </Button>
      </form>
    </>
  );
}
