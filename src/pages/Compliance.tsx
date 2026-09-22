import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import { Stat } from '@/components/charts';
import { Icon } from '@/components/Icon';
import { StateBadge } from '@/components/StateBadge';
import { EmptyState, ErrorState, Field, PageHeader, Pagination, Panel, Skeleton, TextInput } from '@/components/ui';
import { fmtDateTime, fmtNumber, shortId } from '@/lib/format';

type Tab = 'sms' | 'promo';
interface Range {
  from: string;
  to: string;
}

const range = (r: Range) => ({ from: r.from || undefined, to: r.to || undefined });

/** Shared chrome for both audits: a stats strip, the table, and paging. */
function AuditShell({
  loading,
  error,
  onRetry,
  stale,
  period,
  stats,
  head,
  empty,
  children,
  pager,
}: {
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  stale: boolean;
  period?: string;
  stats: ReactNode;
  head: ReactNode;
  empty: boolean;
  children: ReactNode;
  pager: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      {period && <p className="mb-3 text-sm text-ink3">{period}</p>}
      <Panel>
        {loading ? (
          <Skeleton lines={6} />
        ) : error ? (
          <ErrorState error={error} onRetry={onRetry} />
        ) : (
          <div className={stale ? 'opacity-60' : ''}>
            <div className="grid grid-cols-2 divide-line border-b border-line sm:grid-cols-3 sm:divide-x">{stats}</div>
            {empty ? (
              <EmptyState icon="shield" title={t('compliance.empty')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[48rem] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-ink3">{head}</tr>
                  </thead>
                  <tbody>{children}</tbody>
                </table>
              </div>
            )}
            {pager}
          </div>
        )}
      </Panel>
    </>
  );
}

const th = 'py-2 font-medium';

function Common({ id, eventType, userId, at, status }: { id: string; eventType: string; userId: string; at: string; status: string }) {
  return (
    <>
      <td className="whitespace-nowrap px-4 py-2.5 tnum text-ink2">{fmtDateTime(at)}</td>
      <td className="py-2.5">
        <Link to={`/notifications/${id}`} className="font-medium text-dye underline-offset-2 hover:underline">
          {eventType}
        </Link>
      </td>
      <td className="py-2.5">
        <Link to={`/users/${userId}`} className="tnum text-ink2 underline-offset-2 hover:underline">
          {shortId(userId)}
        </Link>
      </td>
      <td className="py-2.5">
        <StateBadge status={status} />
      </td>
    </>
  );
}

function SmsAudit({ r }: { r: Range }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['audit', 'sms', page, r.from, r.to],
    queryFn: () => ep.compliance.sms({ page, limit: 20, ...range(r) }),
    placeholderData: keepPreviousData,
  });
  const d = q.data;
  return (
    <AuditShell
      loading={q.isPending}
      error={q.error}
      onRetry={() => void q.refetch()}
      stale={q.isPlaceholderData}
      period={d && t('compliance.period', { start: fmtDateTime(d.period.start), end: fmtDateTime(d.period.end) })}
      stats={
        d && (
          <>
            <Stat label={t('compliance.smsTotal')} value={fmtNumber(d.summary.total_sms)} />
            <Stat label={t('compliance.smsUnchecked')} value={fmtNumber(d.summary.sent_without_dnd_check)} tone={d.summary.sent_without_dnd_check > 0 ? 'bad' : 'ok'} />
          </>
        )
      }
      head={
        <>
          <th className="px-4 py-2 font-medium">{t('compliance.colWhen')}</th>
          <th className={th}>{t('compliance.colEvent')}</th>
          <th className={th}>{t('compliance.colUser')}</th>
          <th className={th}>{t('compliance.colState')}</th>
          <th className={th}>{t('compliance.colDnd')}</th>
          <th className="px-4 py-2 font-medium">{t('compliance.colOverride')}</th>
        </>
      }
      empty={!d || d.data.length === 0}
      pager={d && <Pagination page={d.meta.page} totalPages={Math.max(1, Math.ceil(d.meta.total / d.meta.limit))} total={d.meta.total} onPage={setPage} />}
    >
      {d?.data.map((row) => (
        <tr key={row.id} className="border-b border-line last:border-0">
          <Common id={row.id} eventType={row.event_type} userId={row.user_id} at={row.created_at} status={row.status} />
          <td className="py-2.5">
            {row.dnd_checked ? (
              <span className="inline-flex items-center gap-1.5 text-ok">
                <Icon name="checkCircle" size={14} />
                {t('compliance.checked', { result: row.dnd_result ?? '–' })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-bad">
                <Icon name="alert" size={14} />
                {t('compliance.notChecked')}
              </span>
            )}
          </td>
          <td className="px-4 py-2.5 text-ink2">{row.regulatory_override ? t('compliance.override') : t('compliance.noOverride')}</td>
        </tr>
      ))}
    </AuditShell>
  );
}

