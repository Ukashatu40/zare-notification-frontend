import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BarList, ChartFrame, LineChart, Meter, Stat, type BarRow } from '@/components/charts';
import { EmptyState, ErrorState, PageHeader, Panel, Select, Skeleton } from '@/components/ui';
import { useOptOut, usePerformance, useRates, useRealtime } from '@/hooks/useApi';
import { fmtMs, fmtNumber, fmtPercent, intlLocale } from '@/lib/format';

const PERIODS = ['1d', '7d', '30d', '90d'] as const;
const PRIORITY_RANK = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const CHANNEL_ORDER = ['sms', 'email', 'push', 'whatsapp', 'in_app'];

function shortDay(x: string): string {
  return new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short' }).format(new Date(x));
}

export default function Analytics() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('7d');
  const realtime = useRealtime();
  const rates = useRates(period);
  const perf = usePerformance(period);
  const optOut = useOptOut(period === '1d' ? '7d' : period);

  const channelName = (c: string) => (CHANNEL_ORDER.includes(c) ? t(`channels.${c as 'sms'}`) : c);

  const channelRows: BarRow[] = rates.data
    ? Object.entries(rates.data.by_channel)
        .toSorted(([, a], [, b]) => b.rate - a.rate)
        .map(([c, r]) => ({
          key: c,
          label: channelName(c),
          value: r.rate,
          display: fmtPercent(r.rate),
          detail: t('analytics.detail', { sent: fmtNumber(r.sent), delivered: fmtNumber(r.delivered) }),
        }))
    : [];
  const priorityRows: BarRow[] = rates.data
    ? Object.entries(rates.data.by_priority)
        .toSorted(([a], [b]) => PRIORITY_RANK.indexOf(a) - PRIORITY_RANK.indexOf(b))
        .map(([p, r]) => ({
          key: p,
          label: p.charAt(0) + p.slice(1).toLowerCase(),
          value: r.rate,
          display: fmtPercent(r.rate),
          detail:
            t('analytics.detail', { sent: fmtNumber(r.sent), delivered: fmtNumber(r.delivered) }) +
            (r.p99_latency_ms ? ` · ${t('analytics.p99', { ms: fmtMs(r.p99_latency_ms) })}` : ''),
        }))
    : [];

  const rt = realtime.data;

  return (
    <>
      <PageHeader
        title={t('analytics.title')}
        lead={t('analytics.lead')}
        actions={
          <label className="flex items-center gap-2 text-sm text-ink2">
            {t('analytics.period')}
            <Select value={period} onChange={(e) => setPeriod(e.target.value as (typeof PERIODS)[number])} className="!w-auto">
              {PERIODS.map((p) => (
                <option key={p} value={p}>
                  {t(`analytics.p${p.slice(0, -1)}` as 'analytics.p7')}
                </option>
              ))}
            </Select>
          </label>
        }
      />

      <Panel title={t('analytics.lastHour')} className="mb-6">
        {realtime.isPending ? (
          <Skeleton lines={2} />
        ) : realtime.error ? (
          <ErrorState error={realtime.error} onRetry={() => void realtime.refetch()} />
        ) : rt ? (
          <div className="grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
            <Stat label={t('analytics.delivered')} value={fmtNumber(rt.delivered_last_hour)} tone={rt.delivered_last_hour > 0 ? 'ok' : undefined} />
            <Stat label={t('analytics.failed')} value={fmtNumber(rt.failed_last_hour)} tone={rt.failed_last_hour > 0 ? 'bad' : undefined} />
            <Stat label={t('analytics.capped')} value={fmtNumber(rt.capped_last_hour)} />
            <Stat label={t('analytics.dnd')} value={fmtNumber(rt.dnd_blocked_last_hour)} />
            <Stat label={t('analytics.rate')} value={fmtPercent(rt.delivery_rate_last_hour)} />
          </div>
        ) : null}
      </Panel>

      {rates.isPending ? (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      ) : rates.error ? (
        <Panel>
          <ErrorState error={rates.error} onRetry={() => void rates.refetch()} />
        </Panel>
      ) : rates.data && rates.data.summary.total_sent === 0 ? (
        <Panel>
          <EmptyState icon="chart" title={t('analytics.noData')} hint={t('analytics.noDataHint')} />
        </Panel>
      ) : rates.data ? (
        <div className="space-y-6">
          <Panel>
            <div className="grid grid-cols-3 divide-x divide-line">
              <Stat label={t('analytics.sent')} value={fmtNumber(rates.data.summary.total_sent)} />
              <Stat label={t('analytics.delivered')} value={fmtNumber(rates.data.summary.total_delivered)} hint={fmtPercent(rates.data.summary.overall_delivery_rate)} />
              <Stat label={t('analytics.read')} value={fmtNumber(rates.data.summary.total_read)} hint={fmtPercent(rates.data.summary.overall_read_rate)} />
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel className="p-4">
              <ChartFrame
                title={t('analytics.byChannel')}
                table={{
                  head: [t('analytics.colChannel'), t('analytics.colSent'), t('analytics.colDelivered'), t('analytics.colRate')],
                  rows: Object.entries(rates.data.by_channel).map(([c, r]) => [channelName(c), fmtNumber(r.sent), fmtNumber(r.delivered), fmtPercent(r.rate)]),
                }}
              >
                <BarList rows={channelRows} max={1} />
              </ChartFrame>
            </Panel>
            <Panel className="p-4">
              <ChartFrame
                title={t('analytics.byPriority')}
                table={{
                  head: [t('analytics.colChannel'), t('analytics.colSent'), t('analytics.colDelivered'), t('analytics.colRate')],
                  rows: Object.entries(rates.data.by_priority).map(([p, r]) => [p.charAt(0) + p.slice(1).toLowerCase(), fmtNumber(r.sent), fmtNumber(r.delivered), fmtPercent(r.rate)]),
                }}
              >
                <BarList rows={priorityRows} max={1} />
              </ChartFrame>
            </Panel>
          </div>
        </div>
      ) : null}

      <Panel title={t('analytics.providers')} className="mt-6">
        {perf.isPending ? (
          <Skeleton />
        ) : perf.error ? (
          <ErrorState error={perf.error} onRetry={() => void perf.refetch()} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink3">
                  <th className="px-4 py-2 font-medium">{t('analytics.colProvider')}</th>
                  <th className="py-2 font-medium">{t('analytics.colChannel')}</th>
                  <th className="py-2 text-right font-medium">{t('analytics.colSent')}</th>
                  <th className="py-2 text-right font-medium">{t('analytics.colFailed')}</th>
                  <th className="px-4 py-2 font-medium">{t('analytics.colRate')}</th>
                  <th className="py-2 text-right font-medium">{t('analytics.colLatency')}</th>
                  <th className="px-4 py-2 text-right font-medium">{t('analytics.colTrips')}</th>
                </tr>
              </thead>
              <tbody>
                {(perf.data ?? []).map((r) => (
                  <tr key={`${r.channel}-${r.provider}`} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5 font-medium">{r.provider}</td>
                    <td className="py-2.5 text-ink2">{channelName(r.channel)}</td>
                    <td className="py-2.5 text-right tnum">{fmtNumber(r.sent)}</td>
                    <td className="py-2.5 text-right tnum">{fmtNumber(r.failed)}</td>
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-2">
                        <Meter ratio={r.delivery_rate} label={`${r.provider}: ${fmtPercent(r.delivery_rate)}`} />
                        <span className="tnum">{fmtPercent(r.delivery_rate)}</span>
                      </span>
                    </td>
                    <td className="py-2.5 text-right tnum">{r.avg_latency_ms ? fmtMs(r.avg_latency_ms) : '–'}</td>
                    <td className="px-4 py-2.5 text-right tnum">{fmtNumber(r.circuit_breaker_trips)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {optOut.data && optOut.data.length > 0 && (
          <>
            <Panel className="p-4">
              <ChartFrame
                title={t('analytics.optOuts')}
                table={{ head: [t('analytics.colDay'), t('analytics.optOuts')], rows: optOut.data.map((d) => [shortDay(d.date), fmtNumber(d.opt_outs)]) }}
              >
                <LineChart points={optOut.data.map((d) => ({ x: d.date, y: d.opt_outs }))} label={t('analytics.optOuts')} formatX={shortDay} />
              </ChartFrame>
            </Panel>
            <Panel className="p-4">
              <ChartFrame
                title={t('analytics.optIns')}
                table={{ head: [t('analytics.colDay'), t('analytics.optIns')], rows: optOut.data.map((d) => [shortDay(d.date), fmtNumber(d.opt_ins)]) }}
              >
                <LineChart points={optOut.data.map((d) => ({ x: d.date, y: d.opt_ins }))} label={t('analytics.optIns')} formatX={shortDay} />
              </ChartFrame>
            </Panel>
          </>
        )}
      </div>
    </>
  );
}
