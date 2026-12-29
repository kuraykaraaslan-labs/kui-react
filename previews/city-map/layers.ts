// The city's data beside its buildings: lines that follow its streets and cross its bridges, places, stops. Pure, like city.ts, and made up.
import { PARKS, RIVER, riverAt, type City, type DistrictId, type P } from './city';

export const LINE_LAYERS = ['metro', 'tram', 'bus', 'bike', 'traffic'] as const;
export const PLACE_LAYERS = ['school', 'health', 'mall', 'culture', 'sport', 'mast'] as const;
export type LineLayer = (typeof LINE_LAYERS)[number];
export type PlaceLayer = (typeof PLACE_LAYERS)[number];
export type Layer = LineLayer | PlaceLayer;
export const LAYERS: Layer[] = [...LINE_LAYERS, ...PLACE_LAYERS];

/** Where a street crosses the river: x. */
export const BRIDGES = [-950, -300, 400, 1080];
type Route = { kind: 'tram' | 'bus' | 'bike' | 'traffic'; name: string; via: P[] };
const ROUTES: Route[] = [
  { kind: 'tram', name: 'T1', via: [[-1380, 560], [-560, 200], [40, 170], [650, 330], [1420, 640]] },
  { kind: 'tram', name: 'T2', via: [[-1180, -520], [-260, -560], [560, -420], [1420, -380]] },
  { kind: 'bus', name: '14', via: [[-430, 1180], [60, 420], [-120, -640], [-420, -1260]] },
  { kind: 'bus', name: '22', via: [[640, 1260], [650, 420], [650, -700], [720, -1150]] },
  { kind: 'bus', name: '31', via: [[-1500, 330], [-820, -560], [-330, -1130], [520, -960]] },
  { kind: 'bus', name: '40', via: [[1520, 760], [1330, -330], [760, -300], [200, -420]] },
  { kind: 'bus', name: '52', via: [[-900, 420], [-300, 900], [480, 1080], [1220, 960]] },
  { kind: 'bike', name: '1', via: [[-1600, riverAt(-1600) + 78], [-700, riverAt(-700) + 78], [300, riverAt(300) + 78], [1650, riverAt(1650) + 78]] },
  { kind: 'bike', name: '2', via: [[-190, 730], [-300, 150], [-300, -420], [330, -800], [1000, riverAt(1000) - 80]] },
  { kind: 'traffic', name: '', via: [[-1650, 420], [-300, 330], [380, 250], [1650, 430]] },
  { kind: 'traffic', name: '', via: [[-1400, -650], [-300, -420], [400, -380], [1650, -400]] },
  { kind: 'traffic', name: '', via: [[300, 1400], [380, 250], [400, -380], [480, -1350]] },
  { kind: 'traffic', name: '', via: [[-800, 1150], [-900, 200], [-950, -420], [-700, -1150]] },
];
export type Line = { kind: Route['kind']; name: string; path: P[]; stops: P[] };
/** A stretch of a main road; load 0 flows, 2 stands. */
export type Stretch = { path: P[]; load: 0 | 1 | 2 };
export type Place = { kind: PlaceLayer; at: P; height: number; district: DistrictId };
export type Data = { lines: Line[]; traffic: Stretch[]; places: Place[]; bridges: P[][] };

