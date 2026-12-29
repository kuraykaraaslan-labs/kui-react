import { describe, expect, it } from 'vitest';
import { buildCity, RIVER, riverAt, type P } from './city';
import { along, away, BRIDGES, buildData, countOf, inside, PLACE_LAYERS } from './layers';

const city = buildCity(), data = buildData(city);
/** How far a point lies from the nearest side of a polygon. */
const edge = ([x, y]: P, poly: P[]) => Math.min(...poly.map(([ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / Math.hypot(bx - ax, by - ay); }));
describe("the city's data", () => {
  it('lines follow the streets, never through a block, and cross the river on a bridge', () => {
    for (const l of data.lines) {
      const points = along(l.path, 10);
      // A corner may be cut by a few metres, no more.
      for (const p of points) for (const b of city.blocks) if (inside(p, b)) expect(edge(p, b), `${l.kind} ${l.name} at ${p}`).toBeLessThan(5);
      for (const [x, y] of points) if (Math.abs(y - riverAt(x)) < RIVER * 0.7) expect(BRIDGES.some((b) => Math.abs(b - x) < 20), `${l.kind} ${l.name} at ${x}`).toBe(true);
      for (let i = 1; i < l.stops.length; i++) expect(away(l.stops[i - 1], l.stops[i])).toBeGreaterThan(40);
    }
    expect(data.lines.filter((l) => l.kind === 'bus')).toHaveLength(5);
  });
  it('has every kind of place, each in a building of its own, and roads of every load', () => {
    for (const k of PLACE_LAYERS) expect(data.places.filter((p) => p.kind === k).length, k).toBeGreaterThan(3);
    expect(new Set(data.places.map((p) => p.at.join())).size).toBe(data.places.length);
    expect([...new Set(data.traffic.map((t) => t.load))].sort()).toEqual([0, 1, 2]);
  });
  it('counts what a district has', () => {
    const docks = countOf(city, data, 'docks');
    expect(docks.school).toBe(0);
    expect(docks.mall).toBe(1);
    expect(docks.stops).toBeGreaterThan(3);
  });
});
