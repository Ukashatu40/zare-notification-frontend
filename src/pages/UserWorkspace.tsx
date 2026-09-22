import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Consent } from '@/features/users/Consent';
import { Inbox } from '@/features/users/Inbox';
import { Preferences } from '@/features/users/Preferences';
import { Privacy } from '@/features/users/Privacy';
import { CopyText, EmptyState, PageHeader } from '@/components/ui';
import { isUuid, shortId } from '@/lib/format';
import { rememberUser } from '@/lib/recentUsers';

const TABS = [
  { to: '', key: 'inbox', end: true },
  { to: '/preferences', key: 'preferences' },
  { to: '/consent', key: 'consent' },
  { to: '/privacy', key: 'privacy' },
] as const;

export default function UserWorkspace() {
  const { t } = useTranslation();
  const { userId = '' } = useParams();
  const valid = isUuid(userId);

  useEffect(() => {
    if (valid) rememberUser(userId);
  }, [valid, userId]);

  if (!valid) return <EmptyState icon="users" title={t('users.invalid')} />;

  return (
    <>
      <PageHeader title={t('workspace.viewing', { id: shortId(userId) })} lead={undefined} actions={<CopyText value={userId} display={userId} />} />
      <nav aria-label={t('workspace.viewing', { id: shortId(userId) })} className="mb-6 flex gap-1 border-b border-line">
        {TABS.map((tab) => (
          <NavLink
            key={tab.key}
            to={`/users/${userId}${tab.to}`}
            end={'end' in tab}
            className={({ isActive }) =>
              `-mb-px border-b-2 px-3.5 py-2 text-base ${isActive ? 'border-dye font-medium text-ink' : 'border-transparent text-ink2 hover:text-ink'}`
            }
          >
            {t(`workspace.${tab.key}`)}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Inbox userId={userId} />} />
        <Route path="preferences" element={<Preferences userId={userId} />} />
        <Route path="consent" element={<Consent userId={userId} />} />
        <Route path="privacy" element={<Privacy userId={userId} />} />
        <Route path="*" element={<Navigate to="." replace />} />
      </Routes>
    </>
  );
}
