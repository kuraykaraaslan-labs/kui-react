// A day of public transport in the made-up city: every trip of every line, with who gets on and off, what the traffic does to it and how far it
// falls behind its timetable. Pure, like city.ts: the same seed gives the same day. Minutes from midnight, metres.
import { LINES, type City, type DistrictId, type P } from './city';
import { away, districtAt, type Data } from './layers';

export type Kind = 'metro' | 'tram' | 'bus';
export const KINDS: Kind[] = ['metro', 'tram', 'bus'];
/** The first departure and the end of the day. */
export const DAWN = 300, DUSK = 1440;
export const PLACES: Record<Kind, number> = { metro: 640, tram: 210, bus: 85 };
/** Metres a minute between two stops, on a free road. */
const PACE: Record<Kind, number> = { metro: 700, tram: 420, bus: 470 };
/** How much a full road slows it down. */
const HELD: Record<Kind, number> = { metro: 0, tram: 0.25, bus: 0.85 };
/** Minutes with open doors, and more for each passenger who gets on. */
const DOORS: Record<Kind, [number, number]> = { metro: [0.55, 0.0008], tram: [0.35, 0.006], bus: [0.22, 0.026] };
/** How far people walk to a stop. */
const WALK: Record<Kind, number> = { metro: 560, tram: 330, bus: 260 };
/** Minutes between two departures: rush hour, day, early and late. */
const EVERY: Record<Kind, [number, number, number]> = { metro: [3, 5, 9], tram: [5, 7, 12], bus: [5, 8, 14] };
/** The part of the people and jobs around a stop that travels with this kind in a day. */
const TAKES: Record<Kind, number> = { metro: 0.8, tram: 0.34, bus: 0.23 };
/** Later than this many minutes is not on time. */
export const ON_TIME = 3;

const bell = (t: number, at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2));
/** How strongly people leave home, and their work, at a minute of the day. */
const outward = (t: number) => 0.18 * bell(t, 780, 330) + bell(t, 465, 62) + 0.14 * bell(t, 1170, 120);
const homeward = (t: number) => 0.2 * bell(t, 800, 300) + bell(t, 1065, 80) + 0.16 * bell(t, 1290, 90);
/** How full the roads are, 0 to 1. */
export const crush = (t: number) => Math.min(1, 0.2 + 0.8 * bell(t, 490, 65) + 0.85 * bell(t, 1070, 85) + 0.2 * bell(t, 780, 200));
export const every = (kind: Kind, t: number) => EVERY[kind][crush(t) > 0.62 ? 0 : t < 390 || t > 1230 ? 2 : 1];

/** One way of a line: its road, how far along it each stop lies, and the people and jobs around them. */
type Way = { path: P[]; far: number[]; at: number[]; people: number[]; jobs: number[]; load: number[] };
/** A trip: where it is at which minute (arrival and departure at every stop), what it carries after each stop and how late it is there. */
export type Trip = { line: number; way: 0 | 1; arrive: number[]; leave: number[]; load: number[]; late: number[]; left: number };
export type TransitLine = { id: string; kind: Kind; ways: [Way, Way]; length: number };
export type Day = { lines: TransitLine[]; trips: Trip[]; /** Passengers aboard every five minutes from DAWN. */ aboard: number[] };

const lengths = (path: P[]) => path.reduce<number[]>((out, p, i) => [...out, i ? out[i - 1] + away(path[i - 1], p) : 0], []);
/** How far along a path the point nearest to p lies. */
function reach(path: P[], far: number[], p: P): number {
  let best = 0, least = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = far[i] - far[i - 1] || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l)));
    const d = away(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (d < least) { least = d; best = far[i - 1] + l * t; }
  }
  return best;
}
/** The point at a distance along a way, and the direction it goes there. */
export function pointAt(way: Pick<Way, 'path' | 'far'>, d: number): { at: P; to: P } {
  const { path, far } = way;
  let lo = 1, hi = path.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (far[m] < d) lo = m + 1; else hi = m; }
  const a = path[lo - 1], b = path[lo], l = far[lo] - far[lo - 1] || 1, t = Math.max(0, Math.min(1, (d - far[lo - 1]) / l));
  return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], to: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}

