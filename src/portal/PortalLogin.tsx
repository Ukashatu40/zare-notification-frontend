import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { Wordmark } from '@/components/AppShell';
import { LanguageSwitcher, ThemeSwitcher } from '@/components/Preferences';
import { OtpForm } from './OtpForm';

/** The same rosette motif as the ops login, quieter — this is a return visit, not a first impression. */
function Adire() {
  const ticks = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
  return (
    <svg className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <pattern id="portal-adire" width="72" height="72" patternUnits="userSpaceOnUse">
          {[
            [18, 18],
            [54, 54],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`} fill="none" stroke="#3a4ba0" strokeWidth="1.5" strokeLinecap="round">
              <circle cx={cx} cy={cy} r="13" />
              <circle cx={cx} cy={cy} r="5" fill="#3a4ba0" />
              {ticks.map((a, i) => (
                <line
                  key={i}
                  x1={cx! + Math.cos(a) * 16}
                  y1={cy! + Math.sin(a) * 16}
                  x2={cx! + Math.cos(a) * (i % 2 ? 19 : 22)}
                  y2={cy! + Math.sin(a) * (i % 2 ? 19 : 22)}
                />
              ))}
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#portal-adire)" />
    </svg>
  );
}

export default function PortalLogin() {
  const { t } = useTranslation();
  const { status } = useAuth();

  if (status === 'authenticated') return <Navigate to="/portal" replace />;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <section className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden bg-[#141c47] p-8 text-white lg:min-h-dvh lg:p-14">
        <Adire />
        <div className="absolute inset-0 -z-0 bg-gradient-to-t from-[#141c47] via-[#141c47]/70 to-transparent" aria-hidden="true" />
        <div className="relative">
          <h1 className="font-display text-6xl font-bold leading-none tracking-tight sm:text-7xl lg:text-8xl">{t('portal.appName')}</h1>
          <p className="mt-3 max-w-md text-lg text-[#c7d0f5]">{t('portal.tagline')}</p>
        </div>
      </section>

      <main className="flex items-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden">
            <Wordmark />
          </div>

          <div>
            <h2 className="text-2xl">{t('portal.signIn')}</h2>
            <p className="mt-2 text-ink2">{t('portal.signInLead')}</p>
          </div>

          <OtpForm mode="login" requestFn={ep.otp.request} verifyFn={ep.otp.verify} />

          <p className="text-sm">
            {t('portal.noAccount')}{' '}
            <Link to="/portal/signup" className="text-dye underline underline-offset-2">
              {t('portal.signupLink')}
            </Link>
          </p>
          <p className="text-sm">
            <Link to="/login" className="text-dye underline underline-offset-2">
              {t('portal.opsLink')}
            </Link>
          </p>

          <div className="space-y-2 border-t border-line pt-5">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </main>
    </div>
  );
}
