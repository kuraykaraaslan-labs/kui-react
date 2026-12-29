// How many phones are connected to each mast of the made-up city through a weekday, and what that says about where people are. Pure, like city.ts.
// Only counts for each mast are used from here on: no phone, no person and no way anybody took.
import { area, cut, EDGE, RIVER, RX, RY, toRiver, type City, type DistrictId, type P } from './city';
import { away, type Data, type PlaceLayer } from './layers';
import { crush } from './transit';

export type Mast = { at: P; district: DistrictId; /** The ground that is nearer to it than to any other mast. */ shape: P[]; hectares: number };
/** The day in quarters of an hour, from midnight to midnight. */
export const QUARTER = 15, QUARTERS = 1440 / QUARTER;
export type Phones = { masts: Mast[]; /** For each quarter of an hour, the phones connected to each mast. */ counts: number[][]; /** All of them. */ all: number[]; /** For each mast, the quarter with the most and with the fewest. */ most: number[]; least: number[] };

/** From 0 up at `on` and down again at `off`, each over about as many minutes as `soft`. */
const plateau = (t: number, on: number, off: number, soft: number) => 1 / (1 + Math.exp((on - t) / (soft / 4))) - 1 / (1 + Math.exp((off - t) / (soft / 4)));
/** How many are there at a minute of the day: of the residents, the jobs, and of the most each place holds. */
const SOURCES = {
  home: (t: number) => 1 - 0.62 * plateau(t, 480, 1070, 130) - 0.1 * plateau(t, 1130, 1320, 90),
  work: (t: number) => 0.04 + 0.8 * plateau(t, 505, 1050, 110),
  road: (t: number) => crush(t) * plateau(t, 340, 1380, 120),
  school: (t: number) => 520 * plateau(t, 500, 920, 50),
  health: (t: number) => 90 + 420 * plateau(t, 530, 1020, 90),
  mall: (t: number) => 2100 * plateau(t, 640, 1290, 150) * (0.6 + 0.4 * plateau(t, 1040, 1230, 120)),
  culture: (t: number) => 160 * plateau(t, 600, 1040, 90) + 900 * plateau(t, 1130, 1330, 60),
  sport: (t: number) => 90 * plateau(t, 540, 1020, 90) + 800 * plateau(t, 1050, 1290, 80),
} satisfies Record<'home' | 'work' | 'road' | Exclude<PlaceLayer, 'mast'>, (t: number) => number>;
type Source = keyof typeof SOURCES;
const KINDS = Object.keys(SOURCES) as Source[];

export function buildPhones(city: City, data: Data): Phones {
  const spots = data.places.filter((p) => p.kind === 'mast');
  const masts = spots.map(({ at, district }): Mast => {
    const shape = spots.reduce((poly, { at: o }) => (o === at ? poly : cut(poly, at[0] - o[0], at[1] - o[1], (at[0] ** 2 - o[0] ** 2 + at[1] ** 2 - o[1] ** 2) / 2)), EDGE);
    return { at, district, shape, hectares: area(shape) / 10000 };
  });
  // What stands in the area of each mast.
  const holds = masts.map(() => Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Source, number>);
  const add = (at: P, kind: Source, n: number) => { holds[mastAt(masts, at)][kind] += n; };
  for (const b of city.buildings) { add(b.at, 'home', b.people); add(b.at, 'work', b.jobs); }
  for (const p of data.places) if (p.kind !== 'mast') add(p.at, p.kind, 1);
  for (const r of data.traffic) add(r.path[0], 'road', 30 + 45 * r.load);
  const counts = Array.from({ length: QUARTERS + 1 }, (_, q) => { const now = KINDS.map((k) => SOURCES[k]((q % QUARTERS) * QUARTER)); return holds.map((h) => Math.round(KINDS.reduce((n, k, i) => n + h[k] * now[i], 0))); });
  const pick = (better: (a: number, b: number) => boolean) => masts.map((_, m) => counts.reduce((best, c, q) => (q < QUARTERS && better(c[m], counts[best][m]) ? q : best), 0));
  return { masts, counts, all: counts.map((c) => c.reduce((a, b) => a + b, 0)), most: pick((a, b) => a > b), least: pick((a, b) => a < b) };
}
/** The mast a phone at this place is connected to. */
export const mastAt = (masts: Mast[], p: P): number => masts.reduce((best, m, i) => (away(m.at, p) < away(masts[best].at, p) ? i : best), 0);
/** The counts at any minute, between two quarters of an hour. */
export function countsAt(phones: Phones, minute: number): number[] {
  const q = Math.max(0, Math.min(QUARTERS, minute / QUARTER)), i = Math.min(QUARTERS - 1, Math.floor(q)), a = phones.counts[i], b = phones.counts[i + 1];
  return a.map((n, m) => n + (b[m] - n) * (q - i));
}
/** The most phones on a hectare that any mast has in the whole day: the same end of the scale at every hour. */
export const topDensity = (phones: Phones) => Math.max(...phones.masts.map((m, i) => phones.counts[phones.most[i]][i] / m.hectares));

/** The city in squares, each with the mast it belongs to; -1 is the river or outside. The count of a mast is spread over its squares. */
export type Squares = { side: number; width: number; height: number; minX: number; minY: number; mast: Int16Array; /** How many squares each mast has. */ of: number[] };
export function squares(phones: Phones, side: number, margin: number): Squares {
  const width = Math.ceil((RX + margin) / side) * 2, height = Math.ceil((RY + margin) / side) * 2, minX = (-width / 2) * side, minY = (-height / 2) * side;
  const mast = new Int16Array(width * height).fill(-1), of = phones.masts.map(() => 0);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const at: P = [minX + (i + 0.5) * side, minY + (j + 0.5) * side];
    if (Math.hypot(at[0] / RX, at[1] / RY) > 1 || toRiver(at) < RIVER) continue;
    const m = mastAt(phones.masts, at);
    mast[j * width + i] = m; of[m]++;
  }
  return { side, width, height, minX, minY, mast, of };
}
export function spread(s: Squares, counts: number[], out = new Float32Array(s.mast.length)): Float32Array {
  const each = counts.map((n, m) => n / Math.max(1, s.of[m]));
  for (let i = 0; i < out.length; i++) out[i] = s.mast[i] < 0 ? 0 : each[s.mast[i]];
  return out;
}
