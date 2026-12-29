// A made-up city and what can be measured in it. Pure: the same seed gives the same streets. Metres, x to the east, y to the north.
export type P = [number, number];
export type Use = 'home' | 'work' | 'public';
export type DistrictId = 'quay' | 'market' | 'hill' | 'mills' | 'gardens' | 'station' | 'campus' | 'north' | 'west' | 'south' | 'docks' | 'east';
type Kind = { id: DistrictId; at: P; /** The direction of its streets, degrees. */ turn: number; floors: [number, number]; towers: number; work: number; lots: number };

const KINDS: Kind[] = [
  { id: 'market', at: [60, 330], turn: 8, floors: [6, 11], towers: 0.3, work: 0.62, lots: 3 },
  { id: 'quay', at: [-560, 250], turn: 24, floors: [3, 5], towers: 0, work: 0.3, lots: 4 },
  { id: 'station', at: [650, 420], turn: -12, floors: [5, 9], towers: 0.12, work: 0.5, lots: 3 },
  { id: 'hill', at: [-300, 900], turn: 36, floors: [3, 6], towers: 0, work: 0.15, lots: 4 },
  { id: 'north', at: [480, 1080], turn: -4, floors: [4, 7], towers: 0.03, work: 0.18, lots: 3 },
  { id: 'west', at: [-1290, 480], turn: 14, floors: [2, 4], towers: 0, work: 0.1, lots: 4 },
  { id: 'campus', at: [1310, 610], turn: -28, floors: [3, 6], towers: 0.02, work: 0.45, lots: 2 },
  { id: 'mills', at: [-820, -560], turn: 18, floors: [2, 5], towers: 0, work: 0.42, lots: 2 },
  { id: 'south', at: [-120, -640], turn: -6, floors: [4, 7], towers: 0.05, work: 0.25, lots: 3 },
  { id: 'gardens', at: [-330, -1200], turn: 30, floors: [2, 3], towers: 0, work: 0.08, lots: 4 },
  { id: 'docks', at: [650, -560], turn: 10, floors: [3, 8], towers: 0.1, work: 0.55, lots: 2 },
  { id: 'east', at: [1330, -330], turn: -20, floors: [2, 5], towers: 0, work: 0.14, lots: 4 },
];
export const DISTRICTS = KINDS.map((k) => k.id);

export const RX = 1950, RY = 1560;
/** Where the city ends. */
export const EDGE: P[] = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [Math.cos(a) * RX, Math.sin(a) * RY]; });
export const RIVER = 58;
/** The middle of the river at x. */
export const riverAt = (x: number) => -110 + 170 * Math.sin(x / 640) + 60 * Math.sin(x / 270 + 1);
export const toRiver = ([x, y]: P) => { const slope = (riverAt(x + 5) - riverAt(x - 5)) / 10; return Math.abs(y - riverAt(x)) / Math.hypot(1, slope); };
export const PARKS: { at: P; r: number }[] = [{ at: [-190, 560], r: 125 }, { at: [1010, 800], r: 120 }, { at: [-520, -960], r: 165 }, { at: [330, -930], r: 95 }, { at: [-1050, 830], r: 95 }];
export const LINES: { id: 'a' | 'b'; stops: P[] }[] = [
  { id: 'a', stops: [[-1230, 330], [-700, 330], [-60, 260], [520, 400], [1060, 520]] },
  { id: 'b', stops: [[230, 1230], [180, 780], [-60, 260], [-90, -420], [-160, -860]] },
];
/** Two lines meet at one station. */
export const STATIONS: P[] = [...new Map(LINES.flatMap((l) => l.stops).map((p) => [p.join(), p])).values()];

const away = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Minutes on foot: streets are a third longer than the straight line, at 80 metres a minute. */
export const walk = (a: P, b: P) => (away(a, b) * 1.33) / 80;
const nearest = (at: P, all: P[]) => all.reduce((min, p) => Math.min(min, walk(at, p)), 99);

