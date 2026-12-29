'use client';
// The vehicles of a simulated day beside the map and the time bar over it: what they carry, how fast they are, how late, and one line in detail.
// One clock for both: the map draws its vehicles from it in every frame, this panel reads it four times a second.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBus, faTrainSubway, faTrainTram, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { formatMinutes, TimeBar, useTimeBar } from '@/modules/ui/TimeBar';
import type { City } from './city';
import type { Data } from './layers';
import { buildDay, calls, DAWN, DUSK, every, farAt, figures, fullness, nextStop, PLACES, vehicles, type Day, type Kind } from './transit';
import { STATES, TINT, TINTS, type Pick as Picked, type Run, type Tint } from './view';
import type { Lang, W } from './words';

const ICON = { metro: faTrainSubway, tram: faTrainTram, bus: faBus };
/** Minutes of the city in a second. */
const PACES = [0.25, 0.6, 3];
/** Just before the morning rush. */
const START = 460;
const colourOf = (kind: Kind, id: string) => (kind === 'metro' ? (id === 'M1' ? '#dc2626' : '#b45309') : TINT[kind]);
const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

type Props = { w: (typeof W)[Lang]; city: City; data: Data; number: Intl.NumberFormat; /** Over the map, once it stands. */ bar: HTMLElement | null; drive: (run?: Run) => void; /** The names of the stops of every line. */ stops: Record<string, string[]>; pick?: Picked; onPick: (pick?: Picked) => void };

