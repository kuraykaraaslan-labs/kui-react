'use client';
import { useEffect, useId, useMemo, useState } from 'react';
import type { HTMLAttributes, PointerEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPause, faPlay } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from './Button';
import { animationDuration } from './Chart/theme';

/**
 * TimeBar: play, pause and move through a stretch of time (a simulated day, a recording, a history).
 * The curve of a value over that time is the track of the slider, so the busy hours are seen before they are played.
 *
 * - `TimeBar` is controlled: the value, whether it plays and the pace come in, the changes go out.
 * - `TimeCurve` is only the curve with its slider, for a second value over the same time.
 * - `useTimeBar` is the clock behind them: `<TimeBar {...time.bar} />`. A canvas or a 3D scene reads
 *   `timeAt(time.clock, performance.now())` in its own frames and needs no render of React to move.
 *
 * Time is counted in minutes and shown as HH:MM by default; with `formatTime` and `tickEvery` it is any unit.
 */

export type TimeBarMessages = { label: string; play: string; pause: string; time: string; pace: string };

export const DEFAULT_TIME_BAR_MESSAGES: TimeBarMessages = {
  label: 'Time controls',
  play: 'Play',
  pause: 'Pause',
  time: 'Time',
  pace: 'Pace',
};

/** `rate`: how much of the bar's time passes in one real second. */
export type TimeBarPace = { label: string; rate: number };

/** A clock that is not counted but worked out: `value` was right at `since`, and has moved by `rate` a second from there. */
export type TimeBarClock = { value: number; since: number; rate: number; from: number; to: number };

/** The time of the clock at `now` (`performance.now()`). At `to` it begins again at `from`. */
export function timeAt({ value, since, rate, from, to }: TimeBarClock, now: number): number {
  const span = to - from;
  if (!(span > 0)) return from;
  const passed = value - from + (Math.max(0, now - since) / 1000) * rate;
  return from + (((passed % span) + span) % span);
}

