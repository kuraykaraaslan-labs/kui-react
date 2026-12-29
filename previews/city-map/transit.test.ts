import { describe, expect, it } from 'vitest';
import { buildCity } from './city';
import { away, buildData } from './layers';
import { buildDay, calls, DAWN, DUSK, every, farAt, figures, hour, minuteOf, nextStop, PLACES, pointAt, roadsOf, stopNames, vehicles } from './transit';

const city = buildCity(), data = buildData(city), day = buildDay(city, data);
describe('a day of public transport', () => {
  it('is the same every time, on nine lines in both directions', () => {
    expect(buildDay(city, data)).toEqual(day);
    expect(day.lines.map((l) => l.id)).toEqual(['M1', 'M2', 'T1', 'T2', '14', '22', '31', '40', '52']);
    for (const l of day.lines) for (const { at, far } of l.ways) { at.forEach((x, i) => { if (i) expect(x, l.id).toBeGreaterThan(at[i - 1]); }); expect(at[at.length - 1]).toBe(far[far.length - 1]); }
  });
  it('no vehicle carries more than it has places, goes back or overtakes, and the last stop empties it', () => {
    const before = new Map<string, number[]>();
    for (const t of day.trips) {
      const key = `${t.line}/${t.way}`, first = before.get(key);
      t.arrive.forEach((a, i) => {
        expect(t.leave[i]).toBeGreaterThanOrEqual(a);
        if (i) expect(a).toBeGreaterThan(t.leave[i - 1]);
        if (i && first) expect(a).toBeGreaterThan(first[i]);
        expect(t.load[i]).toBeGreaterThanOrEqual(0); expect(t.load[i]).toBeLessThanOrEqual(PLACES[day.lines[t.line].kind]);
      });
      expect(t.load[t.load.length - 1]).toBe(0);
      before.set(key, t.leave);
    }
  });
  it('moves without jumps, on its line', () => {
    for (const trip of [0, 500, 1500, 2500]) {
      const t = day.trips[trip], way = day.lines[t.line].ways[t.way];
      for (let m = t.arrive[0]; m < t.arrive[t.arrive.length - 1] - 0.02; m += 0.02) {
        const a = farAt(day, t, m)!, b = farAt(day, t, m + 0.02) ?? a;
        expect(b - a).toBeGreaterThanOrEqual(0); expect(b - a).toBeLessThan(40);
        expect(away(pointAt(way, a).at, pointAt(way, b).at)).toBeLessThan(40);
      }
      expect(farAt(day, t, t.arrive[0] - 1)).toBeUndefined();
    }
  });
  it('the rush hours are full, slow and late; the figures of the lines add up to the whole', () => {
    const at = (m: number) => figures(day, vehicles(day, m), m), rush = at(480), noon = at(780);
    expect(rush.aboard).toBeGreaterThan(noon.aboard * 1.5); expect(rush.speed).toBeLessThan(noon.speed); expect(rush.onTime).toBeLessThan(noon.onTime + 1);
    expect(every('bus', 480)).toBeLessThan(every('bus', 780));
    const all = vehicles(day, 480);
    expect(day.lines.reduce((n, _, i) => n + figures(day, all, 480, i).aboard, 0)).toBe(rush.aboard);
    expect(day.lines.reduce((n, _, i) => n + figures(day, all, 480, i).bunched, 0)).toBe(rush.bunched);
    // Somewhere in the day buses catch up with each other, but it is not the rule.
    const pairs = Array.from({ length: 100 }, (_, i) => at(DAWN + 60 + i * 9).bunched);
    expect(Math.max(...pairs)).toBeGreaterThan(0); expect(pairs.reduce((a, b) => a + b, 0) / pairs.length).toBeLessThan(6);
  });
  it('knows what leaves from a stop next, and names every stop of a line once', () => {
    const next = calls(day, { line: 'M1', stop: 2 }, 480);
    expect(new Set(next.map((c) => day.lines[c.line].id))).toEqual(new Set(['M1', 'M2']));
    next.forEach((c, i) => { expect(c.wait).toBeGreaterThanOrEqual(i ? next[i - 1].wait : 0); });
    // Nothing leaves from the end of the line in that direction.
    expect(new Set(calls(day, { line: '14', stop: 0 }, 480).map((c) => c.way))).toEqual(new Set([0]));
    const t = day.trips[900];
    expect(nextStop(t, (t.leave[1] + t.arrive[2]) / 2)).toBe(2); expect(nextStop(t, t.arrive[2])).toBe(2); expect(nextStop(t, 0)).toBeUndefined();
    const names = Object.fromEntries(city.districts.map((d) => [d.id, d.id])) as Record<(typeof city.districts)[number]['id'], string>;
    for (const r of roadsOf(data)) expect(new Set(stopNames(city, r, names)).size, r.id).toBe(r.stops.length);
  });
  it('the clock stands, runs and begins again', () => {
    expect(minuteOf({ minute: 480, since: 0, rate: 0 }, 9000)).toBe(480);
    expect(minuteOf({ minute: 480, since: 1000, rate: 2 }, 6000)).toBe(490);
    expect(minuteOf({ minute: DUSK - 1, since: 0, rate: 1 }, 2000)).toBe(DAWN + 1);
    expect(hour(485.9)).toBe('08:05');
  });
});