function PromoAudit({ r }: { r: Range }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['audit', 'promo', page, r.from, r.to],
    queryFn: () => ep.compliance.promotional({ page, limit: 20, ...range(r) }),
    placeholderData: keepPreviousData,
  });
  const d = q.data;
  return (
    <AuditShell
      loading={q.isPending}
      error={q.error}
      onRetry={() => void q.refetch()}
      stale={q.isPlaceholderData}
      period={d && t('compliance.period', { start: fmtDateTime(d.period.start), end: fmtDateTime(d.period.end) })}
      stats={
        d && (
          <>
            <Stat label={t('compliance.promoTotal')} value={fmtNumber(d.summary.total_promotional)} />
            <Stat label={t('compliance.promoWith')} value={fmtNumber(d.summary.with_consent)} tone="ok" />
            <Stat label={t('compliance.promoWithout')} value={fmtNumber(d.summary.without_consent)} tone={d.summary.without_consent > 0 ? 'held' : undefined} />
          </>
        )
      }
      head={
        <>
          <th className="px-4 py-2 font-medium">{t('compliance.colWhen')}</th>
          <th className={th}>{t('compliance.colEvent')}</th>
          <th className={th}>{t('compliance.colUser')}</th>
          <th className={th}>{t('compliance.colState')}</th>
          <th className={th}>{t('compliance.colChannel')}</th>
          <th className="px-4 py-2 font-medium">{t('compliance.colConsent')}</th>
        </>
      }
      empty={!d || d.data.length === 0}
      pager={d && <Pagination page={d.meta.page} totalPages={Math.max(1, Math.ceil(d.meta.total / d.meta.limit))} total={d.meta.total} onPage={setPage} />}
    >
      {d?.data.map((row) => (
        <tr key={row.id} className="border-b border-line last:border-0">
          <Common id={row.id} eventType={row.event_type} userId={row.user_id} at={row.created_at} status={row.status} />
          <td className="py-2.5 text-ink2">{t(`channels.${row.channel as 'sms'}`, { defaultValue: row.channel })}</td>
          <td className="px-4 py-2.5">
            {row.consent_missing ? (
              <span className="inline-flex items-center gap-1.5 text-held">
                <Icon name="pause" size={14} />
                {t('compliance.missing')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-ok">
                <Icon name="checkCircle" size={14} />
                {t('compliance.present')}
              </span>
            )}
          </td>
        </tr>
      ))}
    </AuditShell>
  );
}

export default function Compliance() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('sms');
  const [r, setR] = useState<Range>({ from: '', to: '' });

  return (
    <>
      <PageHeader title={t('compliance.title')} lead={t('compliance.lead')} />

      <div role="tablist" className="mb-6 flex gap-1 border-b border-line">
        {(['sms', 'promo'] as const).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-3.5 py-2 text-base ${tab === k ? 'border-dye font-medium text-ink' : 'border-transparent text-ink2 hover:text-ink'}`}
          >
            {k === 'sms' ? t('compliance.tabSms') : t('compliance.tabPromo')}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <div className="w-44">
          <Field label={t('compliance.from')}>
            {({ id }) => <TextInput id={id} type="date" value={r.from} max={r.to || undefined} onChange={(e) => setR({ ...r, from: e.target.value })} />}
          </Field>
        </div>
        <div className="w-44">
          <Field label={t('compliance.to')}>
            {({ id }) => <TextInput id={id} type="date" value={r.to} min={r.from || undefined} onChange={(e) => setR({ ...r, to: e.target.value })} />}
          </Field>
        </div>
      </div>

      {tab === 'sms' ? <SmsAudit key={`${r.from}|${r.to}`} r={r} /> : <PromoAudit key={`${r.from}|${r.to}`} r={r} />}
    </>
  );
}