export function Transit({ w, city, data, number, bar, drive, stops, pick, onPick }: Props) {
  const day = useMemo(() => buildDay(city, data), [city, data]);
  const watch = useTimeBar({ start: START, paces: PACES.map((rate, i) => ({ rate, label: w.paces[i] })), defaultPace: 1, autoPlay: true, from: DAWN, to: DUSK });
  const { clock, value: minute } = watch;
  const [tint, setTint] = useState<Tint>('line');
  const chosen = pick ? day.lines.findIndex((l) => l.id === pick.line) : -1;
  const trip = pick?.trip, stop = pick?.stop;

  useEffect(() => { drive({ day, clock, tint, line: chosen < 0 ? undefined : chosen, trip, stop }); }, [drive, day, clock, tint, chosen, trip, stop]);
  useEffect(() => () => drive(undefined), [drive]);

  const all = useMemo(() => vehicles(day, minute), [day, minute]);
  const whole = useMemo(() => figures(day, all, minute), [day, all, minute]);
  const lines = useMemo(() => day.lines.map((_, i) => figures(day, all, minute, i)), [day, all, minute]);
  const one = (n: number) => new Intl.NumberFormat(number.resolvedOptions().locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(n);
  const ends = (i: number) => { const at = stops[day.lines[i].id]; return [at[0], at[at.length - 1]] as [string, string]; };
  /** One vehicle until its journey ends; after that its line. */
  const ride = trip === undefined || minute > day.trips[trip].leave[day.trips[trip].leave.length - 1] ? undefined : trip;
  const picked = chosen < 0 || ride !== undefined || stop !== undefined ? undefined : { line: day.lines[chosen], figures: lines[chosen], ends: ends(chosen) };

  return (
    <>
      {bar && createPortal(
        <div className="flex flex-col items-start gap-2">
          {tint !== 'line' && (
            <ul className="space-y-1 rounded-lg border border-border bg-surface-raised/90 px-3 py-2 text-xs text-text-primary">
              {w.steps[tint].map((text, i) => <li key={text} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: STATES[i] }} />{text}</li>)}
            </ul>
          )}
          <TimeBar className="pointer-events-auto bg-surface-raised/95 shadow-sm" {...watch.bar} messages={{ label: w.time, play: w.play, pause: w.pause, time: w.time, pace: w.pace }} values={day.aboard} valueEvery={5} formatValue={(v) => w.aboardAt(number.format(v))} />
        </div>, bar)}

      <section className="space-y-4" aria-labelledby="transit">
        {ride !== undefined && <Ride w={w} day={day} trip={ride} minute={minute} number={number} stops={stops} onPick={onPick} />}
        {stop !== undefined && chosen >= 0 && <Stop w={w} day={day} pick={{ line: pick!.line, stop }} minute={minute} number={number} stops={stops} onPick={onPick} />}
        {picked && (
          <div className="space-y-3 border-b border-border pb-4">
            <div className="flex items-start gap-2">
              <Sign kind={picked.line.kind} id={picked.line.id} />
              <h3 className="min-w-0 flex-1 text-sm font-semibold">{w.kinds[picked.line.kind]} {picked.line.id}<span className="block text-xs font-normal text-text-secondary">{w.ends(...picked.ends)}</span></h3>
              <button type="button" aria-label={w.closeLine} onClick={() => onPick(undefined)} className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary', ring)}><FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" /></button>
            </div>
            <dl className="space-y-1 text-sm">
              {([[w.every, `${every(picked.line.kind, minute)} ${w.minutesShort}`], [w.speed, `${one(picked.figures.speed)} ${w.kmh}`], [w.lateBy, `${one(picked.figures.late)} ${w.minutesShort}`], [w.caught, String(picked.figures.bunched)]] as const).map(([name, value]) => (
                <div key={name} className="flex justify-between gap-2"><dt className="text-text-secondary">{name}</dt><dd className="font-medium tabular-nums">{value}</dd></div>
              ))}
            </dl>
            <Traces w={w} day={day} line={chosen} minute={minute} ends={picked.ends} />
          </div>
        )}

        <div>
          <h2 id="transit" className="text-sm font-semibold">{w.transit}</h2>
          <p className="mt-1 text-xs text-text-secondary">{w.transitText}</p>
        </div>
        <dl className="grid grid-cols-2 gap-2">
          {([[w.running, number.format(whole.running)], [w.aboard, number.format(whole.aboard)], [w.speed, `${one(whole.speed)} ${w.kmh}`], [w.onTime, `${whole.onTime}%`]] as const).map(([name, value]) => (
            <div key={name} className="flex flex-col-reverse justify-end rounded-md border border-border px-3 py-2"><dt className="text-xs text-text-secondary">{name}</dt><dd className="text-lg font-semibold tabular-nums">{value}</dd></div>
          ))}
        </dl>
        <div role="group" aria-label={w.tint}>
          <p className="mb-1.5 text-xs text-text-secondary" aria-hidden="true">{w.tint}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {TINTS.map((t) => <button key={t} type="button" aria-pressed={tint === t} onClick={() => setTint(t)} className={cn('rounded-md border px-1 py-2 text-xs', ring, tint === t ? 'border-primary bg-primary font-medium text-primary-fg' : 'border-border hover:bg-surface-overlay')}>{w.tints[t]}</button>)}
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <p className="mb-1 text-xs text-text-secondary">{w.linesNow}</p>
          <ul className="-mx-2">
            {day.lines.map((l, i) => {
              const f = lines[i], full = Math.round(f.full * 100);
              return (
                <li key={l.id}>
                  <button type="button" aria-pressed={chosen === i} onClick={() => onPick(chosen === i ? undefined : { line: l.id })} className={cn('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-start', ring, chosen === i ? 'bg-primary-subtle' : 'hover:bg-surface-overlay')}>
                    <Sign kind={l.kind} id={l.id} />
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-2 text-xs"><span className="truncate"><span className="sr-only">{w.kinds[l.kind]} {l.id}, </span>{f.running ? w.count(f.running) : w.nothing}</span><span className="font-medium tabular-nums">{full}%</span></span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden="true"><span className="block h-full rounded-full" style={{ width: `${full}%`, background: STATES[fullness(f.full)] }} /></span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

/** The name of a line on its colour. */
function Sign({ kind, id }: { kind: Kind; id: string }) {
  return <span className="inline-flex h-6 w-12 shrink-0 items-center justify-center gap-1 rounded text-xs font-semibold text-white" style={{ background: colourOf(kind, id) }} aria-hidden="true"><FontAwesomeIcon icon={ICON[kind]} className="h-2.5 w-2.5" />{id}</span>;
}

type Detail = Pick<Props, 'w' | 'number' | 'stops' | 'onPick'> & { day: Day; minute: number };
function Head({ kind, id, title, text, close, onClose }: { kind: Kind; id: string; title: string; text: string; close: string; onClose: () => void }) {
  return (
    <div className="flex items-start gap-2">
      <Sign kind={kind} id={id} />
      <h3 className="min-w-0 flex-1 text-sm font-semibold">{title}<span className="block text-xs font-normal text-text-secondary">{text}</span></h3>
      <button type="button" aria-label={close} onClick={onClose} className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary', ring)}><FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" /></button>
    </div>
  );
}
/** One vehicle: what it carries, how late it is, and its journey from stop to stop. */
function Ride({ w, day, trip, minute, number, stops, onPick }: Detail & { trip: number }) {
  const t = day.trips[trip], { id, kind } = day.lines[t.line], names = t.way ? [...stops[id]].reverse() : stops[id], colour = colourOf(kind, id);
  const next = nextStop(t, minute) ?? 0, here = minute >= t.arrive[next], from = Math.max(0, here ? next : next - 1), started = minute >= t.arrive[0];
  return (
    <div className="space-y-3 border-b border-border pb-4">
      <Head kind={kind} id={id} title={`${w.kinds[kind]} ${id}`} text={w.towards(names[names.length - 1])} close={w.closeVehicle} onClose={() => onPick(undefined)} />
      <dl className="space-y-1 text-sm">
        {([[w.passengers, w.of(number.format(started ? t.load[from] : 0), number.format(PLACES[kind]))], [w.delay, w.behind(Math.round(t.late[from]))], [w.next, here ? `${names[next]} · ${w.hereNow}` : `${names[next]}, ${w.wait(Math.round(t.arrive[next] - minute))}`]] as const).map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3"><dt className="shrink-0 text-text-secondary">{name}</dt><dd className="text-end font-medium tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <div>
        <p className="mb-1.5 text-xs text-text-secondary">{w.journey}</p>
        <ol>
          {names.map((name, i) => (
            <li key={i} aria-current={here && i === next ? 'step' : undefined} className={cn('relative flex items-center gap-2.5 py-1 ps-0.5 text-xs', i < next ? 'text-text-secondary' : 'text-text-primary')}>
              {i < names.length - 1 && <span className={cn('absolute start-[0.5rem] top-1/2 h-full w-0.5 -translate-x-1/2', i < from && 'opacity-40')} style={{ background: colour }} aria-hidden="true" />}
              <span className="relative inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full border-2 bg-surface-base" style={{ borderColor: colour }} aria-hidden="true">{here && i === next && <span className="h-1.5 w-1.5 rounded-full" style={{ background: colour }} />}</span>
              <span className={cn('min-w-0 flex-1 truncate', i === next && 'font-semibold')}>{name}</span>
              <span className="tabular-nums">{formatMinutes(t.arrive[i])}</span>
            </li>
          ))}
        </ol>
      </div>
      <button type="button" onClick={() => onPick({ line: id })} className={cn('w-full rounded-md border border-border px-2 py-2 text-xs hover:bg-surface-overlay', ring)}>{w.wholeLine}: {w.kinds[kind]} {id}</button>
    </div>
  );
}
/** One stop: what leaves from it next, and who lives and works around it. */
function Stop({ w, day, pick, minute, number, stops, onPick }: Detail & { pick: { line: string; stop: number } }) {
  const line = day.lines.find((l) => l.id === pick.line)!, list = calls(day, pick, minute).slice(0, 7), way = line.ways[0];
  return (
    <div className="space-y-3 border-b border-border pb-4">
      <Head kind={line.kind} id={line.id} title={stops[line.id][pick.stop]} text={w.stopNames[line.kind]} close={w.closeStop} onClose={() => onPick(undefined)} />
      <div>
        <p className="mb-1 text-xs text-text-secondary">{list.length ? w.departures : w.noMore}</p>
        <ul className="-mx-2">
          {list.map((c) => {
            const l = day.lines[c.line], names = stops[l.id];
            return (
              <li key={c.trip}>
                <button type="button" onClick={() => onPick({ line: l.id, trip: c.trip })} className={cn('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-start hover:bg-surface-overlay', ring)}>
                  <Sign kind={l.kind} id={l.id} />
                  <span className="min-w-0 flex-1 text-xs"><span className="block truncate font-medium">{w.towards(c.way ? names[0] : names[names.length - 1])}</span><span className="block text-text-secondary">{w.filled(Math.round(c.full * 100))} · {w.behind(Math.round(c.late))}</span></span>
                  <span className="shrink-0 text-xs font-medium tabular-nums">{w.wait(Math.round(c.wait))}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <dl className="space-y-1 text-sm">
        {([[w.walkPeople, way.people[pick.stop]], [w.walkJobs, way.jobs[pick.stop]]] as const).map(([name, value]) => <div key={name} className="flex justify-between gap-3"><dt className="text-text-secondary">{name}</dt><dd className="font-medium tabular-nums">{number.format(value)}</dd></div>)}
      </dl>
    </div>
  );
}

const BEFORE = 35, AFTER = 15, WIDE = 280, HIGH = 170;
/** Time against distance for one line: every trip is a trace, in the colour of its direction. */
function Traces({ w, day, line, minute, ends }: { w: Props['w']; day: Day; line: number; minute: number; ends: [string, string] }) {
  const { length, ways } = day.lines[line], from = minute - BEFORE, span = BEFORE + AFTER;
  const x = (m: number) => ((m - from) / span) * WIDE, y = (way: 0 | 1, far: number) => ((way ? length - far : far) / length) * HIGH;
  const traces = day.trips.flatMap((t, i) => {
    if (t.line !== line || t.arrive[t.arrive.length - 1] < from || t.arrive[0] > minute + AFTER) return [];
    const points = t.arrive.flatMap((a, k) => [[a, ways[t.way].at[k]], [t.leave[k], ways[t.way].at[k]]] as [number, number][]);
    const far = farAt(day, t, minute);
    return [{ i, way: t.way, d: points.map(([m, f]) => `${x(m).toFixed(1)},${y(t.way, f).toFixed(1)}`).join(' '), now: far === undefined ? undefined : y(t.way, far) }];
  });
  const first = Math.ceil(from / 15) * 15, ticks = [0, 15, 30, 45].map((n) => first + n).filter((m) => m <= minute + AFTER);
  const INK = ['var(--chart-1)', 'var(--chart-2)'];
  return (
    <figure>
      <figcaption className="text-xs font-medium">{w.diagram}</figcaption>
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">{[ends[1], ends[0]].map((name, i) => <li key={i} className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: INK[i] }} />{w.towards(name)}</li>)}</ul>
      <p className="mt-2 truncate text-xs text-text-secondary" aria-hidden="true">{ends[0]}</p>
      <svg viewBox={`0 0 ${WIDE} ${HIGH}`} className="my-1 block w-full overflow-hidden" role="img" aria-label={`${w.diagram}: ${w.ends(...ends)}, ${formatMinutes(Math.max(DAWN, from))}–${formatMinutes(minute + AFTER)}`}>
        {ways[0].at.map((far) => <line key={far} x1="0" x2={WIDE} y1={y(0, far)} y2={y(0, far)} style={{ stroke: 'var(--border)' }} strokeWidth="1" />)}
        {traces.map((t) => <polyline key={t.i} points={t.d} fill="none" style={{ stroke: INK[t.way] }} strokeWidth="1.75" strokeLinejoin="round" />)}
        <rect x={x(minute)} y="0" width={WIDE} height={HIGH} style={{ fill: 'var(--surface-raised)' }} opacity="0.65" />
        <line x1={x(minute)} x2={x(minute)} y1="0" y2={HIGH} style={{ stroke: 'var(--text-primary)' }} strokeWidth="1" />
        {traces.map((t) => t.now !== undefined && <circle key={t.i} cx={x(minute)} cy={t.now} r="4" style={{ fill: INK[t.way], stroke: 'var(--surface-raised)' }} strokeWidth="2" />)}
      </svg>
      <p className="truncate text-xs text-text-secondary" aria-hidden="true">{ends[1]}</p>
      <div className="relative mt-1 h-4 text-[0.625rem] text-text-secondary" aria-hidden="true">
        {ticks.filter((m) => Math.abs(m - minute) > 6).map((m) => <span key={m} className="absolute -translate-x-1/2 tabular-nums" style={{ left: `${Math.max(5, Math.min(95, ((m - from) / span) * 100))}%` }}>{formatMinutes(m)}</span>)}
        <span className="absolute -translate-x-1/2 font-medium text-text-primary" style={{ left: `${(BEFORE / span) * 100}%` }}>{w.nowMark}</span>
      </div>
      <p className="mt-1 text-xs text-text-secondary">{w.diagramText}</p>
    </figure>
  );
}
