import { describe, expect, it } from 'vitest';
import { buildCity } from './city';
import { cells, dots, MEASURES, PER_DOT, perHectare, topOf, totalOf } from './measures';

const city = buildCity();
describe('the measures', () => {
  it.each(MEASURES)('%s: nothing is lost or counted twice, whatever the display', (m) => {
    const total = totalOf(city, m);
    for (const r of [62, 125]) expect(cells(city, m, r).reduce((n, c) => n + c.value, 0)).toBeCloseTo(total, 3);
    expect(Math.abs(dots(city, m).length * PER_DOT[m] - total)).toBeLessThan(PER_DOT[m] + 1);
    const each = perHectare(city, m);
    expect(city.districts.reduce((n, d) => n + each[d.id] * d.hectares, 0)).toBeCloseTo(total, 3);
    expect(topOf(city, m, 'areas')).toBe(Math.max(...Object.values(each)));
  });
  it('every building lies in the cell that counts it', () => {
    const all = cells(city, 'trips', 62);
    for (const b of city.buildings) expect(Math.min(...all.map((c) => Math.hypot(c.at[0] - b.at[0], c.at[1] - b.at[1])))).toBeLessThanOrEqual(62.01);
  });
});
