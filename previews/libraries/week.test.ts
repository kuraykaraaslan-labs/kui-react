import { describe, expect, it } from 'vitest';
import { doubles, freeHour, monday, week } from './week';
import { W } from './words';

const today = new Date(2027, 0, 3, 12, 0); // a Sunday: still the week that began on 28 December
const entries = week(today, W.en.calendar.events);

describe('the studio week', () => {
  it('lies in this week and has a name for everything in both languages', () => {
    expect(monday(today)).toEqual(new Date(2026, 11, 28));
    for (const lang of ['en', 'tr'] as const) for (const e of week(today, W[lang].calendar.events)) { expect(e.title, e.id).toBeTruthy(); expect(+e.end).toBeGreaterThan(+e.start); }
  });
  it('has exactly one room booked twice, and finds a free hour that ends it', () => {
    const pairs = doubles(entries);
    expect(pairs.map((p) => p.map((e) => e.id))).toEqual([['pitch', 'colour']]);
    const [, late] = pairs[0], start = freeHour(entries, late)!;
    const moved = entries.map((e) => (e.id === late.id ? { ...e, start, end: new Date(+start + (+e.end - +e.start)) } : e));
    expect(doubles(moved)).toEqual([]);
  });
  it('does not book over a repeating entry, and says so when the day is full', () => {
    const e = { id: 'x', title: 'x', resourceId: 'studio', start: new Date(2026, 11, 29, 9), end: new Date(2026, 11, 29, 10) };
    expect(freeHour([...entries, e], e)).toEqual(new Date(2026, 11, 29, 9, 30));
    const long = { ...e, end: new Date(2026, 11, 29, 18) };
    expect(freeHour([...entries, long], long)).toBeUndefined();
  });
});