const CELL = 9, X0 = -1980, Y0 = -1600, COLS = 440, ROWS = 356;
const away = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cellOf = ([x, y]: P) => { const c = Math.floor((x - X0) / CELL), r = Math.floor((y - Y0) / CELL); return c < 0 || r < 0 || c >= COLS || r >= ROWS ? -1 : r * COLS + c; };
const spot = (i: number): P => [X0 + ((i % COLS) + 0.5) * CELL, Y0 + (Math.floor(i / COLS) + 0.5) * CELL];
const inside = ([x, y]: P, poly: P[]) => poly.reduce((odd, [ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd; }, false);

/** Which cells of a fine grid are street: not a block, a park or, away from a bridge, the river. */
function streets(city: City): Uint8Array {
  const free = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < free.length; i++) {
    const p = spot(i);
    const wet = Math.abs(p[1] - riverAt(p[0])) < RIVER + 14 && !BRIDGES.some((x) => Math.abs(p[0] - x) < 11);
    free[i] = wet || Math.hypot(p[0] / 1960, p[1] / 1570) > 1 || PARKS.some((k) => away(p, k.at) < k.r * 1.04) ? 0 : 1;
  }
  for (const b of city.blocks) {
    const xs = b.map((p) => p[0]), ys = b.map((p) => p[1]);
    for (let y = Math.min(...ys); y <= Math.max(...ys) + CELL; y += CELL) for (let x = Math.min(...xs); x <= Math.max(...xs) + CELL; x += CELL) { const i = cellOf([x, y]); if (i >= 0 && free[i] && inside(spot(i), b)) free[i] = 0; }
  }
  return free;
}
const open = (free: Uint8Array, p: P) => { const i = cellOf(p); return i >= 0 && free[i] === 1; };
const clear = (free: Uint8Array, a: P, b: P) => { const n = Math.ceil(away(a, b) / 4); for (let i = 1; i < n; i++) if (!open(free, [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])) return false; return true; };

