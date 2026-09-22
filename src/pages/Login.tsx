import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import type { Role } from '@/auth/session';
import { Wordmark } from '@/components/AppShell';
import { LanguageSwitcher, ThemeSwitcher } from '@/components/Preferences';
import { Button, Field, TextInput } from '@/components/ui';
import { errorMessage } from '@/lib/errors';

type OpsRole = Exclude<Role, 'USER'>;
const ROLES: OpsRole[] = ['ADMIN', 'OPERATOR', 'SERVICE'];

/** Stitch-resist rosettes, the mark of Kano's indigo dye pits, drawn as a repeating tile. */
function Adire() {
  const ticks = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
  return (
    <svg className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <pattern id="adire" width="72" height="72" patternUnits="userSpaceOnUse">
          {[[18, 18], [54, 54]].map(([cx, cy]) => (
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
      <rect width="100%" height="100%" fill="url(#adire)" />
    </svg>
  );
}

export default function Login() {
  const { t } = useTranslation();
  const { status, signIn } = useAuth();
  const location = useLocation();
  const [role, setRole] = useState<OpsRole>('ADMIN');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from ?? '/';
    return <Navigate to={from} replace />;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(key.trim(), role);
    } catch (err) {
      setError(errorMessage(t, err).text);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <section className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden bg-[#141c47] p-8 text-white lg:min-h-dvh lg:p-14">
        <Adire />
        <div className="absolute inset-0 -z-0 bg-gradient-to-t from-[#141c47] via-[#141c47]/70 to-transparent" aria-hidden="true" />
        <div className="relative">
          <h1 className="font-display text-6xl font-bold leading-none tracking-tight sm:text-7xl lg:text-8xl">Zare</h1>
          <p className="mt-3 max-w-md text-lg text-[#c7d0f5]">{t('app.tagline')}</p>
        </div>
      </section>

      <main className="flex items-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden">
            <Wordmark />
          </div>
          <div>
            <h2 className="text-2xl">{t('login.title')}</h2>
            <p className="mt-2 text-ink2">{t('login.lead')}</p>
          </div>

          {status === 'restoring' ? (
            <p role="status" className="text-ink2">
              {t('login.restoring')}
            </p>
          ) : (
            <form onSubmit={submit} className="space-y-5" noValidate>
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">{t('login.role')}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => (
                    <label
                      key={r}
                      className={`cursor-pointer rounded-md border px-3 py-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-dye ${
                        role === r ? 'border-dye bg-dye-wash text-ink' : 'border-line2 bg-surface text-ink2 hover:bg-sunken'
                      }`}
                    >
                      <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                      <span className="block font-medium">{t(`roles.${r}`)}</span>
                      <span className="block text-xs text-ink3">{t(`roles.${r}_hint`)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field label={t('login.key')} error={error ?? undefined}>
                {({ id, describedBy, invalid }) => (
                  <TextInput
                    id={id}
                    type="password"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    aria-describedby={describedBy}
                    invalid={invalid}
                  />
                )}
              </Field>

              <Button type="submit" variant="primary" busy={busy} disabled={key.trim().length === 0} className="w-full">
                {busy ? t('login.submitting') : t('login.submit')}
              </Button>
            </form>
          )}

          <p className="text-sm">
            <Link to="/portal/login" className="text-dye underline underline-offset-2">
              {t('login.portalLink')}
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
