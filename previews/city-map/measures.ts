// What can be counted in the city, and the shapes it is shown in: heat, columns, dots, bubbles and whole districts. Pure and made up, like city.ts.
import type { Building, City, DistrictId, P } from './city';

export const MEASURES = ['people', 'jobs', 'energy', 'trips'] as const;
export type Measure = (typeof MEASURES)[number];
export const DISPLAYS = ['heat', 'columns', 'dots', 'bubbles', 'areas'] as const;
export type Display = (typeof DISPLAYS)[number];
/** Few to many, in every display. */
export const RAMP = ['#2563eb', '#06b6d4', '#22c55e', '#facc15', '#ef4444'];

/** Residents, jobs, megawatt hours a year, journeys a day. Each can be added up. */
export const valueOf = (b: Building, m: Measure): number =>
  m === 'people' ? b.people : m === 'jobs' ? b.jobs : m === 'trips' ? b.people * 2.4 + b.jobs * 1.7 : b.people * 1.9 + b.jobs * (b.use === 'public' ? 4.2 : 3.1);
export const totalOf = (c: City, m: Measure) => c.buildings.reduce((n, b) => n + valueOf(b, m), 0);

export type Cell = { at: P; shape: P[]; value: number };
/** The city in six-sided cells, `r` metres from the middle to a corner; empty ones are left out. */
export function cells(c: City, m: Measure, r: number): Cell[] {
  const w = Math.sqrt(3) * r, found = new Map<string, Cell>();
  for (const b of c.buildings) {
    const value = valueOf(b, m);
    if (!value) continue;
    // The nearest middle of two shifted grids.
    const near = [0, 1].map((odd): P => [(Math.round(b.at[0] / w - odd / 2) + odd / 2) * w, (Math.round(b.at[1] / (3 * r) - odd / 2) + odd / 2) * 3 * r]);
    const at = near.sort((p, q) => Math.hypot(p[0] - b.at[0], p[1] - b.at[1]) - Math.hypot(q[0] - b.at[0], q[1] - b.at[1]))[0];
    const key = at.map(Math.round).join();
    const cell = found.get(key) ?? { at, value: 0, shape: Array.from({ length: 6 }, (_, i): P => { const a = ((i + 0.5) / 6) * Math.PI * 2; return [at[0] + Math.cos(a) * r * 0.86, at[1] + Math.sin(a) * r * 0.86]; }) };
    cell.value += value;
    found.set(key, cell);
  }
  return [...found.values()];
}

/** How many one dot stands for. */
export const PER_DOT: Record<Measure, number> = { people: 40, jobs: 40, energy: 100, trips: 120 };
/** Dots around the buildings; what is left of one building counts for the next, so the sum stays right. */
export function dots(c: City, m: Measure): P[] {
  const out: P[] = [];
  let rest = 0;
  for (const b of c.buildings) {
    rest += valueOf(b, m);
    while (rest >= PER_DOT[m]) { rest -= PER_DOT[m]; const n = out.length, a = n * 2.39996, d = 4 + ((n * 7) % 13); out.push([b.at[0] + Math.cos(a) * d, b.at[1] + Math.sin(a) * d]); }
  }
  return out;
}

/** For each hectare of a district, so a large one does not win by its size. */
export const perHectare = (c: City, m: Measure): Record<DistrictId, number> =>
  Object.fromEntries(c.districts.map((d) => [d.id, c.buildings.reduce((n, b) => n + (b.district === d.id ? valueOf(b, m) : 0), 0) / d.hectares])) as Record<DistrictId, number>;

/** The largest value of a display: the red end of its legend. */
export const COLUMN = 62, BUBBLE = 125;
export const topOf = (c: City, m: Measure, as: Display): number => Math.max(...(as === 'areas' ? Object.values(perHectare(c, m)) : cells(c, m, as === 'bubbles' ? BUBBLE : COLUMN).map((x) => x.value)));
