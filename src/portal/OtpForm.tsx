import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { acceptTokens } from '@/api/client';
import type { OtpRequestResult } from '@/api/schemas';
import { Button, Field, Select, TextInput } from '@/components/ui';
import { errorMessage } from '@/lib/errors';

type Tab = 'phone' | 'email';
const E164 = /^\+[1-9]\d{6,14}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Seconds remaining until `deadline` (an epoch-ms timestamp), ticking every second. */
function useCountdown(deadline: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [deadline]);
  return deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
}

export interface OtpFormProps {
  /** 'signup' shows a name field (and a market choice); both share the same two-step phone/email → code shape. */
  mode: 'login' | 'signup';
  requestFn: (input: {
    phone?: string;
    email?: string;
    name?: string;
    market?: string;
  }) => Promise<OtpRequestResult>;
  verifyFn: (requestId: string, code: string) => Promise<unknown>;
}

/**
 * The two-step "phone or email → 6-digit code" form shared by `/portal/login`
 * and `/portal/signup` — same shape, different endpoints (and sign-up adds a
 * name field). Neither page duplicates this ~180 lines; they each pass in
 * which pair of request/verify calls to make.
 */
export function OtpForm({ mode, requestFn, verifyFn }: OtpFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [market, setMarket] = useState('IN');
  const [tab, setTab] = useState<Tab>('phone');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [resendDeadline, setResendDeadline] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);
  const resendLeft = useCountdown(resendDeadline);

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    const value = identifier.trim();
    if (mode === 'signup' && name.trim().length < 2) return setError(t('portal.invalidName'));
    if (tab === 'phone' && !E164.test(value)) return setError(t('portal.invalidPhone'));
    if (tab === 'email' && !EMAIL_RE.test(value)) return setError(t('portal.invalidEmail'));
    setError(null);
    setBusy(true);
    try {
      const input =
        tab === 'phone'
          ? { phone: value, ...(mode === 'signup' ? { name: name.trim(), market } : {}) }
          : { email: value, ...(mode === 'signup' ? { name: name.trim(), market } : {}) };
      const res = await requestFn(input);
      setRequestId(res.request_id);
      setResendDeadline(Date.now() + res.resend_after_seconds * 1000);
      setCode('');
      window.setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err) {
      setError(errorMessage(t, err).text);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (!requestId) return;
    if (!/^\d{6}$/.test(code.trim())) return setError(t('portal.invalidCode'));
    setError(null);
    setBusy(true);
    try {
      acceptTokens(await verifyFn(requestId, code.trim()));
      void navigate('/portal', { replace: true });
    } catch (err) {
      setError(errorMessage(t, err).text);
    } finally {
      setBusy(false);
    }
  }

  if (!requestId) {
    return (
      <form onSubmit={requestCode} className="space-y-5" noValidate>
        {mode === 'signup' && (
          <Field label={t('portal.nameLabel')}>
            {({ id, describedBy, invalid }) => (
              <TextInput
                id={id}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('portal.namePlaceholder')}
                autoComplete="name"
                aria-describedby={describedBy}
                invalid={invalid}
              />
            )}
          </Field>
        )}
        <div role="tablist" className="flex gap-1 border-b border-line">
          {(['phone', 'email'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => {
                setTab(k);
                setIdentifier('');
                setError(null);
              }}
              className={`-mb-px border-b-2 px-3.5 py-2 text-base ${tab === k ? 'border-dye font-medium text-ink' : 'border-transparent text-ink2 hover:text-ink'}`}
            >
              {k === 'phone' ? t('portal.phoneTab') : t('portal.emailTab')}
            </button>
          ))}
        </div>
        <Field label={tab === 'phone' ? t('portal.phoneLabel') : t('portal.emailLabel')} error={error ?? undefined}>
          {({ id, describedBy, invalid }) => (
            <TextInput
              id={id}
              type={tab === 'phone' ? 'tel' : 'email'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={tab === 'phone' ? t('portal.phonePlaceholder') : t('portal.emailPlaceholder')}
              autoComplete={tab === 'phone' ? 'tel' : 'email'}
              aria-describedby={describedBy}
              invalid={invalid}
            />
          )}
        </Field>
        {mode === 'signup' && (
          <Field label={t('portal.marketLabel')}>
            {({ id }) => (
              <Select id={id} value={market} onChange={(e) => setMarket(e.target.value)}>
                <option value="IN">{t('portal.marketIN')}</option>
                <option value="NG">{t('portal.marketNG')}</option>
              </Select>
            )}
          </Field>
        )}
        <Button
          type="submit"
          variant="primary"
          busy={busy}
          disabled={identifier.trim() === '' || (mode === 'signup' && name.trim() === '')}
          className="w-full"
        >
          {busy ? t('portal.sending') : t('portal.sendCode')}
        </Button>
      </form>
    );
  }

  return (
    <>
      <div>
        <h2 className="text-2xl">{t('portal.codeSentTitle')}</h2>
        <p className="mt-2 text-ink2">
          {tab === 'phone' ? t('portal.codeSentToPhone', { identifier }) : t('portal.codeSentToEmail', { identifier })}
        </p>
      </div>
      <form onSubmit={verify} className="mt-5 space-y-5" noValidate>
        <Field label={t('portal.codeLabel')} error={error ?? undefined}>
          {({ id, describedBy, invalid }) => (
            <TextInput
              ref={codeRef}
              id={id}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              autoComplete="one-time-code"
              className="tnum tracking-[0.3em]"
              aria-describedby={describedBy}
              invalid={invalid}
            />
          )}
        </Field>
        <Button type="submit" variant="primary" busy={busy} disabled={code.length !== 6} className="w-full">
          {busy ? t('portal.verifying') : t('portal.verify')}
        </Button>
        <div className="flex items-center justify-between text-sm">
          <button type="button" onClick={() => setRequestId(null)} className="text-dye underline underline-offset-2">
            {t('portal.changeIdentifier')}
          </button>
          <button
            type="button"
            disabled={resendLeft > 0 || busy}
            onClick={() => void requestCode()}
            className="text-dye underline underline-offset-2 disabled:text-ink3 disabled:no-underline"
          >
            {resendLeft > 0 ? t('portal.resendIn', { seconds: resendLeft }) : t('portal.resend')}
          </button>
        </div>
      </form>
    </>
  );
}