/** The part of a polygon where nx·x + ny·y >= d. */
export function cut(poly: P[], nx: number, ny: number, d: number): P[] {
  const side = (p: P) => nx * p[0] + ny * p[1] - d;
  return poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const a = side(p), b = side(q);
    const out: P[] = a >= 0 ? [p] : [];
    if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    return out;
  });
}
export const area = (poly: P[]) => Math.abs(poly.reduce((sum, p, i) => { const q = poly[(i + 1) % poly.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const middle = (poly: P[]): P => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
/** A convex polygon (counter-clockwise) cut to another one, kept `gap` away from its edges. */
const within = (poly: P[], frame: P[], gap: number) => frame.reduce((left, a, i) => {
  if (left.length < 3) return left;
  const b = frame[(i + 1) % frame.length];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
  return cut(left, nx, ny, nx * a[0] + ny * a[1] + gap);
}, poly);
export const round = (at: P, r: number, n = 28, wave = 0): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const k = r * (1 + wave * Math.sin(a * 3 + at[0])); return [at[0] + Math.cos(a) * k, at[1] + Math.sin(a) * k]; });

export type Building = { shape: P[]; at: P; district: DistrictId; use: Use; height: number; people: number; jobs: number; /** Minutes on foot to the nearest metro station, school and park. */ metro: number; school: number; green: number };
export type District = { id: DistrictId; at: P; shape: P[]; hectares: number };
export type City = { districts: District[]; blocks: P[][]; buildings: Building[]; schools: P[]; trees: { at: P; r: number; height: number }[] };

export function buildCity(seed = 11): City {
  let s = seed;
  const dice = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = ([x, y]: P) => Math.hypot(x / RX, y / RY);
  const inPark = (p: P, gap: number) => PARKS.some((k) => away(p, k.at) < k.r * 1.06 + gap);
  const districts = KINDS.map((k): District => {
    const shape = KINDS.reduce((poly, o) => {
      if (o === k) return poly;
      const nx = k.at[0] - o.at[0], ny = k.at[1] - o.at[1];
      return cut(poly, nx, ny, (nx * (k.at[0] + o.at[0]) + ny * (k.at[1] + o.at[1])) / 2);
    }, EDGE);
    return { id: k.id, at: k.at, shape, hectares: area(shape) / 10000 };
  });

  const blocks: P[][] = [];
  const raw: Omit<Building, 'metro' | 'school' | 'green'>[] = [];
  KINDS.forEach((k, n) => {
    const frame = districts[n].shape;
    const cos = Math.cos((k.turn * Math.PI) / 180), sin = Math.sin((k.turn * Math.PI) / 180);
    const place = (u: number, v: number): P => [k.at[0] + u * cos - v * sin, k.at[1] + u * sin + v * cos];
    const box = (u: number, v: number, w: number, h: number) => [place(u, v), place(u + w, v), place(u + w, v + h), place(u, v + h)];
    const W = k.lots === 2 ? 128 : 108, H = 74, STREET = 15;
    for (let u = -1500; u < 1500; u += W + STREET) for (let v = -1500; v < 1500; v += H + STREET) {
      const block = within(box(u, v, W, H), frame, 11);
      if (block.length < 3 || area(block) < W * H * 0.2 || block.some((p) => toRiver(p) < RIVER + 22 || inPark(p, 8))) continue;
      const far = out(middle(block));
      if (far > 0.82 && dice() < (far - 0.82) * 5) continue;
      blocks.push(block);
      const lw = W / k.lots, lh = H / 2;
      for (let i = 0; i < k.lots; i++) for (let j = 0; j < 2; j++) {
        const inset = 2.5 + dice() * 3.5;
        const shape = within(box(u + i * lw + inset, v + j * lh + inset, lw - inset * 2, lh - inset * 2), frame, 15);
        const ground = shape.length < 3 ? 0 : area(shape);
        if (ground < 170 || dice() < 0.05) continue;
        const at = middle(shape);
        const tower = dice() < k.towers * (1.35 - away(at, k.at) / 420);
        const floors = tower ? 14 + dice() * 20 : k.floors[0] + dice() * (k.floors[1] - k.floors[0]) * (1.25 - far * 0.5);
        const pick = dice();
        const use: Use = pick < 0.045 ? 'public' : pick < 0.045 + k.work ? 'work' : 'home';
        const space = ground * Math.round(floors) * 0.8;
        raw.push({ shape, at, district: k.id, use, height: Math.round(floors) * 3.3, people: use === 'home' ? Math.round(space / 38) : 0, jobs: use === 'home' ? 0 : Math.round(space / (use === 'work' ? 24 : 45)) });
      }
    }
  });
  // One school for every district but two, so there is something to find.
  const schools = KINDS.filter((k) => k.id !== 'docks' && k.id !== 'west').map((k) => {
    const near = raw.filter((b) => b.district === k.id).sort((a, b) => away(a.at, k.at) - away(b.at, k.at))[6];
    Object.assign(near, { use: 'public', people: 0, jobs: 60, height: 9.9 });
    return near.at;
  });
  const trees = PARKS.flatMap((k) => Array.from({ length: Math.round((k.r * k.r) / 330) }, () => { const a = dice() * Math.PI * 2, r = Math.sqrt(dice()) * k.r * 0.93; return { at: [k.at[0] + Math.cos(a) * r, k.at[1] + Math.sin(a) * r] as P, r: 4 + dice() * 3.5, height: 7 + dice() * 8 }; }));
  const buildings = raw.map((b) => ({ ...b, metro: nearest(b.at, STATIONS), school: nearest(b.at, schools), green: Math.max(0, Math.min(...PARKS.map((k) => walk(b.at, k.at) - (k.r * 1.33) / 80))) }));
  return { districts, blocks, buildings, schools, trees };
}

export const NEAR = 10;
export const MAX_STATIONS = 3;
/** The walk to the metro once the visitor's stations stand too. */
export const metroWith = (b: Building, added: P[]) => Math.min(b.metro, nearest(b.at, added));
export const reached = (c: City, added: P[] = []) => c.buildings.reduce((sum, b) => sum + (b.people && metroWith(b, added) <= NEAR ? b.people : 0), 0);
export const residents = (c: City) => c.buildings.reduce((sum, b) => sum + b.people, 0);
export const canStand = (p: P) => Math.hypot(p[0] / RX, p[1] / RY) < 1 && toRiver(p) > RIVER;

/** Where one more station brings the most people within ten minutes: every spot of a 120 metre grid is tried. */
export function bestPlace(c: City, added: P[] = []): P {
  const left = c.buildings.filter((b) => b.people && metroWith(b, added) > NEAR);
  let best: P = [0, 0], most = -1;
  for (let x = -RX; x <= RX; x += 120) for (let y = -RY; y <= RY; y += 120) {
    if (!canStand([x, y])) continue;
    const gain = left.reduce((sum, b) => sum + (walk(b.at, [x, y]) <= NEAR ? b.people : 0), 0);
    if (gain > most) { most = gain; best = [x, y]; }
  }
  return best;
}

export const DIMENSIONS = ['structure', 'transport', 'livelihood', 'education', 'community'] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export type Card = { scores: Record<Dimension, number>; total: number; people: number; jobs: number; density: number; floors: number; uses: Record<Use, number> };

/** The scores of a district, or of the whole city: 0 to 100, each from what stands on the map. */
export function cardOf(c: City, id?: DistrictId, added: P[] = []): Card {
  const list = id ? c.buildings.filter((b) => b.district === id) : c.buildings;
  const hectares = c.districts.reduce((sum, d) => sum + (!id || d.id === id ? d.hectares : 0), 0);
  const sum = (f: (b: Building) => number) => list.reduce((n, b) => n + f(b), 0);
  const people = sum((b) => b.people), jobs = sum((b) => b.jobs);
  const space = (b: Building) => area(b.shape) * (b.height / 3.3);
  const all = sum(space);
  const share = (f: (b: Building) => boolean) => (people ? (100 * sum((b) => (f(b) ? b.people : 0))) / people : 0);
  const cap = (n: number) => Math.round(Math.max(0, Math.min(100, n)));
  const scores: Record<Dimension, number> = {
    structure: cap((all / (hectares * 10000)) * 42),
    transport: cap(share((b) => metroWith(b, added) <= NEAR)),
    livelihood: cap((jobs / Math.max(1, people)) * 60),
    education: cap(share((b) => b.school <= NEAR)),
    community: cap(share((b) => b.green <= 6)),
  };
  const part = (u: Use) => Math.round((100 * sum((b) => (b.use === u ? space(b) : 0))) / all);
  return {
    scores, total: Math.round(DIMENSIONS.reduce((n, d) => n + scores[d], 0) / DIMENSIONS.length), people, jobs,
    density: Math.round(people / hectares), floors: Math.round((sum((b) => b.height / 3.3) / list.length) * 10) / 10,
    uses: { home: part('home'), work: part('work'), public: part('public') },
  };
}
