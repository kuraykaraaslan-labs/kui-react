import { describe, expect, it } from 'vitest';
import { bestPlace, buildCity, canStand, cardOf, DISTRICTS, metroWith, reached, residents, RIVER, riverAt } from './city';

const city = buildCity();
describe('the made-up city', () => {
  it('is the same city every time, with buildings in every district', () => {
    expect(JSON.stringify(buildCity())).toBe(JSON.stringify(city));
    expect(city.buildings.length).toBeGreaterThan(1500);
    for (const id of DISTRICTS) expect(city.buildings.filter((b) => b.district === id).length, id).toBeGreaterThan(40);
  });
  it('keeps its buildings out of the river', () => {
    for (const b of city.buildings) expect(Math.abs(b.at[1] - riverAt(b.at[0]))).toBeGreaterThan(RIVER);
  });
  it('a new station never makes a walk longer, and the best place helps the most', () => {
    const best = bestPlace(city);
    expect(canStand(best)).toBe(true);
    for (const b of city.buildings) expect(metroWith(b, [best])).toBeLessThanOrEqual(b.metro);
    const gain = reached(city, [best]) - reached(city);
    expect(gain).toBeGreaterThan(0);
    for (const other of [[0, 0], [-900, -900], [900, 900]] as [number, number][]) expect(reached(city, [other]) - reached(city)).toBeLessThanOrEqual(gain);
    expect(reached(city, [best])).toBeLessThanOrEqual(residents(city));
  });
  it('scores lie between 0 and 100, differ between districts, and the uses make a whole', () => {
    const cards = DISTRICTS.map((id) => cardOf(city, id));
    for (const c of cards) { for (const n of Object.values(c.scores)) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100); } expect(Math.abs(c.uses.home + c.uses.work + c.uses.public - 100)).toBeLessThanOrEqual(1); }
    expect(new Set(cards.map((c) => c.total)).size).toBeGreaterThan(5);
    expect(cards.reduce((n, c) => n + c.people, 0)).toBe(residents(city));
  });
});
