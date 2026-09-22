import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CHANNELS } from '@/api/schemas';
import { useCan } from '@/auth/AuthProvider';
import { StateBadge } from '@/components/StateBadge';
import { Thread } from '@/components/Thread';
import { toneOf, type Tone } from '@/components/status';
import { Stat } from '@/components/charts';
import { Button, EmptyState, PageHeader, Panel, Select } from '@/components/ui';
import { fmtNumber, fmtTime, shortId } from '@/lib/format';
import { useStateStream, type StateEvent } from '@/realtime/socket';

interface Row {
  id: string;
  userId: string;
  eventType: string;
  channel: string;
  status: string;
  at: string;
  /** bumps on every update so a changed row re-runs its settle animation */
  seq: number;
}

const MAX_ROWS = 150;
type Outcome = 'all' | Tone;

export default function Live() {
  const { t } = useTranslation();
  const canSend = useCan('ingest');
  const [rows, setRows] = useState<Row[]>([]);
  const [paused, setPaused] = useState(false);
  const [buffered, setBuffered] = useState(0);
  const [channel, setChannel] = useState('all');
  const [outcome, setOutcome] = useState<Outcome>('all');
  const queue = useRef<StateEvent[]>([]);
  const seq = useRef(0);

  const apply = (events: StateEvent[]) =>
    setRows((current) => {
      const byId = new Map(current.map((r) => [r.id, r]));
      const order = current.map((r) => r.id);
      for (const e of events) {
        const existing = byId.get(e.notificationId);
        if (!existing) order.unshift(e.notificationId);
        byId.set(e.notificationId, {
          id: e.notificationId,
          userId: e.userId,
          eventType: e.eventType,
          channel: e.channel,
          status: e.toStatus,
          at: e.timestamp,
          seq: ++seq.current,
        });
      }
      return order.slice(0, MAX_ROWS).map((id) => byId.get(id)!);
    });

  const status = useStateStream('firehose', (e) => {
    if (paused) {
      queue.current.push(e);
      setBuffered(queue.current.length);
    } else {
      apply([e]);
    }
  });

  function resume() {
    apply(queue.current);
    queue.current = [];
    setBuffered(0);
    setPaused(false);
  }

  const counts = useMemo(() => {
    const c = { ok: 0, held: 0, bad: 0 };
    for (const r of rows) {
      const tone = toneOf(r.status);
      if (tone !== 'progress') c[tone] += 1;
    }
    return c;
  }, [rows]);

  const shown = rows.filter((r) => (channel === 'all' || r.channel === channel) && (outcome === 'all' || toneOf(r.status) === outcome));

  return (
    <>
      <PageHeader
        title={t('live.title')}
        lead={t('live.lead')}
        actions={
          <>
            <span
              className={`inline-flex items-center gap-2 rounded-sm px-2.5 py-1 text-sm font-medium ${
                status === 'live' ? 'bg-ok-wash text-ok' : status === 'connecting' ? 'bg-dye-wash text-dye' : 'bg-bad-wash text-bad'
              }`}
              role="status"
            >
              <span className={`size-2 rounded-full ${status === 'live' ? 'animate-pulse bg-ok' : status === 'connecting' ? 'bg-dye' : 'bg-bad'}`} />
              {status === 'live' ? t('live.live') : status === 'connecting' ? t('live.connecting') : t('live.unavailable')}
            </span>
            <Button icon={paused ? 'live' : 'pause'} onClick={() => (paused ? resume() : setPaused(true))}>
              {paused ? t('live.resume') : t('live.pause')}
              {paused && buffered > 0 ? ` (${buffered})` : ''}
            </Button>
            <Button icon="trash" variant="quiet" onClick={() => setRows([])} disabled={rows.length === 0}>
              {t('live.clear')}
            </Button>
          </>
        }
      />

      {status === 'unavailable' && (
        <p role="alert" className="mb-4 rounded-md bg-bad-wash px-4 py-3 text-bad">
          {t('live.unavailableHint')}
        </p>
      )}
      {paused && buffered > 0 && <p className="mb-4 text-sm text-ink2">{t('live.buffered', { count: buffered })}</p>}

      <Panel className="mb-4">
        <div className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
          <Stat label={t('live.seen')} value={fmtNumber(rows.length)} />
          <Stat label={t('live.delivered')} value={fmtNumber(counts.ok)} tone={counts.ok > 0 ? 'ok' : undefined} />
          <Stat label={t('live.held')} value={fmtNumber(counts.held)} tone={counts.held > 0 ? 'held' : undefined} />
          <Stat label={t('live.failed')} value={fmtNumber(counts.bad)} tone={counts.bad > 0 ? 'bad' : undefined} />
        </div>
      </Panel>

      <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-ink2">
        <label className="flex items-center gap-2">
          {t('live.filterChannel')}
          <Select value={channel} onChange={(e) => setChannel(e.target.value)} className="!w-auto !py-1.5 !text-sm">
            <option value="all">{t('live.all')}</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {t(`channels.${c}`)}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex items-center gap-2">
          {t('live.filterOutcome')}
          <Select value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome)} className="!w-auto !py-1.5 !text-sm">
            <option value="all">{t('live.all')}</option>
            <option value="progress">{t('live.outcomeProgress')}</option>
            <option value="ok">{t('live.outcomeOk')}</option>
            <option value="held">{t('live.outcomeHeld')}</option>
            <option value="bad">{t('live.outcomeBad')}</option>
          </Select>
        </label>
        {rows.length > 0 && <span className="ml-auto text-ink3">{t('live.showing', { shown: shown.length, total: rows.length })}</span>}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <EmptyState
            icon="live"
            title={t('live.waiting')}
            hint={t('live.waitingHint')}
            action={canSend ? <Link to="/events" className="text-dye underline underline-offset-2">{t('nav.events')}</Link> : undefined}
          />
        ) : shown.length === 0 ? (
          <EmptyState icon="search" title={t('live.none')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink3">
                  <th className="px-4 py-2 font-medium">{t('live.colTime')}</th>
                  <th className="py-2 font-medium">{t('live.colEvent')}</th>
                  <th className="py-2 font-medium">{t('live.colChannel')}</th>
                  <th className="py-2 font-medium">{t('live.colUser')}</th>
                  <th className="py-2 font-medium">{t('live.colProgress')}</th>
                  <th className="px-4 py-2 font-medium">{t('live.colState')}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={`${r.id}-${r.seq}`} className="arrived border-b border-line last:border-0">
                    <td className="whitespace-nowrap px-4 py-2.5 tnum text-ink2">{fmtTime(r.at)}</td>
                    <td className="py-2.5">
                      <Link to={`/notifications/${r.id}`} className="font-medium text-dye underline-offset-2 hover:underline">
                        {r.eventType}
                      </Link>
                    </td>
                    <td className="py-2.5 text-ink2">{t(`channels.${r.channel as 'sms'}`, { defaultValue: r.channel })}</td>
                    <td className="py-2.5">
                      <Link to={`/users/${r.userId}`} className="tnum text-ink2 underline-offset-2 hover:underline">
                        {shortId(r.userId)}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Thread status={r.status} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StateBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
