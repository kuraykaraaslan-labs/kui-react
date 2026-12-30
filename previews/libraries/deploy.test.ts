import { describe, expect, it } from 'vitest';
import { cancel, get, goBack, isBuilding, kept, KEPT, push, resume, start, tick, type World } from './deploy';

const run = (w: World, n = 60) => { for (let i = 0; i < n; i++) { w = tick(w); expect(w.all.filter(isBuilding).length).toBeLessThan(2); } return w; };
const status = (w: World, n: number) => get(w, n)!.status;

describe('the deployer', () => {
  it('takes a push live, and says so in its log', () => {
    const w = run(push(start(0), 'bakery'));
    expect(status(w, 42)).toBe('ready'); expect(w.live.bakery).toBe(42);
    expect(get(w, 42)!.log.at(-1)!.message).toBe('Visitors now get version 42');
    expect(new Set(get(w, 42)!.log.map((l) => l.id)).size).toBe(get(w, 42)!.log.length);
  });
  it('builds one at a time, in the order of the pushes', () => {
    let w = push(push(start(0), 'bakery'), 'books');
    w = run(w, 30); expect(status(w, 43)).toBe('waiting');
    w = run(w, 90); expect(w.live).toEqual({ bakery: 42, books: 43 });
  });
  it('lets a newer push take the place of a waiting one of the same app only', () => {
    let w = tick(push(start(0), 'bakery'));
    w = push(push(push(w, 'books'), 'bakery'), 'bakery');
    expect([42, 43, 44, 45].map((n) => status(w, n))).toEqual(['fetch', 'waiting', 'replaced', 'waiting']);
    expect(get(w, 45)!.change).toBe(5);
  });
  it.each(['type', 'silent'] as const)('never sends a visitor to a broken version (%s)', (kind) => {
    const w = run(push(start(0), 'bakery', kind), 80);
    expect(status(w, 42)).toBe('failed'); expect(w.live.bakery).toBe(41); expect(w.lost).toBe(0); expect(w.answered).toBeGreaterThan(200);
    expect(get(w, 42)!.log.at(-1)!.severity).toBe('error');
  });
  it('goes back at once, keeps new pushes waiting, and deploys the last of them afterwards', () => {
    let w = goBack(start(0), 40);
    expect(w.live.bakery).toBe(40);
    w = run(push(push(w, 'bakery'), 'bakery'));
    expect(w.live.bakery).toBe(40); expect(w.next).toBe(42);
    w = run(resume(w, 'bakery'));
    expect(w.live.bakery).toBe(42); expect(get(w, 42)!.change).toBe(4);
  });
  it('goes back only to versions that were live, and only to the last few', () => {
    let w = run(push(start(0), 'bakery', 'type'), 80);
    expect(goBack(w, 42)).toBe(w); expect(goBack(w, 39).live.bakery).toBe(41);
    for (let i = 0; i < 6; i++) w = run(push(w, 'bakery'));
    expect(kept(w, 'bakery')).toHaveLength(KEPT); expect(goBack(w, 38)).toBe(w);
  });
  it('stops a build when asked, and goes on with the next', () => {
    const w = run(cancel(tick(push(push(start(0), 'bakery'), 'books')), 42));
    expect(status(w, 42)).toBe('canceled'); expect(w.live).toEqual({ bakery: 41, books: 43 });
  });
});
