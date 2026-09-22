import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, PageHeader, Pagination, Panel, Skeleton, TextInput } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useUsers } from '@/hooks/useApi';
import { useDebounced } from '@/lib/useDebounced';
import { fmtDateTime, shortId } from '@/lib/format';
import { useRecentUsers } from '@/lib/recentUsers';

export default function Users() {
  const { t } = useTranslation();
  const recent = useRecentUsers();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounced(query.trim(), 300);
  const { data, error, isPending, refetch, isPlaceholderData } = useUsers(search, page);

  return (
    <>
      <PageHeader title={t('users.title')} lead={t('users.lead')} />

      <div className="relative mb-6 max-w-xl">
        <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink3" />
        <TextInput
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder={t('users.searchPlaceholder')}
          spellCheck={false}
          autoComplete="off"
          aria-label={t('users.searchPlaceholder')}
          className="!pl-10"
        />
      </div>

      <Panel>
        {isPending ? (
          <Skeleton lines={6} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : data && data.data.length === 0 ? (
          <EmptyState icon="users" title={t('users.noResults', { query: search })} hint={t('users.noResultsHint')} />
        ) : data ? (
          <div className={isPlaceholderData ? 'opacity-60' : ''}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-ink3">
                    <th className="px-4 py-2 font-medium">{t('users.colName')}</th>
                    <th className="py-2 font-medium">{t('users.colMarket')}</th>
                    <th className="py-2 font-medium">{t('users.colLanguage')}</th>
                    <th className="py-2 font-medium">{t('users.colAccountType')}</th>
                    <th className="px-4 py-2 font-medium">{t('notification.created')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((u) => (
                    <tr key={u.id} className="border-b border-line last:border-0 hover:bg-sunken">
                      <td className="px-4 py-2.5">
                        <Link to={`/users/${u.id}`} className="font-medium text-dye underline-offset-2 hover:underline">
                          {u.name}
                        </Link>
                        <p className="tnum text-xs text-ink3">{shortId(u.id)}</p>
                      </td>
                      <td className="py-2.5 uppercase text-ink2">{u.market}</td>
                      <td className="py-2.5 uppercase text-ink2">{u.language}</td>
                      <td className="py-2.5 text-ink2">{u.account_type}</td>
                      <td className="px-4 py-2.5 tnum text-ink3">{fmtDateTime(u.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.meta.page} totalPages={data.meta.total_pages ?? 1} total={data.meta.total} onPage={setPage} />
          </div>
        ) : null}
      </Panel>

      {recent.length > 0 && (
        <Panel title={t('users.recent')} className="mt-8 max-w-xl">
          <ul className="divide-y divide-line">
            {recent.map((r) => (
              <li key={r}>
                <Link to={`/users/${r}`} className="block px-4 py-2.5 tnum text-dye hover:bg-sunken">
                  {r}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
