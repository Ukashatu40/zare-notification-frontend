import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { PERMISSIONS, useAuth, type Permission } from '@/auth/AuthProvider';
import { Icon, type IconName } from './Icon';
import { LanguageSwitcher, ThemeSwitcher } from './Preferences';
import { Toaster } from './ui';

interface NavItem {
  to: string;
  icon: IconName;
  label: 'live' | 'find' | 'users' | 'dlq' | 'analytics' | 'compliance' | 'events' | 'preview' | 'system';
  needs?: Permission;
}

const NAV: NavItem[] = [
  { to: '/live', icon: 'live', label: 'live', needs: 'live' },
  { to: '/notifications', icon: 'search', label: 'find' },
  { to: '/users', icon: 'users', label: 'users' },
  { to: '/dlq', icon: 'alert', label: 'dlq', needs: 'dlqView' },
  { to: '/analytics', icon: 'chart', label: 'analytics', needs: 'analytics' },
  { to: '/compliance', icon: 'shield', label: 'compliance', needs: 'audit' },
  { to: '/events', icon: 'send', label: 'events', needs: 'ingest' },
  { to: '/preview', icon: 'eye', label: 'preview' },
  { to: '/system', icon: 'pulse', label: 'system' },
];

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="fill-ink" />
        <path d="M6 22c5 0 5-12 10-12s5 12 10 12" fill="none" className="stroke-dye" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="6" cy="22" r="2.4" className="fill-paper" />
        <circle cx="26" cy="22" r="2.4" className="fill-paper" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-ink">Zare</span>
    </span>
  );
}

export function AppShell() {
  const { t } = useTranslation();
  const { role, signOut } = useAuth();
  const { pathname } = useLocation();
  // The drawer belongs to the page it was opened on, so navigating closes it without an effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean | ((c: boolean) => boolean)) =>
    setOpenAt((typeof v === 'function' ? v(open) : v) ? pathname : null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenAt(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const items = NAV.filter((n) => !n.needs || (role && (PERMISSIONS[n.needs] as readonly string[]).includes(role)));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-50 rounded-md bg-dye px-3 py-2 text-on-dye">
        {t('app.skip')}
      </a>

      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5 lg:hidden">
        <Wordmark />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-ink2 hover:bg-sunken"
        >
          <Icon name={open ? 'x' : 'menu'} />
          {t('nav.menu')}
        </button>
      </header>

      {open && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

      <aside
        id="sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-surface transition-transform lg:sticky lg:top-0 lg:h-dvh lg:w-auto lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="hidden px-5 pb-2 pt-6 lg:block">
          <Wordmark />
          <p className="mt-1 text-sm text-ink3">{t('app.tagline')}</p>
        </div>

        <nav aria-label={t('app.tagline')} className="flex-1 overflow-y-auto px-3 py-4">
          {/* the thread: a line the nav items are knotted onto */}
          <ul className="relative ml-2 space-y-0.5 border-l-2 border-line">
            {items.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  className={({ isActive }) =>
                    `relative -ml-[2px] flex items-center gap-3 border-l-2 py-2 pl-4 pr-3 text-base transition-colors ${
                      isActive ? 'border-dye font-medium text-ink' : 'border-transparent text-ink2 hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[6px] size-2.5 rounded-full ring-4 ring-surface ${isActive ? 'bg-dye' : 'bg-line2'}`}
                      />
                      <Icon name={n.icon} size={17} className={isActive ? 'text-dye' : ''} />
                      {t(`nav.${n.label}`)}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-line p-4">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="rounded-sm bg-dye-wash px-2 py-0.5 text-sm font-medium text-dye">{role ? t(`roles.${role}`) : ''}</span>
            <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-ink2 hover:bg-sunken hover:text-ink">
              <Icon name="logout" size={16} />
              {t('common.signOut')}
            </button>
          </div>
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="min-w-0 px-4 py-6 sm:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
      <Toaster />
    </div>
  );
}
