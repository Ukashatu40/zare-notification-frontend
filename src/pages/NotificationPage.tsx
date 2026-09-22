import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import type { NotificationDetail } from '@/api/schemas';
import { useCan } from '@/auth/AuthProvider';
import { Icon } from '@/components/Icon';
import { StateBadge } from '@/components/StateBadge';
import { Thread } from '@/components/Thread';
import { Button, CopyText, ErrorState, PageHeader, Panel, Skeleton, toast } from '@/components/ui';
import { keys, useInvalidatingMutation, useNotification } from '@/hooks/useApi';
import { errorMessage } from '@/lib/errors';
import { fmtDateTime, fmtMs, shortId } from '@/lib/format';
import { toneOf } from '@/components/status';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-3 py-2 sm:grid-cols-[12rem_1fr]">
      <dt className="text-ink2">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function Compliance({ c }: { c: NonNullable<NotificationDetail['compliance']> }) {
  const { t } = useTranslation();
  return (
    <dl className="divide-y divide-line px-4">
      <Row label={t('notification.dnd')}>
        {c.dnd_checked ? (
          <>
            {t('notification.dndChecked')}
            {c.dnd_result ? ` · ${t('notification.dndResult')}: ${c.dnd_result}` : ''}
          </>
        ) : (
          t('notification.dndNotChecked')
        )}
      </Row>
      {c.classification && <Row label={t('notification.classification')}>{c.classification}</Row>}
      <Row label={t('notification.override')}>{c.regulatory_override ? t('notification.overrideYes') : t('notification.overrideNo')}</Row>
      {c.frequency_cap_checked !== undefined && (
        <Row label={t('notification.cap')}>
          {c.frequency_cap_checked ? `${t('notification.dndChecked')} · ${t('notification.capResult')}: ${c.frequency_cap_result ?? '–'}` : t('notification.dndNotChecked')}
        </Row>
      )}
    </dl>
  );
}

function History({ entries }: { entries: NotificationDetail['state_history'] }) {
  const { t } = useTranslation();
  return (
    <ol className="relative ml-5 border-l-2 border-line py-2">
      {entries.map((h, i) => {
        const tone = toneOf(h.status);
        const dot = tone === 'ok' ? 'bg-ok' : tone === 'held' ? 'bg-held' : tone === 'bad' ? 'bg-bad' : 'bg-dye';
        const meta = Object.entries(h.metadata ?? {}).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v));
        return (
          <li key={`${h.timestamp}-${i}`} className="relative pb-4 pl-6 last:pb-1">
            <span className={`absolute -left-[7px] top-1.5 size-3 rounded-full ring-4 ring-surface ${dot}`} aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StateBadge status={h.status} />
              <span className="tnum text-sm text-ink3">{fmtDateTime(h.timestamp)}</span>
              {h.actor && <span className="text-sm text-ink3">{t('notification.by', { actor: h.actor })}</span>}
            </div>
            {meta.length > 0 && (
              <p className="mt-1 break-words text-sm text-ink3">
                {meta.map(([k, v]) => `${k}: ${String(v)}`).join(' · ')}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function NotificationPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const { data: n, error, isPending, refetch } = useNotification(id);
  const canMarkRead = useCan('markRead');
  const markRead = useInvalidatingMutation((userId: string) => ep.notifications.markRead(id, userId), [keys.notification(id)]);

  if (isPending) return <Skeleton lines={8} />;
  if (error || !n) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const content = n.rendered_content ?? {};
  const text = (k: string) => (typeof content[k] === 'string' ? (content[k] as string) : null);

  return (
    <>
      <PageHeader
        title={t('notification.title', { id: shortId(n.notification_id) })}
        lead={`${n.event_type} · ${t(`channels.${n.channel as 'sms'}`, { defaultValue: n.channel })}`}
        actions={
          canMarkRead && n.status === 'DELIVERED' ? (
            <Button
              icon="check"
              busy={markRead.isPending}
              onClick={() =>
                markRead.mutate(n.user_id, {
                  onSuccess: () => toast(t('notification.markedRead')),
                  onError: (e) => toast(errorMessage(t, e).text, 'bad'),
                })
              }
            >
              {t('notification.markRead')}
            </Button>
          ) : undefined
        }
      />

      <div className="space-y-6">
        <Panel title={t('notification.journey')} className="overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <Thread status={n.status} size="full" />
            <StateBadge status={n.status} />
          </div>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={t('notification.details')}>
            <dl className="divide-y divide-line px-4">
              <Row label={t('notification.user')}>
                <Link to={`/users/${n.user_id}`} className="text-dye underline underline-offset-2">
                  {n.user_name ?? n.user_id}
                </Link>
                {n.user_name && <p className="tnum text-sm text-ink3">{n.user_id}</p>}
              </Row>
              <Row label={t('notification.provider')}>{n.provider ?? '–'}</Row>
              {n.external_id && <Row label={t('notification.externalId')}><CopyText value={n.external_id} /></Row>}
              <Row label={t('notification.attempts')}>{n.delivery_attempts ?? '–'}</Row>
              <Row label={t('notification.template')}>{n.template_id ?? '–'}</Row>
              <Row label={t('notification.priority')}>{t(`priority.${String(n.priority) as '1'}`, { defaultValue: String(n.priority) })}</Row>
              <Row label={t('notification.latency')}>{n.latency_ms ? fmtMs(n.latency_ms) : '–'}</Row>
              <Row label={t('notification.created')}>{fmtDateTime(n.created_at)}</Row>
              <Row label={t('notification.delivered')}>{fmtDateTime(n.delivered_at)}</Row>
              {n.correlation_id && <Row label={t('notification.correlation')}><CopyText value={n.correlation_id} display={shortId(n.correlation_id)} /></Row>}
            </dl>
          </Panel>

          <div className="space-y-6">
            {n.compliance && (
              <Panel title={t('notification.compliance')}>
                <Compliance c={n.compliance} />
              </Panel>
            )}
            <Panel title={t('notification.content')}>
              {text('body') || text('title') || text('subject') ? (
                <dl className="divide-y divide-line px-4">
                  {text('subject') && <Row label={t('notification.subject')}>{text('subject')}</Row>}
                  {text('title') && <Row label={t('notification.contentTitle')}>{text('title')}</Row>}
                  {text('body') && <Row label={t('notification.body')}><span className="whitespace-pre-wrap">{text('body')}</span></Row>}
                </dl>
              ) : (
                <p className="flex items-center gap-2 px-4 py-4 text-ink2">
                  <Icon name="inbox" size={16} />
                  {t('notification.noContent')}
                </p>
              )}
            </Panel>
          </div>
        </div>

        <Panel title={t('notification.history')}>
          <History entries={n.state_history} />
        </Panel>

        <Link to={`/users/${n.user_id}`} className="inline-flex items-center gap-1.5 text-dye underline underline-offset-2">
          {t('notification.moreForUser')}
        </Link>
      </div>
    </>
  );
}