function nearestOpen(free: Uint8Array, p: P): number {
  for (let r = 0; r < 400; r += CELL / 2) for (let a = 0; a < 24; a++) { const q: P = [p[0] + Math.cos((a / 12) * Math.PI) * r, p[1] + Math.sin((a / 12) * Math.PI) * r]; if (open(free, q)) return cellOf(q); }
  throw new Error(`no street near ${p}`);
}
/** The shortest way through the streets (A*), as cells. */
function way(free: Uint8Array, from: number, to: number): number[] {
  const cost = new Float32Array(free.length).fill(Infinity), back = new Int32Array(free.length).fill(-1), goal = spot(to);
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => { let i = heap.push(item) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= item[0]) break; heap[i] = heap[up]; i = up; } heap[i] = item; };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
  cost[from] = 0; push([away(spot(from), goal), from]);
  while (heap.length) {
    const [, at] = pop();
    if (at === to) { const path = [to]; while (path[0] !== from) path.unshift(back[path[0]]); return path; }
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
      const col = (at % COLS) + dx, next = at + dy * COLS + dx;
      if ((!dx && !dy) || col < 0 || col >= COLS || next < 0 || next >= free.length || !free[next]) continue;
      const c = cost[at] + (dx && dy ? 1.4142 : 1) * CELL;
      if (c < cost[next] - 0.01) { cost[next] = c; back[next] = at; push([c + away(spot(next), goal), next]); }
    }
  }
  throw new Error('no way through the streets');
}
/** Straight where the street is straight, with rounded corners. */
function tidy(free: Uint8Array, cells: number[]): P[] {
  const points = cells.map(spot), kept: P[] = [points[0]];
  for (let i = 0; i < points.length - 1; ) { let j = Math.min(points.length - 1, i + 60); while (j > i + 1 && !clear(free, points[i], points[j])) j--; kept.push(points[j]); i = j; }
  return kept.flatMap((p, i) => {
    if (!i || i === kept.length - 1) return [p];
    const to = (q: P): P => { const t = Math.min(0.5, 10 / (away(p, q) || 1)); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    return [to(kept[i - 1]), to(kept[i + 1])];
  });
}
/** Points every `step` metres along a path, its two ends included. */
export function along(path: P[], step: number): P[] {
  const out: P[] = [path[0]];
  let left = step;
  for (let i = 1; i < path.length; i++) { let a = path[i - 1]; const b = path[i]; let d = away(a, b); while (d >= left) { a = [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d]; out.push(a); d = away(a, b); left = step; } left -= d; }
  if (away(out[out.length - 1], path[path.length - 1]) > step / 2) out.push(path[path.length - 1]);
  return out;
}

const PLACES: Record<Exclude<PlaceLayer, 'school' | 'mast'>, DistrictId[]> = {
  health: ['station', 'south', 'west', 'east'], mall: ['market', 'docks', 'north', 'mills', 'campus'],
  culture: ['quay', 'market', 'campus', 'south', 'hill'], sport: ['docks', 'gardens', 'north', 'west', 'east'],
};
export const districtAt = (city: City, p: P): DistrictId => city.districts.reduce((best, d) => (away(d.at, p) < away(best.at, p) ? d : best)).id;

export const MASTS = 36;
/** Phone masts where the people are: the city in as many parts, each around its own middle, with the mast on a tall building near it. */
function masts(city: City, taken: Set<string>): City['buildings'] {
  const list = city.buildings, weight = list.map((b) => Math.sqrt(b.people + b.jobs));
  let middles = Array.from({ length: MASTS }, (_, i) => list[Math.floor(((i + 0.5) / MASTS) * list.length)].at);
  for (let round = 0; round < 14; round++) {
    const sum = middles.map(() => [0, 0, 0]);
    list.forEach((b, k) => { let best = 0; middles.forEach((m, i) => { if (away(m, b.at) < away(middles[best], b.at)) best = i; }); const s = sum[best], w = weight[k]; s[0] += b.at[0] * w; s[1] += b.at[1] * w; s[2] += w; });
    middles = middles.map((m, i): P => (sum[i][2] ? [sum[i][0] / sum[i][2], sum[i][1] / sum[i][2]] : m));
  }
  return middles.sort((a, b) => b[1] - a[1]).map((m) => {
    const b = list.filter((x) => !taken.has(x.at.join())).reduce((best, x) => (x.height / 3 - away(x.at, m) < best.height / 3 - away(best.at, m) ? best : x));
    taken.add(b.at.join());
    return b;
  });
}

export function buildData(city: City): Data {
  const free = streets(city);
  const lines: Line[] = [], traffic: Stretch[] = [];
  const work = city.buildings.filter((b) => b.jobs > 0);
  for (const r of ROUTES) {
    const at = r.via.map((p) => nearestOpen(free, p));
    const path = tidy(free, at.slice(1).flatMap((to, i) => way(free, at[i], to).slice(i ? 1 : 0)));
    if (r.kind !== 'traffic') { lines.push({ kind: r.kind, name: r.name, path, stops: r.kind === 'bike' ? [] : along(path, r.kind === 'tram' ? 380 : 270) }); continue; }
    // Roads are full where many people work nearby.
    const points = along(path, 90);
    for (let i = 1; i < points.length; i++) { const near = work.reduce((n, b) => n + (away(b.at, points[i]) < 190 ? b.jobs : 0), 0); traffic.push({ path: [points[i - 1], points[i]], load: near > 9000 ? 2 : near > 3600 ? 1 : 0 }); }
  }
  const taken = new Set<string>();
  const places: Place[] = city.schools.map((at) => ({ kind: 'school', at, height: 9.9, district: districtAt(city, at) }));
  places.forEach((p) => taken.add(p.at.join()));
  (Object.keys(PLACES) as (keyof typeof PLACES)[]).forEach((kind, n) => PLACES[kind].forEach((id, i) => {
    const list = city.buildings.filter((b) => b.district === id && b.use !== 'home' && !taken.has(b.at.join()) && b.height < 40).sort((a, b) => a.at[0] - b.at[0]);
    const b = list[Math.floor(list.length * (0.25 + ((n * 3 + i * 2) % 5) * 0.12))];
    taken.add(b.at.join());
    places.push({ kind, at: b.at, height: b.height, district: id });
  }));
  for (const b of masts(city, taken)) places.push({ kind: 'mast', at: b.at, height: b.height, district: b.district });
  const bridges = BRIDGES.map((x): P[] => { const y = riverAt(x), h = RIVER + 20; return [[x - 14, y - h], [x + 14, y - h], [x + 14, y + h], [x - 14, y + h]]; });
  return { lines, traffic, places, bridges };
}

/** How much of each a district has: stops of trams and buses, and its places. */
export function countOf(city: City, data: Data, id: DistrictId): Record<'stops' | PlaceLayer, number> {
  const n = { stops: data.lines.flatMap((l) => l.stops).filter((p) => districtAt(city, p) === id).length } as Record<'stops' | PlaceLayer, number>;
  for (const k of PLACE_LAYERS) n[k] = data.places.filter((p) => p.kind === k && p.district === id).length;
  return n;
}
export { away, inside };
