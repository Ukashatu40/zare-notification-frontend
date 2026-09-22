import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@/lib/errors';
import { Icon, type IconName } from './Icon';

/* ------------------------------------------------------------------ Button */

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-dye text-on-dye hover:bg-dye-hover',
  secondary: 'border border-line2 bg-surface text-ink hover:bg-sunken',
  quiet: 'text-ink2 hover:bg-sunken hover:text-ink',
  danger: 'bg-bad text-surface hover:opacity-90',
};

export function Button({
  variant = 'secondary',
  icon,
  busy,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors disabled:opacity-50 ${VARIANT[variant]} ${className}`}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Fields */

const CONTROL =
  'block w-full rounded-md border border-line2 bg-surface px-3 py-2 text-base text-ink placeholder:text-ink3 focus-visible:border-dye disabled:bg-sunken disabled:text-ink3';

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (a: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-e` : hint ? `${id}-h` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <p id={`${id}-e`} className="text-sm text-bad">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-h`} className="text-sm text-ink3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  invalid,
  className = '',
  ref,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; ref?: import('react').Ref<HTMLInputElement> }) {
  return <input ref={ref} {...rest} aria-invalid={invalid || undefined} className={`${CONTROL} ${invalid ? 'border-bad' : ''} ${className}`} />;
}

export function Select({ invalid, className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select {...rest} aria-invalid={invalid || undefined} className={`${CONTROL} ${className}`}>
      {children}
    </select>
  );
}

/* ------------------------------------------------------------------ Layout */

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl">{title}</h1>
        {lead && <p className="measure mt-1.5 text-ink2">{lead}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ title, actions, children, className = '' }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-surface ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          {title && <h2 className="text-lg">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ States */

export function Skeleton({ lines = 4 }: { lines?: number }) {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite" className="space-y-3 p-4">
      <span className="sr-only">{t('common.loading')}</span>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-4 animate-pulse rounded-sm bg-sunken" style={{ width: `${92 - ((i * 13) % 40)}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, hint, action }: { icon?: IconName; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <Icon name={icon} size={28} className="text-ink3" />
      <p className="font-medium text-ink">{title}</p>
      {hint && <p className="measure text-ink2">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  const { text, reference } = errorMessage(t, error);
  return (
    <div role="alert" className="flex flex-col items-start gap-2 p-4">
      <p className="flex items-start gap-2 text-bad">
        <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
        <span>{text}</span>
      </p>
      {reference && <p className="text-sm text-ink3">{t('errors.reference', { id: reference })}</p>}
      {onRetry && (
        <Button icon="retry" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Pagination */

export function Pagination({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (p: number) => void }) {
  const { t } = useTranslation();
  if (totalPages <= 1) return <p className="px-4 py-3 text-sm text-ink3">{t('common.total', { count: total })}</p>;
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 px-4 py-3" aria-label={t('common.page', { page, total: totalPages })}>
      <p className="text-sm text-ink3">
        {t('common.page', { page, total: totalPages })} · {t('common.total', { count: total })}
      </p>
      <div className="flex gap-2">
        <Button icon="chevronLeft" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          {t('common.previous')}
        </Button>
        <Button disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          {t('common.next')}
          <Icon name="chevronRight" size={16} />
        </Button>
      </div>
    </nav>
  );
}

/* -------------------------------------------------------------------- Copy */

export function CopyText({ value, display }: { value: string; display?: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      title={value}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1 rounded-sm text-left tnum text-ink2 hover:text-ink"
    >
      <span>{display ?? value}</span>
      <Icon name={copied ? 'check' : 'copy'} size={13} />
      <span className="sr-only" aria-live="polite">
        {copied ? t('common.copied') : t('common.copy')}
      </span>
    </button>
  );
}

/* ----------------------------------------------------------------- Dialog */

export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useTranslation();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    // Backdrop click is a mouse convenience; keyboard users close with Escape, which <dialog> handles natively.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="dlg-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-ink/40"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id="dlg-title" className="text-xl">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="rounded-sm p-1 text-ink2 hover:text-ink" aria-label={t('common.close')}>
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/* ------------------------------------------------------------------- Toast */

type ToastItem = { id: number; text: string; tone: 'ok' | 'bad' };
let toastListener: ((t: ToastItem) => void) | null = null;
let toastSeq = 0;

/** Same words as the button that caused it: "Save changes" is answered by "Saved", not "Success!". */
export function toast(text: string, tone: 'ok' | 'bad' = 'ok'): void {
  toastListener?.({ id: ++toastSeq, text, tone });
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    toastListener = (item) => {
      setItems((cur) => [...cur.slice(-2), item]);
      window.setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== item.id)), 5000);
    };
    return () => {
      toastListener = null;
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
      {items.map((i) => (
        <p key={i.id} className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-md px-4 py-2.5 text-sm shadow-pop ${i.tone === 'ok' ? 'bg-ink text-paper' : 'bg-bad text-surface'}`}>
          <Icon name={i.tone === 'ok' ? 'checkCircle' : 'alert'} size={16} />
          {i.text}
        </p>
      ))}
    </div>
  );
}

export function TextArea({ invalid, className = '', ...rest }: import('react').TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} aria-invalid={invalid || undefined} className={`${CONTROL} min-h-24 ${invalid ? 'border-bad' : ''} ${className}`} />;
}
