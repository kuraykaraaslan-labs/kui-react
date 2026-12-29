'use client';
// The time of the city: a clock that the map reads in every frame and the panel four times a second, and the bar over the map that moves it.
import { useEffect, useId, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPause, faPlay } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { hour, minuteOf, type Clock } from './transit';
import type { Lang, W } from './words';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Watch = { clock: Clock; minute: number; pace: number; paces: number[]; from: number; to: number; play: (on: boolean) => void; move: (minute: number) => void; setPace: (n: number) => void };
/** `paces` are minutes of the city in a second; the middle one is the first. It stands still for visitors who asked for less motion. */
export function useClock({ start, paces, from, to }: { start: number; paces: number[]; from: number; to: number }): Watch {
  const [pace, setPace] = useState(1);
  const [clock, setClock] = useState<Clock>(() => ({ minute: start, since: performance.now(), rate: calm() ? 0 : paces[1] }));
  const [minute, setMinute] = useState(start);
  useEffect(() => {
    if (!clock.rate) return;
    const timer = setInterval(() => setMinute(minuteOf(clock, performance.now(), from, to)), 250);
    return () => clearInterval(timer);
  }, [clock, from, to]);
  const set = (next: Partial<Clock>) => { const now = performance.now(), moved = { minute: minuteOf(clock, now, from, to), since: now, rate: clock.rate, ...next }; setClock(moved); setMinute(moved.minute); };
  return { clock, minute, pace, paces, from, to, play: (on) => set({ rate: on ? paces[pace] : 0 }), move: (m) => set({ minute: m }), setPace: (n) => { setPace(n); if (clock.rate) set({ rate: paces[n] }); } };
}

type Props = { w: (typeof W)[Lang]; watch: Watch; /** What there is through the day, every `step` minutes. */ values: number[]; step: number; /** One of the values in words. */ say: (value: number) => string };
export function TimeBar({ w, watch, values, step, say }: Props) {
  const { clock, minute, pace, play, setPace } = watch, playing = clock.rate > 0;
  return (
    <div className="pointer-events-auto flex w-full items-center gap-2 rounded-lg border border-border bg-surface-raised/95 p-2 shadow-sm sm:gap-3">
      <Button size="sm" iconOnly aria-label={playing ? w.pause : w.play} onClick={() => play(!playing)}><FontAwesomeIcon icon={playing ? faPause : faPlay} className="h-3.5 w-3.5" aria-hidden="true" /></Button>
      <span className="w-14 shrink-0 text-lg font-semibold tabular-nums text-text-primary">{hour(minute)}</span>
      <DayCurve watch={watch} values={values} step={step} say={say} label={w.time} />
      <select aria-label={w.pace} value={pace} onChange={(e) => setPace(Number(e.target.value))} className="w-20 shrink-0 rounded-md border border-border bg-surface-base px-1.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
        {w.paces.map((name, i) => <option key={name} value={i}>{name}</option>)}
      </select>
    </div>
  );
}

/** A value through the day, and the slider that moves through it. */
export function DayCurve({ watch: { from, to, minute, move }, values, step, say, label }: { watch: Watch; values: number[]; step: number; say: (value: number) => string; label: string }) {
  const [over, setOver] = useState<number>();
  const past = useId();
  const at = (m: number) => values[Math.min(values.length - 1, Math.max(0, Math.round((m - from) / step)))];
  const share = (m: number) => ((m - from) / (to - from)) * 100;
  const curve = useMemo(() => {
    const top = Math.max(...values), n = values.length - 1;
    return `M0,100 ${values.map((v, i) => `L${((i / n) * 100).toFixed(2)},${(100 - (v / top) * 92).toFixed(1)}`).join(' ')} L100,100 Z`;
  }, [values]);
  return (
    <div className="relative min-w-0 flex-1 pb-3.5">
      <div className="relative h-9" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOver(from + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (to - from)); }} onPointerLeave={() => setOver(undefined)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={curve} style={{ fill: 'var(--chart-1)' }} opacity="0.28" />
          <clipPath id={past}><rect x="0" y="0" width={share(minute)} height="100" /></clipPath>
          <path d={curve} style={{ fill: 'var(--chart-1)' }} clipPath={`url(#${past})`} opacity="0.75" />
        </svg>
        <input type="range" className="city-day" min={from} max={to - 1} step={1} value={Math.floor(minute)} aria-label={label} aria-valuetext={`${hour(minute)}, ${say(at(minute))}`} onChange={(e) => move(Number(e.target.value))} />
        {over !== undefined && <span className="pointer-events-none absolute bottom-full z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded border border-border bg-surface-raised px-2 py-1 text-xs text-text-primary shadow-sm" style={{ left: `clamp(4.5rem, ${share(over)}%, calc(100% - 4.5rem))` }}>{hour(over)} · {say(at(over))}</span>}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 text-[0.625rem] leading-none text-text-secondary" aria-hidden="true">
        {[3, 6, 9, 12, 15, 18, 21].filter((h) => h * 60 > from).map((h) => <span key={h} className={cn('absolute bottom-0 -translate-x-1/2 tabular-nums', h % 6 && 'hidden sm:inline')} style={{ left: `${share(h * 60)}%` }}>{hour(h * 60)}</span>)}
      </div>
    </div>
  );
}
