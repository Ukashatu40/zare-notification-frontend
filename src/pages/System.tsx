import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { ErrorState, PageHeader, Panel, Skeleton } from '@/components/ui';
import { useHealth } from '@/hooks/useApi';
import { fmtTime } from '@/lib/format';

const KNOWN = ['database', 'redis', 'kafka', 'rabbitmq', 'providers'] as const;

function duration(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return [d && `${d}d`, (d || h) && `${h}h`, `${m}m`].filter(Boolean).join(' ');
}

export default function System() {
  const { t } = useTranslation();
  const { data, error, isPending, refetch, dataUpdatedAt } = useHealth();

  const overall = data?.status === 'healthy' ? 'healthy' : data?.status === 'degraded' ? 'degraded' : 'unhealthy';
  const tone = overall === 'healthy' ? 'text-ok' : overall === 'degraded' ? 'text-held' : 'text-bad';

  return (
    <>
      <PageHeader title={t('system.title')} lead={t('system.lead')} />
      <Panel>
        {isPending ? (
          <Skeleton />
        ) : error && !data ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : data ? (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line px-4 py-4">
              <p className={`flex items-center gap-2 font-display text-2xl font-bold ${tone}`}>
                <Icon name={overall === 'healthy' ? 'checkCircle' : 'alert'} size={24} />
                {t(`system.${overall}`)}
              </p>
              <p className="text-sm text-ink3">
                {t('system.uptime', { duration: duration(data.uptime) })}
                {data.version ? ` · ${t('system.version', { version: data.version })}` : ''} · {t('system.checked', { time: fmtTime(dataUpdatedAt) })}
              </p>
            </div>
            <ul className="divide-y divide-line">
              {Object.entries(data.components)
                .toSorted(([a], [b]) => KNOWN.indexOf(a as (typeof KNOWN)[number]) - KNOWN.indexOf(b as (typeof KNOWN)[number]))
                .map(([name, c]) => {
                  // The backend reports up | degraded | down. Degraded (e.g. a
                  // provider's circuit breaker is open) still serves traffic.
                  const state = c.status === 'up' ? 'up' : c.status === 'degraded' ? 'degraded' : 'down';
                  const detail = state !== 'up' && typeof c.detail === 'string' ? c.detail : undefined;
                  return (
                    <li key={name} className="flex items-center justify-between gap-4 px-4 py-3">
                      <span className="min-w-0">
                        {(KNOWN as readonly string[]).includes(name) ? t(`system.components.${name as (typeof KNOWN)[number]}`) : name}
                        {detail && <span className="block break-words font-mono text-xs text-ink3">{detail}</span>}
                      </span>
                      <span className="flex shrink-0 items-center gap-4">
                        {c.responseTimeMs !== undefined && <span className="tnum text-sm text-ink3">{t('system.response', { ms: c.responseTimeMs })}</span>}
                        <span
                          className={`inline-flex w-28 items-center gap-1.5 text-sm font-medium ${
                            state === 'up' ? 'text-ok' : state === 'degraded' ? 'text-held' : 'text-bad'
                          }`}
                        >
                          <Icon name={state === 'up' ? 'checkCircle' : 'alert'} size={15} />
                          {t(`system.${state === 'degraded' ? 'componentDegraded' : state}`)}
                        </span>
                      </span>
                    </li>
                  );
                })}
            </ul>
          </>
        ) : null}
      </Panel>
    </>
  );
}
