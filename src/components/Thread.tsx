import { useTranslation } from 'react-i18next';
import { THREAD_STAGES, reachedIndex, toneOf } from './status';

/**
 * A notification is a thread pulled through cloth: each stage is a knot, and the
 * thread stops where the notification stopped. The end knot takes the state's colour.
 */
export function Thread({ status, size = 'compact' }: { status: string; size?: 'compact' | 'full' }) {
  const { t } = useTranslation();
  const reached = reachedIndex(status);
  const tone = toneOf(status);
  const stoppedEarly = tone === 'held' || tone === 'bad';
  const knot = size === 'full' ? 'size-3.5' : 'size-2';
  const endColour = tone === 'ok' ? 'bg-ok' : tone === 'held' ? 'bg-held' : tone === 'bad' ? 'bg-bad' : 'bg-dye';

  return (
    <ol className="flex items-start" aria-label={t(`status.${status as 'CREATED'}`, { defaultValue: status })}>
      {THREAD_STAGES.map((stage, i) => {
        const done = i <= reached;
        const isEnd = i === reached;
        return (
          <li key={stage} className="flex items-start" aria-current={isEnd ? 'step' : undefined}>
            <div className="flex flex-col items-center gap-1">
              <span
                className={`${knot} rounded-full ring-2 ring-surface ${
                  isEnd && (stoppedEarly || tone === 'ok') ? endColour : done ? 'bg-dye' : 'bg-line2'
                }`}
              />
              {size === 'full' && (
                <span className={`text-xs ${done ? 'text-ink' : 'text-ink3'}`}>{t(`status.${stage}`)}</span>
              )}
            </div>
            {i < THREAD_STAGES.length - 1 && (
              <span
                aria-hidden="true"
                className={`h-0.5 ${size === 'full' ? 'w-10 sm:w-16' : 'w-4'} ${
                  i < reached ? 'bg-dye' : 'bg-line'
                }`}
                style={{ marginTop: size === 'full' ? 6 : 3 }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
