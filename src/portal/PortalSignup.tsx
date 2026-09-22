import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import * as ep from '@/api/endpoints';
import { useAuth } from '@/auth/AuthProvider';
import { Wordmark } from '@/components/AppShell';
import { LanguageSwitcher, ThemeSwitcher } from '@/components/Preferences';
import { OtpForm } from './OtpForm';

/** Same rosette field as PortalLogin, in the "welcome" palette — first impression, not a return visit. */
function Adire() {
  const ticks = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
  return (
    <svg className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <pattern id="signup-adire" width="72" height="72" patternUnits="userSpaceOnUse">
          {[
            [18, 18],
            [54, 54],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`} fill="none" stroke="#8a4b1f" strokeWidth="1.5" strokeLinecap="round">
              <circle cx={cx} cy={cy} r="13" />
              <circle cx={cx} cy={cy} r="5" fill="#8a4b1f" />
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
      <rect width="100%" height="100%" fill="url(#signup-adire)" />
    </svg>
  );
}

// signup.request requires `name`; OtpForm's shared prop type keeps it optional
// (login has no such field) — by the time OtpForm calls this in signup mode it
// has already validated a non-empty name, so the assertion here is safe.
function requestSignupCode(input: { phone?: string; email?: string; name?: string; market?: string }) {
  return ep.signup.request({ name: input.name!, phone: input.phone, email: input.email, market: input.market });
}

export default function PortalSignup() {
  const { t } = useTranslation();
  const { status } = useAuth();

  if (status === 'authenticated') return <Navigate to="/portal" replace />;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <section className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden bg-[#4a2a12] p-8 text-white lg:min-h-dvh lg:p-14">
        <Adire />
        <div className="absolute inset-0 -z-0 bg-gradient-to-t from-[#4a2a12] via-[#4a2a12]/70 to-transparent" aria-hidden="true" />
        <div className="relative">
          <h1 className="font-display text-6xl font-bold leading-none tracking-tight sm:text-7xl lg:text-8xl">{t('portal.appName')}</h1>
          <p className="mt-3 max-w-md text-lg text-[#f0dcc8]">{t('portal.tagline')}</p>
        </div>
      </section>

      <main className="flex items-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden">
            <Wordmark />
          </div>

          <div>
            <h2 className="text-2xl">{t('portal.signUp')}</h2>
            <p className="mt-2 text-ink2">{t('portal.signUpLead')}</p>
          </div>

          <OtpForm mode="signup" requestFn={requestSignupCode} verifyFn={ep.signup.verify} />

          <p className="text-sm">
            {t('portal.haveAccount')}{' '}
            <Link to="/portal/login" className="text-dye underline underline-offset-2">
              {t('portal.loginLink')}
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
