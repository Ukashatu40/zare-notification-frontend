import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { Icon } from '@/components/Icon';
import { Wordmark } from '@/components/AppShell';
import { LanguageSwitcher, ThemeSwitcher } from '@/components/Preferences';
import { Toaster } from '@/components/ui';
import { useMe } from '@/hooks/useApi';

const TABS = [
  { to: '/portal', key: 'inbox', end: true },
  { to: '/portal/preferences', key: 'preferences', end: false },
  { to: '/portal/consent', key: 'consent', end: false },
] as const;

/**
 * The whole shell for a signed-in end user: no ops navigation (Live feed, DLQ,
 * Analytics, …) exists here at all — those routes are 403 for a USER token
 * anyway, so there is nothing to hide, only nothing to show.
 */
export default function PortalShell() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const me = useMe();

  return (
    <div className="min-h-dvh">
      <a href="#portal-main" className="sr-only-focusable fixed left-3 top-3 z-50 rounded-md bg-dye px-3 py-2 text-on-dye">
        {t('app.skip')}
      </a>

      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Wordmark />
          <div className="flex items-center gap-4">
            {me.data && <span className="hidden text-sm text-ink2 sm:inline">{me.data.name}</span>}
            <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-ink2 hover:bg-sunken hover:text-ink">
              <Icon name="logout" size={16} />
              {t('portal.signOut')}
            </button>
          </div>
        </div>
        <nav aria-label={t('portal.appName')} className="mx-auto flex max-w-3xl gap-1 px-4 sm:px-8">
          {TABS.map((tab) => (
            <NavLink
              key={tab.key}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `-mb-px border-b-2 px-3.5 py-2 text-base ${isActive ? 'border-dye font-medium text-ink' : 'border-transparent text-ink2 hover:text-ink'}`
              }
            >
              {t(`portal.nav.${tab.key}`)}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id="portal-main" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-6 sm:px-8">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-3xl space-y-3 px-4 py-8 sm:px-8">
        <LanguageSwitcher />
        <ThemeSwitcher />
      </footer>

      <Toaster />
    </div>
  );
}