/** The roads of all lines and their stops, by the name of the line. */
export type Road = { id: string; kind: Kind; path: P[]; stops: P[] };
export const roadsOf = (data: Data): Road[] => [
  ...LINES.map((l, i) => ({ id: `M${i + 1}`, kind: 'metro' as const, path: l.stops, stops: l.stops })),
  ...data.lines.flatMap((l) => (l.kind === 'tram' || l.kind === 'bus' ? [{ id: l.name, kind: l.kind, path: l.path, stops: l.stops }] : [])),
];
/** A stop has the name of its district, with a number where the line stops there more than once. */
export function stopNames(city: City, road: Road, names: Record<DistrictId, string>): string[] {
  const at = road.stops.map((p) => districtAt(city, p));
  return at.map((d, i) => (at.filter((x) => x === d).length > 1 ? `${names[d]} ${at.slice(0, i + 1).filter((x) => x === d).length}` : names[d]));
}

export function buildDay(city: City, data: Data, seed = 7): Day {
  let s = seed;
  const dice = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lines = roadsOf(data).map(({ id, kind, path, stops }): TransitLine => {
    const around = stops.map((p) => city.buildings.reduce(([n, j], b) => (away(b.at, p) < WALK[kind] ? [n + b.people, j + b.jobs] : [n, j]), [0, 0]));
    const one = (back: boolean): Way => {
      const road = back ? [...path].reverse() : path, halts = back ? [...stops].reverse() : stops, near = back ? [...around].reverse() : around, far = lengths(road);
      const at = halts.map((p, i) => (i === 0 ? 0 : i === halts.length - 1 ? far[far.length - 1] : reach(road, far, p)));
      // The main roads it shares between two stops, by how full they are.
      const load = at.slice(1).map((to, i) => {
        let sum = 0;
        for (let k = 0; k < 6; k++) { const { at: p } = pointAt({ path: road, far }, at[i] + ((k + 0.5) / 6) * (to - at[i])); sum += data.traffic.reduce((m, r) => (away(r.path[0], p) < 80 ? Math.max(m, 0.5 + r.load * 0.5) : m), 0.25); }
        return sum / 6;
      });
      return { path: road, far, at, people: near.map((n) => n[0]), jobs: near.map((n) => n[1]), load };
    };
    const ways: [Way, Way] = [one(false), one(true)];
    return { id, kind, ways, length: ways[0].far[ways[0].far.length - 1] };
  });

  const trips: Trip[] = [];
  lines.forEach(({ kind, ways }, line) => ways.forEach((way, side) => {
    const stops = way.at.length, seats = PLACES[kind];
    const waiting = new Array<number>(stops).fill(0), last = new Array<number>(stops).fill(DAWN - 10);
    for (let due = DAWN + dice() * 6; due < DUSK - 18; due += every(kind, due)) {
      const trip: Trip = { line, way: side as 0 | 1, arrive: [], leave: [], load: [], late: [], left: 0 };
      // Drivers differ, and now and then a bus is held up: a blocked lane, a door that does not close.
      const loose = kind === 'metro' ? 0 : kind === 'tram' ? 0.5 : 1, hand = 1 + (dice() - 0.45) * 0.26 * loose;
      const trouble = dice() < 0.1 * loose ? 1 + Math.floor(dice() * (stops - 2)) : -1, lost = 2 + dice() * 4;
      let now = due + dice() * 1.8 * loose, plan = due, load = 0;
      for (let i = 0; i < stops; i++) {
        if (i) {
          const metres = way.at[i] - way.at[i - 1], held = HELD[kind] * way.load[i - 1];
          now += (metres / PACE[kind]) * (1 + held * crush(now) * 1.5) * hand;
          // The timetable knows a usual day, not this one.
          plan += (metres / PACE[kind]) * (1 + held * (0.35 + 0.65 * crush(plan)) * 1.1);
          // One vehicle does not overtake the one before it.
          now = Math.max(now, last[i] + 0.25);
        }
        trip.arrive.push(now);
        trip.late.push(Math.max(0, now - plan));
        const pull = (k: number) => way.jobs[k] * outward(now) + way.people[k] * homeward(now) + 1;
        let ahead = 0, all = 0;
        for (let k = 0; k < stops; k++) { const n = pull(k); all += n; if (k > i) ahead += n; }
        load -= i === stops - 1 ? load : i ? Math.round(load * (pull(i) / (pull(i) + ahead))) : 0;
        waiting[i] += TAKES[kind] * 0.0062 * (way.people[i] * outward(now) + way.jobs[i] * homeward(now)) * (ahead / all) * Math.max(0, now - last[i]);
        const on = Math.min(seats - load, Math.floor(waiting[i]));
        waiting[i] -= on; load += on;
        trip.left += i < stops - 1 ? Math.floor(waiting[i]) : 0;
        now += i === stops - 1 ? 0 : DOORS[kind][0] + DOORS[kind][1] * on + (i === trouble ? lost : 0);
        plan += i === stops - 1 ? 0 : DOORS[kind][0] * 1.5;
        // Ahead of the timetable it waits.
        if (now < plan && i && i < stops - 1) now += Math.min(0.5, plan - now);
        last[i] = now;
        trip.leave.push(now); trip.load.push(load);
      }
      trips.push(trip);
    }
  }));
  const aboard = Array.from({ length: (DUSK - DAWN) / 5 + 1 }, (_, i) => trips.reduce((n, t) => n + (loadAt(t, DAWN + i * 5) ?? 0), 0));
  return { lines, trips, aboard };
}