/** Minutes after midnight as `HH:MM`. */
export function formatMinutes(value: number): string {
  const m = Math.floor(value);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`;
}

type UseTimeBarOptions = {
  from?: number;
  /** The end, not itself reached: the clock begins again there. */
  to?: number;
  start?: number;
  /** Which paces can be chosen. Default: one, 10 a second. */
  paces?: TimeBarPace[];
  /** Index in `paces` of the first pace. */
  defaultPace?: number;
  /** Play from the start. It still waits for visitors who asked for less motion. */
  autoPlay?: boolean;
};

const ONE_PACE: TimeBarPace[] = [{ label: '1×', rate: 10 }];
const REFRESH_MS = 250;

export function useTimeBar({ from = 0, to = 1440, start = from, paces = ONE_PACE, defaultPace = 0, autoPlay = false }: UseTimeBarOptions = {}) {
  const [pace, setPace] = useState(defaultPace);
  const [clock, setClock] = useState<TimeBarClock>({ value: start, since: 0, rate: 0, from, to });
  const [value, setValue] = useState(start);

  const set = (next: Partial<TimeBarClock>) => {
    const now = performance.now();
    const moved = { ...clock, value: timeAt(clock, now), since: now, ...next };
    setClock(moved);
    setValue(moved.value);
  };

  // Not in the first render: the server knows neither the time nor the visitor's motion setting.
  const firstRate = paces[defaultPace]?.rate ?? 0;
  useEffect(() => {
    if (!autoPlay || animationDuration() === 0) return;
    const begin = requestAnimationFrame((now) => setClock((c) => ({ ...c, since: now, rate: firstRate })));
    return () => cancelAnimationFrame(begin);
  }, [autoPlay, firstRate]);

  useEffect(() => {
    if (!clock.rate) return;
    const timer = setInterval(() => setValue(timeAt(clock, performance.now())), REFRESH_MS);
    return () => clearInterval(timer);
  }, [clock]);

  const playing = clock.rate !== 0;
  return {
    /** For drawing in every frame: `timeAt(clock, performance.now())`. */
    clock,
    /** The time as React shows it, renewed four times a second while it plays. */
    value,
    /** The props of `TimeBar`. */
    bar: {
      from,
      to,
      value,
      playing,
      paces,
      pace,
      onChange: (next: number) => set({ value: next }),
      onPlayingChange: (on: boolean) => set({ rate: on ? (paces[pace]?.rate ?? 0) : 0 }),
      onPaceChange: (index: number) => {
        setPace(index);
        if (playing) set({ rate: paces[index]?.rate ?? 0 });
      },
    },
  };
}

type TimeCurveProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> & {
  value: number;
  onChange: (value: number) => void;
  from?: number;
  to?: number;
  /** How far one arrow key moves. */
  step?: number;
  /** The curve: the first value is at `from`, the next ones `valueEvery` apart. Without values the track is a plain line. */
  values?: number[];
  /** Default: the values reach from `from` to `to`. */
  valueEvery?: number;
  formatTime?: (time: number) => string;
  /** One of `values` in words, for the card under the pointer and for screen readers. */
  formatValue?: (value: number) => string;
  /** The time between two labels under the curve; in a narrow bar every second one is left out. */
  tickEvery?: number;
  /** The name of the slider. */
  label?: string;
  disabled?: boolean;
};

const SLIDER =
  'absolute inset-0 m-0 h-full w-full cursor-ew-resize appearance-none rounded bg-transparent ' +
  '[&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:h-full [&::-moz-range-track]:bg-transparent ' +
  '[&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-[3px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-sm [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-text-primary ' +
  '[&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-[3px] [&::-moz-range-thumb]:rounded-sm [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-text-primary ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed';

export function TimeCurve({
  value, onChange, from = 0, to = 1440, step = 1, values, valueEvery, formatTime = formatMinutes, formatValue = String,
  tickEvery = 180, label = DEFAULT_TIME_BAR_MESSAGES.time, disabled, className, ...rest
}: TimeCurveProps) {
  const [over, setOver] = useState<number>();
  const past = useId();
  const span = Math.max(to - from, Number.EPSILON);
  const count = values?.length ?? 0;
  const every = valueEvery ?? span / Math.max(1, count - 1);
  const share = (time: number) => Math.max(0, Math.min(100, ((time - from) / span) * 100));

  const curve = useMemo(() => {
    if (!values?.length) return 'M0,92 L100,92 L100,100 L0,100 Z';
    const top = Math.max(...values, 0) || 1;
    const y = (v: number) => (100 - (Math.max(0, v) / top) * 92).toFixed(1);
    const points = values.map((v, i) => `L${Math.min(100, ((i * every) / span) * 100).toFixed(2)},${y(v)}`);
    return `M0,100 ${points.join(' ')} L100,${y(values[values.length - 1])} L100,100 Z`;
  }, [values, every, span]);

  const say = (time: number) => {
    if (!values?.length) return undefined;
    return formatValue(values[Math.max(0, Math.min(count - 1, Math.round((time - from) / every)))]);
  };
  const ticks: { at: number; minor: boolean }[] = [];
  if (tickEvery > 0) {
    for (let n = Math.floor(from / tickEvery) + 1; n * tickEvery < to; n++) ticks.push({ at: n * tickEvery, minor: n % 2 !== 0 });
  }
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width) setOver(from + Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * span);
  };
  const said = say(value);

  return (
    // Time runs from left to right in every language, as in a chart.
    <div dir="ltr" className={cn('relative min-w-0 pb-3.5', disabled && 'opacity-50', className)} {...rest}>
      <div className="relative h-9" onPointerMove={disabled ? undefined : point} onPointerLeave={() => setOver(undefined)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <clipPath id={past}><rect x="0" y="0" width={share(value)} height="100" /></clipPath>
          <path d={curve} style={{ fill: 'var(--chart-1)' }} opacity="0.28" />
          <path d={curve} style={{ fill: 'var(--chart-1)' }} opacity="0.75" clipPath={`url(#${past})`} />
        </svg>
        <input
          type="range"
          min={from}
          max={to - step}
          step={step}
          value={from + Math.floor((value - from) / step) * step}
          disabled={disabled}
          aria-label={label}
          aria-valuetext={said ? `${formatTime(value)}, ${said}` : formatTime(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          className={SLIDER}
        />
        {over !== undefined && (
          <span
            className="pointer-events-none absolute bottom-full z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded border border-border bg-surface-raised px-2 py-1 text-xs text-text-primary shadow-sm"
            style={{ left: `clamp(4.5rem, ${share(over)}%, calc(100% - 4.5rem))` }}
            aria-hidden="true"
          >
            {[formatTime(over), say(over)].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>
      <div className="pointer-events-none @container absolute inset-x-0 bottom-0 h-2.5 text-[0.625rem] leading-none text-text-secondary" aria-hidden="true">
        {ticks.map(({ at, minor }) => (
          <span key={at} className={cn('absolute bottom-0 hidden -translate-x-1/2 tabular-nums', minor ? '@2xs:inline' : '@min-[8rem]:inline')} style={{ left: `${share(at)}%` }}>
            {formatTime(at)}
          </span>
        ))}
      </div>
    </div>
  );
}

type TimeBarProps = Omit<TimeCurveProps, 'label'> & {
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  /** With fewer than two there is nothing to choose, and no menu. */
  paces?: TimeBarPace[];
  /** Index in `paces`. */
  pace?: number;
  onPaceChange?: (index: number) => void;
  messages?: Partial<TimeBarMessages>;
};

export function TimeBar({
  value, onChange, from, to, step, values, valueEvery, formatTime = formatMinutes, formatValue, tickEvery, disabled,
  playing, onPlayingChange, paces = [], pace = 0, onPaceChange, messages, className, ...rest
}: TimeBarProps) {
  const t = { ...DEFAULT_TIME_BAR_MESSAGES, ...messages };
  return (
    <div
      role="group"
      aria-label={t.label}
      className={cn('flex w-full items-center gap-2 rounded-lg border border-border bg-surface-raised p-2 sm:gap-3', className)}
      {...rest}
    >
      <Button size="sm" iconOnly disabled={disabled} aria-label={playing ? t.pause : t.play} onClick={() => onPlayingChange(!playing)}>
        <FontAwesomeIcon icon={playing ? faPause : faPlay} className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
      <span className={cn('min-w-14 shrink-0 text-lg font-semibold tabular-nums text-text-primary', disabled && 'opacity-50')}>{formatTime(value)}</span>
      <TimeCurve
        className="flex-1"
        label={t.time}
        {...{ value, onChange, from, to, step, values, valueEvery, formatTime, formatValue, tickEvery, disabled }}
      />
      {paces.length > 1 && (
        <select
          aria-label={t.pace}
          value={pace}
          disabled={disabled}
          onChange={(e) => onPaceChange?.(Number(e.target.value))}
          className="w-20 shrink-0 rounded-md border border-border bg-surface-base px-1.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
        >
          {paces.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </select>
      )}
    </div>
  );
}
