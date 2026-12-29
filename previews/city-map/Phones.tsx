'use client';
// Where people are, hour by hour, from nothing but the number of phones each mast counts: the whole city beside the map, and one mast in detail.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDrawPolygon, faFire, faTowerCell, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { formatMinutes, TimeBar, TimeCurve, useTimeBar } from '@/modules/ui/TimeBar';
import { RAMP } from './measures';
import { countsAt, QUARTER, topDensity, type Phones as Counted } from './phones';
import { TINT, type Signal } from './view';
import type { Lang, W } from './words';

/** Just before the city wakes up. */
const START = 330;
const PACES = [8, 20, 60];
const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

type Props = { w: (typeof W)[Lang]; phones: Counted; number: Intl.NumberFormat; /** Over the map, once it stands. */ bar: HTMLElement | null; listen: (signal?: Signal) => void; mast?: number; onMast: (mast?: number) => void };
export function Phones({ w, phones, number, bar, listen, mast, onMast }: Props) {
  const watch = useTimeBar({ start: START, paces: PACES.map((rate, i) => ({ rate, label: w.paces[i] })), defaultPace: 1, autoPlay: true });
  const { clock, value: minute } = watch;
  const [as, setAs] = useState<Signal['as']>('heat');
  useEffect(() => { listen({ phones, clock, as, mast }); }, [listen, phones, clock, as, mast]);
  useEffect(() => () => listen(undefined), [listen]);

  const now = useMemo(() => countsAt(phones, minute), [phones, minute]);
  const all = now.reduce((a, b) => a + b, 0);
  const n = (v: number) => number.format(Math.round(v));
  const top = topDensity(phones);
  const busiest = useMemo(() => now.map((count, i) => ({ i, dense: count / phones.masts[i].hectares })).sort((a, b) => b.dense - a.dense).slice(0, 6), [now, phones]);
  const name = (i: number) => w.mast(i + 1, w.names[phones.masts[i].district]);
  const own = useMemo(() => (mast === undefined ? [] : phones.counts.map((c) => c[mast])), [phones, mast]);

  return (
    <>
      {bar && createPortal(
        <div className="flex flex-col items-start gap-2">
          <div className="w-48 rounded-lg border border-border bg-surface-raised/90 px-3 py-2 text-xs text-text-primary">
            <p className="font-medium">{w.perHectare}</p>
            <div className="mt-1.5 h-2.5 rounded-sm" style={{ background: `linear-gradient(to right, ${RAMP.join(', ')})` }} aria-hidden="true" />
            <p className="mt-1 flex justify-between tabular-nums"><span>{as === 'areas' ? 0 : w.few}</span><span>{as === 'areas' ? n(top) : w.many}</span></p>
            <p className="text-text-secondary">{w.sameScale}</p>
          </div>
          <TimeBar className="pointer-events-auto bg-surface-raised/95 shadow-sm" {...watch.bar} messages={{ label: w.time, play: w.play, pause: w.pause, time: w.time, pace: w.pace }} values={phones.all} valueEvery={QUARTER} formatValue={(v) => w.connected(number.format(v))} />
        </div>, bar)}

      <section className="space-y-4" aria-labelledby="phones">
        {mast !== undefined && (
          <div className="space-y-3 border-b border-border pb-4">
            <div className="flex items-start gap-2">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white" style={{ background: TINT.mast }} aria-hidden="true"><FontAwesomeIcon icon={faTowerCell} className="h-3 w-3" /></span>
              <h3 className="min-w-0 flex-1 text-sm font-semibold">{name(mast)}<span className="block text-xs font-normal text-text-secondary">{w.covers(n(phones.masts[mast].hectares))}</span></h3>
              <button type="button" aria-label={w.closeMast} onClick={() => onMast(undefined)} className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary', ring)}><FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" /></button>
            </div>
            <p className="flex items-baseline gap-2"><span className="text-3xl font-semibold tabular-nums">{n(now[mast])}</span><span className="text-sm text-text-secondary">{w.phonesNow}</span></p>
            <TimeCurve value={minute} onChange={watch.bar.onChange} values={own} valueEvery={QUARTER} formatValue={(v) => w.connected(number.format(v))} label={w.mastDay} />
            <dl className="space-y-1 text-sm">
              {([
                [w.perHectare, n(now[mast] / phones.masts[mast].hectares)],
                [w.busiestAt, `${formatMinutes(phones.most[mast] * QUARTER)} · ${n(phones.counts[phones.most[mast]][mast])}`],
                [w.quietestAt, `${formatMinutes(phones.least[mast] * QUARTER)} · ${n(phones.counts[phones.least[mast]][mast])}`],
              ] as const).map(([label, value]) => <div key={label} className="flex justify-between gap-2"><dt className="text-text-secondary">{label}</dt><dd className="font-medium tabular-nums">{value}</dd></div>)}
            </dl>
          </div>
        )}
        <div>
          <h2 id="phones" className="text-sm font-semibold">{w.phones}</h2>
          <p className="mt-1 text-xs text-text-secondary">{w.phonesText}</p>
        </div>
        <dl className="grid grid-cols-2 gap-2">
          {([[w.phonesCity, n(all)], [w.masts, String(phones.masts.length)]] as const).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end rounded-md border border-border px-3 py-2"><dt className="text-xs text-text-secondary">{label}</dt><dd className="text-lg font-semibold tabular-nums">{value}</dd></div>
          ))}
        </dl>
        <div role="group" aria-label={w.showAs} className="grid grid-cols-2 gap-1.5">
          {([['heat', faFire, w.displays.heat], ['areas', faDrawPolygon, w.mastAreas]] as const).map(([id, icon, text]) => (
            <button key={id} type="button" aria-pressed={as === id} onClick={() => setAs(id)} className={cn('flex items-center justify-center gap-1.5 rounded-md border px-1 py-2 text-xs', ring, as === id ? 'border-primary bg-primary font-medium text-primary-fg' : 'border-border hover:bg-surface-overlay')}><FontAwesomeIcon icon={icon} className="h-3 w-3" aria-hidden="true" />{text}</button>
          ))}
        </div>
        <div className="border-t border-border pt-4">
          <p className="mb-1 text-xs text-text-secondary">{w.densest}</p>
          <ul className="-mx-2">
            {busiest.map(({ i, dense }) => (
              <li key={i}>
                <button type="button" aria-pressed={mast === i} onClick={() => onMast(mast === i ? undefined : i)} className={cn('block w-full rounded-md px-2 py-1.5 text-start', ring, mast === i ? 'bg-primary-subtle' : 'hover:bg-surface-overlay')}>
                  <span className="flex justify-between gap-2 text-sm"><span className="truncate">{name(i)}</span><span className="font-medium tabular-nums">{n(dense)}</span></span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden="true"><span className="block h-full rounded-full bg-primary" style={{ width: `${(100 * dense) / top}%` }} /></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="border-t border-border pt-3 text-xs text-text-secondary">{w.onlyCounts}</p>
      </section>
    </>
  );
}
