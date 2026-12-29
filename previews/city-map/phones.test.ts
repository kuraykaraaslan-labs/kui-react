import { describe, expect, it } from 'vitest';
import { buildCity, residents } from './city';
import { away, buildData, inside, MASTS } from './layers';
import { buildPhones, countsAt, mastAt, QUARTERS, spread, squares, topDensity } from './phones';

const city = buildCity(), data = buildData(city), phones = buildPhones(city, data);
const sum = (list: ArrayLike<number>) => Array.from(list).reduce((a, b) => a + b, 0);
describe('the phone masts', () => {
  it('stand apart, each with its own ground, and together they cover the city once', () => {
    expect(phones.masts).toHaveLength(MASTS);
    phones.masts.forEach((m, i) => { phones.masts.forEach((o, k) => { if (k > i) expect(away(m.at, o.at)).toBeGreaterThan(120); }); expect(inside(m.at, m.shape)).toBe(true); expect(mastAt(phones.masts, m.at)).toBe(i); });
    expect(sum(phones.masts.map((m) => m.hectares))).toBeCloseTo(sum(city.districts.map((d) => d.hectares)), 3);
  });
  it('at night people are at home, by day where the work is', () => {
    const night = phones.all[3 * 4], people = residents(city);
    expect(Math.abs(night - people) / people).toBeLessThan(0.12);
    const busiest = (q: number) => phones.masts[phones.counts[q].indexOf(Math.max(...phones.counts[q]))].district;
    expect(['market', 'station', 'docks']).toContain(busiest(12 * 4));
    const share = (id: string, q: number) => sum(phones.counts[q].filter((_, i) => phones.masts[i].district === id)) / phones.all[q];
    expect(share('market', 48)).toBeGreaterThan(share('market', 12)); expect(share('gardens', 48)).toBeLessThan(share('gardens', 12));
    expect(phones.counts[QUARTERS]).toEqual(phones.counts[0]);
  });
  it('the map holds exactly the phones the masts have counted, at any minute', () => {
    const grid = squares(phones, 40, 400);
    expect(Math.min(...grid.of)).toBeGreaterThan(20);
    for (const minute of [0, 187, 725, 1439]) expect(sum(spread(grid, countsAt(phones, minute))) / sum(countsAt(phones, minute))).toBeCloseTo(1, 4);
    phones.masts.forEach((m, i) => expect(countsAt(phones, 700)[i] / m.hectares).toBeLessThanOrEqual(topDensity(phones)));
  });
});