/** The stop a trip has last reached, or -1 when it is not on the road. */
function leg(t: Trip, minute: number): number {
  if (minute < t.arrive[0] || minute >= t.arrive[t.arrive.length - 1]) return -1;
  let i = 0;
  while (t.arrive[i + 1] <= minute) i++;
  return i;
}
const loadAt = (t: Trip, minute: number) => { const i = leg(t, minute); return i < 0 ? undefined : t.load[i]; };
/** How far along its way a trip is. It speeds up and slows down between two stops. */
export function farAt(day: Day, t: Trip, minute: number): number | undefined {
  const i = leg(t, minute);
  if (i < 0) return undefined;
  const at = day.lines[t.line].ways[t.way].at;
  if (minute <= t.leave[i]) return at[i];
  const x = (minute - t.leave[i]) / (t.arrive[i + 1] - t.leave[i]);
  return at[i] + (at[i + 1] - at[i]) * (x * 0.6 + (3 * x * x - 2 * x ** 3) * 0.4);
}

/** A vehicle at a minute. */
export type Vehicle = { trip: number; line: number; way: 0 | 1; far: number; at: P; to: P; full: number; load: number; late: number };
export function vehicles(day: Day, minute: number): Vehicle[] {
  return day.trips.flatMap((t, trip) => {
    const far = farAt(day, t, minute);
    if (far === undefined) return [];
    const i = leg(t, minute), { kind, ways } = day.lines[t.line];
    return [{ trip, line: t.line, way: t.way, far, ...pointAt(ways[t.way], far), load: t.load[i], full: t.load[i] / PLACES[kind], late: t.late[i] }];
  });
}

