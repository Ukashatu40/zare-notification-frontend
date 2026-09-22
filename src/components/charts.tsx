import { useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtNumber } from '@/lib/format';

/* -------------------------------------------------------------- Chart frame */

/** Every chart can be read as a table: the same numbers, for screen readers and for copying. */
export function ChartFrame({
  title,
  note,
  table,
  children,
}: {
  title: string;
  note?: string;
  table: { head: string[]; rows: ReactNode[][] };
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span>
          <span className="font-medium">{title}</span>
          {note && <span className="ml-2 text-sm text-ink3">{note}</span>}
        </span>
        <button type="button" aria-pressed={asTable} aria-controls={id} onClick={() => setAsTable((v) => !v)} className="rounded-sm text-sm text-dye underline underline-offset-2 hover:text-dye-hover">
          {asTable ? t('charts.showChart') : t('charts.showTable')}
        </button>
      </figcaption>
      <div id={id}>
        {asTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink3">
                  {table.head.map((h, i) => (
                    <th key={h} scope="col" className={`py-1.5 pr-4 font-medium ${i > 0 ? 'text-right' : ''}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    {r.map((c, j) => (
                      <td key={j} className={`py-1.5 pr-4 ${j > 0 ? 'text-right tnum' : ''}`}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </figure>
  );
}

/* ---------------------------------------------------------------- Bar list */

export interface BarRow {
  key: string;
  label: string;
  /** 0..max */
  value: number;
  display: string;
  detail: string;
}

/**
 * Horizontal bars for comparing categories: thin (14px), 4px rounded at the data end,
 * square at the baseline, value at the tip. One series, so there is no legend box.
 */
export function BarList({ rows, max }: { rows: BarRow[]; max?: number }) {
  const top = max ?? Math.max(...rows.map((r) => r.value), 0.0001);
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key} className="group relative flex items-center gap-3" aria-label={`${r.label}: ${r.display}. ${r.detail}`}>
          <span className="w-24 shrink-0 truncate text-sm text-ink2" title={r.label}>
            {r.label}
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className="h-3.5 rounded-r-[4px] bg-dye"
              style={{ width: `${Math.max((r.value / top) * 86, r.value > 0 ? 0.8 : 0)}%`, minWidth: r.value > 0 ? 3 : 0 }}
            />
            <span className="tnum text-sm text-ink">{r.display}</span>
          </div>
          <span
            role="tooltip"
            className="pointer-events-none absolute -top-1 left-28 z-10 hidden -translate-y-full rounded-md bg-ink px-2.5 py-1.5 text-xs text-paper shadow-pop group-hover:block"
          >
            {r.detail}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------------- Line chart */

export interface Point {
  x: string;
  y: number;
}

const W = 560;
const H = 150;
const PAD = { l: 34, r: 14, t: 12, b: 22 };

/** A single series line: 2px stroke, 10% wash beneath, an end dot with a surface ring, a crosshair on hover. */
export function LineChart({ points, label, formatX }: { points: Point[]; label: string; formatX: (x: string) => string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  if (points.length === 0) return null;

  const ymax = Math.max(...points.map((p) => p.y), 1);
  const top = niceCeil(ymax);
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const px = (i: number) => PAD.l + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const py = (v: number) => PAD.t + innerH - (v / top) * innerH;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)},${py(p.y).toFixed(1)}`).join(' ');
  const area = `${path} L${px(points.length - 1).toFixed(1)},${(PAD.t + innerH).toFixed(1)} L${px(0).toFixed(1)},${(PAD.t + innerH).toFixed(1)} Z`;
  const last = points.length - 1;
  const active = hover ?? last;
  const ticks = [0, top / 2, top];

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((x - PAD.l) / innerW) * (points.length - 1));
    setHover(Math.min(last, Math.max(0, i)));
  }

  const p = points[active]!;
  return (
    <div className="relative">
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${label}: ${fmtNumber(points[last]!.y)}`}
        className="w-full touch-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={py(t)} y2={py(t)} stroke="var(--c-line)" strokeWidth="1" />
            <text x={PAD.l - 6} y={py(t) + 4} textAnchor="end" fontSize="10.5" fill="var(--c-ink3)" className="tnum">
              {fmtNumber(Math.round(t))}
            </text>
          </g>
        ))}
        <text x={PAD.l} y={H - 5} fontSize="10.5" fill="var(--c-ink3)">
          {formatX(points[0]!.x)}
        </text>
        {points.length > 1 && (
          <text x={W - PAD.r} y={H - 5} textAnchor="end" fontSize="10.5" fill="var(--c-ink3)">
            {formatX(points[last]!.x)}
          </text>
        )}
        <path d={area} fill="var(--c-dye)" opacity="0.1" />
        <path d={path} fill="none" stroke="var(--c-dye)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={px(active)} x2={px(active)} y1={PAD.t} y2={PAD.t + innerH} stroke="var(--c-line2)" strokeWidth="1" />}
        <circle cx={px(active)} cy={py(p.y)} r="4.5" fill="var(--c-dye)" stroke="var(--c-surface)" strokeWidth="2" />
      </svg>
      <p className="mt-1 text-sm text-ink2 tnum" aria-live="polite">
        {formatX(p.x)}: <span className="font-medium text-ink">{fmtNumber(p.y)}</span>
      </p>
    </div>
  );
}

function niceCeil(v: number): number {
  if (v <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= v) return m * mag;
  return 10 * mag;
}

/* ---------------------------------------------------------------- Stat tile */

/** A number that answers "how are we doing right now"; tone only when direction matters. */
export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'ok' | 'bad' | 'held' }) {
  const colour = tone === 'ok' ? 'text-ok' : tone === 'bad' ? 'text-bad' : tone === 'held' ? 'text-held' : 'text-ink';
  return (
    <div className="min-w-0 space-y-0.5 px-4 py-3">
      <p className="text-sm text-ink2">{label}</p>
      <p className={`font-display text-3xl font-bold leading-tight ${colour}`}>{value}</p>
      {hint && <p className="text-sm text-ink3">{hint}</p>}
    </div>
  );
}

/** A rate as a meter: fill carries severity, the track is a lighter step of the same hue. */
export function Meter({ ratio, label }: { ratio: number; label: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  const fill = ratio >= 0.9 ? 'bg-ok' : ratio >= 0.5 ? 'bg-held' : 'bg-bad';
  return (
    <div role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2 w-24 overflow-hidden rounded-full bg-sunken">
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
