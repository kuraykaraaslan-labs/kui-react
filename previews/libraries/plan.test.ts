import { describe, expect, it } from 'vitest';
import { after, clashes, dragged, END, loops, NO_CHANGE, schedule, siteStart, STEPS, workdays, type Names } from './plan';
import { W } from './words';

const today = new Date(2026, 11, 30, 15, 0);
const names: Names = W.en.gantt;
const of = (change = NO_CHANGE) => schedule(today, change, names);
const task = (id: string, change = NO_CHANGE) => of(change).tasks.find((t) => t.id === id)!;

describe('the building plan', () => {
  it('counts working days only', () => {
    const friday = new Date(2026, 11, 25);
    expect(after(friday, 1)).toEqual(new Date(2026, 11, 26));
    expect(after(friday, 2)).toEqual(new Date(2026, 11, 29));
    expect(workdays(friday, new Date(2026, 11, 29))).toBe(2);
    expect(siteStart(today).getDay()).toBe(1);
  });
  it('starts nothing before what it waits for, whatever was dragged', () => {
    for (const change of [NO_CHANGE, { ...NO_CHANGE, days: { permit: 18 } }, { ...NO_CHANGE, notBefore: { floors: siteStart(today) } }]) {
      const { tasks, links } = of(change);
      for (const l of links) expect(+tasks.find((t) => t.id === l.to)!.start, l.id).toBeGreaterThanOrEqual(+tasks.find((t) => t.id === l.from)!.end);
      for (const s of STEPS) expect(workdays(tasks.find((t) => t.id === s.id)!.start, tasks.find((t) => t.id === s.id)!.end)).toBe(change.days[s.id as keyof typeof change.days] ?? s.days);
    }
  });
  it('a late permit moves the end, a late terrace first uses its slack', () => {
    const end = of().end;
    expect(+of({ ...NO_CHANGE, days: { permit: 18 } }).end).toBeGreaterThan(+end);
    expect(+of({ ...NO_CHANGE, days: { terrace: 8 } }).end).toBe(+end);
    expect(+of({ ...NO_CHANGE, days: { terrace: 25 } }).end).toBeGreaterThan(+end);
  });
  it('one crew in two places is seen, and a second crew ends it', () => {
    expect(clashes(of().tasks)).toEqual([['roof', 'windows']]);
    expect(clashes(of({ ...NO_CHANGE, secondCrew: true }).tasks)).toEqual([]);
  });
  it('reads a drag: longer, later, or further along', () => {
    const roof = task('roof');
    const longer = dragged(NO_CHANGE, roof, { ...roof, end: after(roof.start, 9) });
    expect(longer.days.roof).toBe(9);
    expect(longer.notBefore).toEqual({});
    const later = dragged(NO_CHANGE, roof, { ...roof, start: after(roof.start, 3), end: after(after(roof.start, 3), 5) });
    expect(+task('roof', later).start).toBeGreaterThan(+roof.start);
    expect(dragged(NO_CHANGE, roof, { ...roof, progress: 40 }).progress).toEqual({ roof: 40 });
  });
  it('refuses a link that would wait for itself', () => {
    expect(loops(NO_CHANGE, 'floors', 'base')).toBe(true);
    expect(loops(NO_CHANGE, 'roof', 'roof')).toBe(true);
    expect(loops(NO_CHANGE, 'windows', 'terrace')).toBe(false);
  });
  it('has a name for every row in both languages', () => {
    for (const lang of ['en', 'tr'] as const) for (const t of schedule(today, NO_CHANGE, W[lang].gantt).tasks) { expect(t.name, t.id).toBeTruthy(); expect(!!t.owner).toBe(!t.isGroup && t.id !== END); }
  });
});
