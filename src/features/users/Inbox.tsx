import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { StateBadge } from '@/components/StateBadge';
import { Thread } from '@/components/Thread';
import { EmptyState, ErrorState, Pagination, Panel, Skeleton } from '@/components/ui';
import { useMyNotifications, useUserNotifications } from '@/hooks/useApi';
import { fmtDateTime } from '@/lib/format';
import { useStateStream } from '@/realtime/socket';

/**
 * Shows a user's notifications. Either an ops view of someone else's inbox
 * (`userId`), or the signed-in end user's own (`me`) — same UI, different data
 * source, since the ops and self-service APIs are separate endpoints with
 * separate role gates (see src/portal/). Row links to the detail page only
 * appear in ops mode: that page is ADMIN/OPERATOR/SERVICE-only.
 */
type InboxProps = { userId: string; me?: false } | { userId?: undefined; me: true };

export function Inbox(props: InboxProps) {
  const { t } = useTranslation();
  const { role } = useAuth();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const opsQuery = useUserNotifications(props.userId ?? '', page, { enabled: !props.me });
  const myQuery = useMyNotifications(page, { enabled: props.me === true });
  const { data, error, isPending, refetch, isPlaceholderData } = props.me ? myQuery : opsQuery;

  // Only ADMIN and OPERATOR may subscribe to someone else's stream; the portal
  // has no socket access at all (the dashboard gateway is ops-only) — both fall
  // back to the 30s poll above.
  const canStream = !props.me && (role === 'ADMIN' || role === 'OPERATOR');
  const timer = useRef<number | undefined>(undefined);
  const invalidateKey = props.me ? ['me', 'notifications'] : ['user', props.userId, 'notifications'];
  // canStream is always false in `me` mode, so this scope is never actually used — see above.
  const status = useStateStream(
    { userId: props.userId ?? '' },
    () => {
      // A notification moves through several states in milliseconds: coalesce into one refetch.
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void qc.invalidateQueries({ queryKey: invalidateKey }), 400);
    },
    canStream,
  );

  return (
    <Panel>
      <p className="border-b border-line px-4 py-2.5 text-sm text-ink3" role="status">
        {props.me
          ? t('inbox.myPolling')
          : status === 'live'
            ? t('inbox.live')
            : status === 'connecting'
              ? t('inbox.connecting')
              : t('inbox.polling')}
      </p>
      {isPending ? (
        <Skeleton lines={6} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data && data.data.length === 0 ? (
        <EmptyState title={t('inbox.empty')} hint={t('inbox.emptyHint')} />
      ) : data ? (
        <div className={isPlaceholderData ? 'opacity-60' : ''}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink3">
                  <th className="px-4 py-2 font-medium">{t('inbox.event')}</th>
                  <th className="py-2 font-medium">{t('inbox.channel')}</th>
                  <th className="py-2 font-medium">{t('inbox.status')}</th>
                  <th className="py-2 font-medium" aria-hidden="true" />
                  <th className="px-4 py-2 font-medium">{t('inbox.when')}</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((n) => (
                  <tr key={n.id} className="border-b border-line last:border-0 hover:bg-sunken">
                    <td className="px-4 py-2.5 font-medium">
                      {props.me ? (
                        n.event_type
                      ) : (
                        <Link to={`/notifications/${n.id}`} className="text-dye underline-offset-2 hover:underline">
                          {n.event_type}
                        </Link>
                      )}
                    </td>
                    <td className="py-2.5 text-ink2">{t(`channels.${n.channel as 'sms'}`, { defaultValue: n.channel })}</td>
                    <td className="py-2.5">
                      <StateBadge status={n.status} />
                    </td>
                    <td className="py-2.5 pr-3">
                      <Thread status={n.status} />
                    </td>
                    <td className="px-4 py-2.5 tnum text-ink2">{fmtDateTime(n.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.meta.page} totalPages={data.meta.total_pages ?? 1} total={data.meta.total} onPage={setPage} />
        </div>
      ) : null}
    </Panel>
  );
}