/** The stop a trip is at or will reach next, by its place on the way; nothing when it is not on the road. */
export function nextStop(t: Trip, minute: number): number | undefined {
  const i = leg(t, minute);
  return i < 0 ? undefined : minute <= t.leave[i] ? i : i + 1;
}
/** A stop, by the name of its line and its number on the way there. */
export type Halt = { line: string; stop: number };
export type Call = { trip: number; line: number; way: 0 | 1; /** Minutes from now. */ wait: number; full: number; late: number };
/** What leaves from a stop next, of every line of the same kind that stops there. */
export function calls(day: Day, halt: Halt, minute: number): Call[] {
  const own = day.lines.findIndex((l) => l.id === halt.line);
  if (own < 0) return [];
  const spot = (l: TransitLine, i: number) => pointAt(l.ways[0], l.ways[0].at[i]).at, here = spot(day.lines[own], halt.stop);
  const at = day.lines.map((l, n) => (n === own ? halt.stop : l.kind === day.lines[own].kind ? l.ways[0].at.findIndex((_, i) => away(spot(l, i), here) < 15) : -1));
  return day.trips.flatMap((t, trip) => {
    const last = day.lines[t.line].ways[0].at.length - 1, i = t.way ? last - at[t.line] : at[t.line];
    if (at[t.line] < 0 || i === last || t.leave[i] < minute || t.leave[i] > minute + 90) return [];
    return [{ trip, line: t.line, way: t.way, wait: Math.max(0, t.arrive[i] - minute), full: t.load[i] / PLACES[day.lines[t.line].kind], late: t.late[i] }];
  }).sort((a, b) => a.wait - b.wait);
}

/** 0 fine, 1 to watch, 2 bad: how full, or how late. */
export const fullness = (full: number): 0 | 1 | 2 => (full >= 0.85 ? 2 : full >= 0.5 ? 1 : 0);
export const lateness = (late: number): 0 | 1 | 2 => (late > 6 ? 2 : late > ON_TIME ? 1 : 0);

export type Figures = { running: number; aboard: number; /** Kilometres an hour, stops included. */ speed: number; /** Percent. */ onTime: number; full: number; late: number; /** Pairs that run closer than a third of their interval. */ bunched: number };
/** What the vehicles say at this minute: of one line, or of all. Speed looks back a quarter of an hour, so it does not jump. */
export function figures(day: Day, all: Vehicle[], minute: number, line?: number): Figures {
  const list = line === undefined ? all : all.filter((v) => v.line === line);
  let metres = 0, minutes = 0;
  for (const t of day.trips) {
    if (line !== undefined && t.line !== line) continue;
    const from = Math.max(minute - 15, t.arrive[0]), to = Math.min(minute, t.arrive[t.arrive.length - 1] - 0.001);
    if (to <= from) continue;
    metres += farAt(day, t, to)! - farAt(day, t, from)!; minutes += to - from;
  }
  const seats = list.reduce((n, v) => n + PLACES[day.lines[v.line].kind], 0), aboard = list.reduce((n, v) => n + v.load, 0);
  let bunched = 0;
  for (const [i, l] of day.lines.entries()) for (const way of [0, 1]) {
    const row = list.filter((v) => v.line === i && v.way === way).sort((a, b) => a.far - b.far);
    // Closer in time, not in metres: when was the one behind where the one before it is now?
    for (let k = 1; k < row.length; k++) if (apart(day, day.trips[row[k].trip], row[k - 1].far, minute) < every(l.kind, minute) / 3) bunched++;
  }
  return { running: list.length, aboard, speed: minutes ? (metres / minutes) * 0.06 : 0, onTime: list.length ? Math.round((100 * list.filter((v) => v.late <= ON_TIME).length) / list.length) : 100, full: seats ? aboard / seats : 0, late: list.length ? list.reduce((n, v) => n + v.late, 0) / list.length : 0, bunched };
}
/** Minutes since the vehicle in front was where the one behind it is now. */
function apart(day: Day, front: Trip, far: number, minute: number): number {
  const at = day.lines[front.line].ways[front.way].at;
  let i = at.length - 1;
  while (i > 0 && at[i] > far) i--;
  if (i >= at.length - 1) return 99;
  const x = (far - at[i]) / (at[i + 1] - at[i]);
  return minute - (x <= 0 ? front.leave[i] : front.leave[i] + x * (front.arrive[i + 1] - front.leave[i]));
}

/** A clock that can stand, run at any pace and be moved; it begins again at the end of the day. */
export type Clock = { minute: number; since: number; /** Minutes of the city in a second. */ rate: number };
export const minuteOf = (c: Clock, now: number, from = DAWN, to = DUSK) => { const span = to - from; return from + ((((c.minute - from + (Math.max(0, now - c.since) / 1000) * c.rate) % span) + span) % span); };
export const hour = (minute: number) => { const m = Math.floor(minute); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
