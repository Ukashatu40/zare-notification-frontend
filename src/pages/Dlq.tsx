import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import { FAILURE_CLASSES, type DlqEntry } from '@/api/schemas';
import { useCan } from '@/auth/AuthProvider';
import { Button, Dialog, EmptyState, ErrorState, PageHeader, Pagination, Panel, Select, Skeleton, toast } from '@/components/ui';
import { useDlq, useInvalidatingMutation } from '@/hooks/useApi';
import { errorMessage } from '@/lib/errors';
import { fmtDateTime } from '@/lib/format';

const KIND_TONE: Record<string, string> = {
  TRANSIENT: 'bg-held-wash text-held',
  PERMANENT: 'bg-bad-wash text-bad',
  CONFIGURATION: 'bg-dye-wash text-dye',
};

export default function Dlq() {
  const { t } = useTranslation();
  const canResolve = useCan('dlqResolve');
  const [cls, setCls] = useState('');
  const [page, setPage] = useState(1);
  const [discarding, setDiscarding] = useState<DlqEntry | null>(null);
  const { data, error, isPending, refetch, isPlaceholderData } = useDlq(cls, page);
  const resolve = useInvalidatingMutation(
    ({ id, action }: { id: string; action: 'retry' | 'discard' }) => ep.dlq.resolve(id, action),
    [['dlq']],
  );

  const act = (entry: DlqEntry, action: 'retry' | 'discard') =>
    resolve.mutate(
      { id: entry.id, action },
      {
        onSuccess: () => {
          toast(action === 'retry' ? t('dlq.retried') : t('dlq.discarded'));
          setDiscarding(null);
        },
        onError: (e) => toast(errorMessage(t, e).text, 'bad'),
      },
    );

  return (
    <>
      <PageHeader
        title={t('dlq.title')}
        lead={t('dlq.lead')}
        actions={
          <label className="flex items-center gap-2 text-sm text-ink2">
            {t('dlq.filter')}
            <Select
              value={cls}
              onChange={(e) => {
                setCls(e.target.value);
                setPage(1);
              }}
              className="!w-auto"
            >
              <option value="">{t('dlq.all')}</option>
              {FAILURE_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {t(`dlq.${c}`)}
                </option>
              ))}
            </Select>
          </label>
        }
      />
      {!canResolve && <p className="mb-4 text-sm text-held">{t('dlq.adminOnly')}</p>}

      <Panel>
        {isPending ? (
          <Skeleton lines={6} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : data && data.data.length === 0 ? (
          <EmptyState icon="checkCircle" title={t('dlq.empty')} hint={t('dlq.emptyHint')} />
        ) : data ? (
          <div className={isPlaceholderData ? 'opacity-60' : ''}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-ink3">
                    <th className="px-4 py-2 font-medium">{t('dlq.colWhen')}</th>
                    <th className="py-2 font-medium">{t('dlq.colEvent')}</th>
                    <th className="py-2 font-medium">{t('dlq.colWhy')}</th>
                    <th className="py-2 font-medium">{t('dlq.colKind')}</th>
                    <th className="py-2 text-right font-medium">{t('dlq.colRetries')}</th>
                    {canResolve && <th className="px-4 py-2 font-medium">{t('dlq.colActions')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((d) => {
                    const kind = d.failure_class ?? '';
                    const known = (FAILURE_CLASSES as readonly string[]).includes(kind);
                    return (
                      <tr key={d.id} className="border-b border-line align-top last:border-0">
                        <td className="whitespace-nowrap px-4 py-3 tnum text-ink2">{fmtDateTime(d.created_at)}</td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          <Link to={`/notifications/${d.notification_id}`} className="font-medium text-dye underline-offset-2 hover:underline">
                            {d.notification?.event_type ?? '–'}
                          </Link>
                          {d.notification && <p className="text-ink3">{t(`channels.${d.notification.channel as 'sms'}`, { defaultValue: d.notification.channel })}</p>}
                        </td>
                        <td className="max-w-xs py-3 pr-4 text-ink2">{d.failure_reason}</td>
                        <td className="py-3">
                          {known ? (
                            <span title={t(`dlq.${kind as 'TRANSIENT'}_hint`)} className={`inline-block rounded-sm px-2 py-0.5 font-medium ${KIND_TONE[kind]}`}>
                              {t(`dlq.${kind as 'TRANSIENT'}`)}
                            </span>
                          ) : (
                            '–'
                          )}
                        </td>
                        <td className="py-3 text-right tnum">{d.retry_count}</td>
                        {canResolve && (
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="flex gap-2">
                              <Button icon="retry" onClick={() => act(d, 'retry')} disabled={resolve.isPending}>
                                {t('dlq.retry')}
                              </Button>
                              <Button variant="quiet" icon="trash" onClick={() => setDiscarding(d)} disabled={resolve.isPending}>
                                {t('dlq.discard')}
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={data.meta.page} totalPages={data.meta.total_pages ?? 1} total={data.meta.total} onPage={setPage} />
          </div>
        ) : null}
      </Panel>

      <Dialog open={discarding !== null} onClose={() => setDiscarding(null)} title={t('dlq.confirmTitle')}>
        <p className="text-ink2">{t('dlq.confirmBody')}</p>
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={() => setDiscarding(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" icon="trash" busy={resolve.isPending} onClick={() => discarding && act(discarding, 'discard')}>
            {t('dlq.discard')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
