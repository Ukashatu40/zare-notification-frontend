import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as ep from '@/api/endpoints';
import { CHANNELS, type Channel, type ConsentType } from '@/api/schemas';
import { useCan } from '@/auth/AuthProvider';
import { Icon } from '@/components/Icon';
import { Button, Dialog, EmptyState, ErrorState, Field, Pagination, Panel, Skeleton, TextArea, toast } from '@/components/ui';
import { useConsentHistory, useConsentStatus, useInvalidatingMutation, useMyConsentHistory, useMyConsentStatus } from '@/hooks/useApi';
import { errorMessage } from '@/lib/errors';
import { fmtDateTime } from '@/lib/format';

type Action = { channel: Channel; kind: 'grant' | 'withdraw' };
interface RecordBody {
  channel: string;
  consentType: ConsentType;
  consentText: string;
}

function typeFor(channel: Channel, kind: Action['kind']): ConsentType {
  if (channel === 'whatsapp') return kind === 'grant' ? 'WHATSAPP_OPT_IN' : 'WHATSAPP_OPT_OUT';
  return kind === 'grant' ? 'OPT_IN' : 'OPT_OUT';
}

function RecordDialog({
  action,
  onClose,
  recordFn,
  invalidateKeys,
}: {
  action: Action | null;
  onClose: () => void;
  recordFn: (body: RecordBody) => Promise<unknown>;
  invalidateKeys: readonly (readonly unknown[])[];
}) {
  const { t } = useTranslation();
  const [wording, setWording] = useState('');
  const record = useInvalidatingMutation(
    (a: Action) => recordFn({ channel: a.channel, consentType: typeFor(a.channel, a.kind), consentText: wording.trim() }),
    invalidateKeys,
  );
  const channelName = action ? t(`channels.${action.channel}`) : '';

  return (
    <Dialog open={action !== null} onClose={onClose} title={action ? t(action.kind === 'grant' ? 'consent.dialogGrant' : 'consent.dialogWithdraw', { channel: channelName }) : ''}>
      <Field label={t('consent.wording')} hint={t('consent.wordingHint')}>
        {({ id, describedBy }) => <TextArea id={id} value={wording} onChange={(e) => setWording(e.target.value)} aria-describedby={describedBy} maxLength={500} />}
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="quiet" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant="primary"
          busy={record.isPending}
          disabled={wording.trim().length < 3}
          onClick={() =>
            action &&
            record.mutate(action, {
              onSuccess: () => {
                toast(t('consent.recorded'));
                setWording('');
                onClose();
              },
              onError: (e) => toast(errorMessage(t, e).text, 'bad'),
            })
          }
        >
          {action?.kind === 'grant' ? t('consent.grant') : t('consent.withdraw')}
        </Button>
      </div>
    </Dialog>
  );
}

/** Ops view of someone's consent (`userId`), or the signed-in end user's own (`me`). */
type ConsentProps = { userId: string; me?: false } | { userId?: undefined; me: true };

export function Consent(props: ConsentProps) {
  const { t } = useTranslation();
  const canWrite = useCan('consentWrite');
  const opsStatus = useConsentStatus(props.userId ?? '', { enabled: !props.me });
  const myStatus = useMyConsentStatus({ enabled: props.me === true });
  const status = props.me ? myStatus : opsStatus;
  const [page, setPage] = useState(1);
  const opsHistory = useConsentHistory(props.userId ?? '', page, { enabled: !props.me });
  const myHistory = useMyConsentHistory(page, { enabled: props.me === true });
  const history = props.me ? myHistory : opsHistory;
  const [action, setAction] = useState<Action | null>(null);

  const recordFn = props.me
    ? (body: RecordBody) => ep.me.consent.record(body)
    : (body: RecordBody) => ep.consent.record(props.userId!, body);
  const invalidateKeys = [props.me ? ['me', 'consent'] : ['user', props.userId, 'consent']];

  return (
    <div className="space-y-6">
      <Panel title={t('consent.title')}>
        <div className="border-b border-line px-4 py-2.5">
          <p className="measure text-sm text-ink3">{t('consent.lead')}</p>
        </div>
        {status.isPending ? (
          <Skeleton lines={5} />
        ) : status.error ? (
          <ErrorState error={status.error} onRetry={() => void status.refetch()} />
        ) : (
          <ul className="divide-y divide-line">
            {CHANNELS.map((c) => {
              const row = status.data?.channels.find((r) => r.channel === c);
              const s = row?.status ?? 'none';
              const tone = s === 'granted' ? 'text-ok' : s === 'withdrawn' ? 'text-held' : 'text-ink3';
              return (
                <li key={c} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{t(`channels.${c}`)}</p>
                    <p className={`flex items-center gap-1.5 text-sm ${tone}`}>
                      <Icon name={s === 'granted' ? 'checkCircle' : s === 'withdrawn' ? 'pause' : 'dot'} size={14} />
                      {t(`consent.${s}`)}
                      {row?.since ? <span className="text-ink3"> · {t('consent.since', { date: fmtDateTime(row.since) })}</span> : null}
                    </p>
                  </div>
                  {canWrite && (
                    <div className="flex gap-2">
                      <Button disabled={s === 'granted'} onClick={() => setAction({ channel: c, kind: 'grant' })}>
                        {t('consent.grant')}
                      </Button>
                      <Button disabled={s !== 'granted'} onClick={() => setAction({ channel: c, kind: 'withdraw' })}>
                        {t('consent.withdraw')}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title={t('consent.history')}>
        {history.isPending ? (
          <Skeleton />
        ) : history.error ? (
          <ErrorState error={history.error} onRetry={() => void history.refetch()} />
        ) : history.data && history.data.data.length === 0 ? (
          <EmptyState icon="shield" title={t('consent.emptyHistory')} />
        ) : history.data ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[44rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-ink3">
                    <th className="px-4 py-2 font-medium">{t('consent.colWhen')}</th>
                    <th className="py-2 pr-4 font-medium">{t('consent.colChannel')}</th>
                    <th className="py-2 pr-4 font-medium">{t('consent.colType')}</th>
                    <th className="py-2 pr-4 font-medium">{t('consent.colWording')}</th>
                    <th className="px-4 py-2 font-medium">{t('consent.colFrom')}</th>
                  </tr>
                </thead>
                <tbody>
                  {history.data.data.map((r) => (
                    <tr key={r.id} className="border-b border-line align-top last:border-0">
                      <td className="whitespace-nowrap px-4 py-2.5 tnum">{fmtDateTime(r.granted_at)}</td>
                      <td className="whitespace-nowrap py-2.5 pr-4">{t(`channels.${r.channel as 'sms'}`, { defaultValue: r.channel })}</td>
                      <td className="whitespace-nowrap py-2.5 pr-4">{t(`consent.types.${r.consent_type as 'OPT_IN'}`, { defaultValue: r.consent_type })}</td>
                      <td className="max-w-sm py-2.5 pr-4 text-ink2">{r.consent_text}</td>
                      <td className="px-4 py-2.5 tnum text-ink3">{r.ip_address ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={history.data.meta.page} totalPages={history.data.meta.total_pages ?? 1} total={history.data.meta.total} onPage={setPage} />
          </>
        ) : null}
      </Panel>

      <RecordDialog action={action} onClose={() => setAction(null)} recordFn={recordFn} invalidateKeys={invalidateKeys} />
    </div>
  );
}
