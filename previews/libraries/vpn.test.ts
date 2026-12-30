import { describe, expect, it } from 'vitest';
import { archive, CHANGED, check, download, kilometres, knock, online, OUT_FOR, PEOPLE, reached, rules, setService, SLOW, start, STEPS, tick, wall, type Who, type World } from './vpn';

const run = (w: World, n = 40) => { for (let i = 0; i < n; i++) w = tick(w); return w; };
const said = (w: World) => w.log.map((l) => l.message);

describe('the door', () => {
  it('lets a known person in, step by step, with the address of last time', () => {
    const w = run(knock(start(0), 'mira'));
    expect(Object.keys(w.knock!.done)).toEqual(STEPS);
    expect(w.knock!.end).toBe('in'); expect(online(w, 'mira')).toBeTruthy();
    expect(w.knock!.done.address).toMatchObject({ why: 'same', text: '10.20.1.14' });
    expect(said(w)).toEqual(expect.arrayContaining(['client-auth 12 1', 'ifconfig-push 10.20.1.14 255.255.0.0', 'push "route 10.20.2.0 255.255.255.0"', 'END']));
    expect(said(w).some((m) => m.includes('10.20.3.0'))).toBe(false);
  });
  it('gives a new colleague a free address of the group, and the same one next time', () => {
    let w = run(knock(start(0), 'ruben'));
    const ip = w.leases.ruben!; expect(ip).toMatch(/^10\.20\.2\.\d+$/); expect(new Set(Object.values(w.leases)).size).toBe(Object.values(w.leases).length);
    w = run(knock(w, 'ruben')); expect(w.leases.ruben).toBe(ip); expect(w.sessions.filter((s) => s.who === 'ruben')).toHaveLength(1);
  });
  it('turns a withdrawn certificate away before anything else is looked at', () => {
    const w = run(knock(start(0), 'lost'));
    expect(w.knock).toMatchObject({ end: 'out', done: { ask: { why: 'withdrawn' } } }); expect(Object.keys(w.knock!.done)).toHaveLength(1);
    expect(online(w, 'lost')).toBeUndefined(); expect(w.leases.lost).toBeUndefined();
  });
  it('answers one after the other', () => {
    let w = knock(knock(knock(start(0), 'mira'), 'ruben'), 'ruben');
    expect(w.waiting).toHaveLength(1); expect(w.knock!.who).toBe('mira');
    w = run(w, 100); expect(online(w, 'mira') && online(w, 'ruben')).toBeTruthy(); expect(w.waiting).toHaveLength(0);
  });
  it('throws out who cannot have travelled so fast, keeps the door shut, and lets the owner back in', () => {
    expect(kilometres('berlin', 'singapore')).toBeGreaterThan(9800); expect(kilometres('berlin', 'singapore')).toBeLessThan(10050);
    let w = run(knock(start(0), 'jonas', 'singapore'));
    expect(w.knock).toMatchObject({ end: 'out', done: { place: { why: 'travel' } } }); expect(online(w, 'jonas')).toBeUndefined(); expect(said(w).at(-1)).toBe('client-kill 12');
    w = run(knock(w, 'jonas', 'singapore')); expect(w.knock!.done.ask!.why).toBe('blocked');
    w = run(w, OUT_FOR + 40); expect(online(w, 'jonas')?.city).toBe('berlin'); expect(w.knock!.done.place!.why).toBe('near');
  });
  it('knows the known when the permission service is down, and nobody else', () => {
    const w = setService(start(0), false);
    expect(run(knock(w, 'mira')).knock).toMatchObject({ end: 'in', done: { ask: { why: 'memory' } } });
    expect(run(knock(w, 'ruben')).knock).toMatchObject({ end: 'out', done: { ask: { why: 'silent' } } });
    expect(run(knock(w, 'lost')).knock!.end).toBe('out');
  });
});

describe('data', () => {
  it('slows down who has used it up, without closing the tunnel', () => {
    const before = start(0), w = run(download(before, 'lena'), 120), s = online(w, 'lena')!;
    expect(s).toMatchObject({ slow: true, rate: SLOW, cid: online(before, 'lena')!.cid }); expect(w.used.lena).toBeGreaterThanOrEqual(PEOPLE.lena.limit); expect(w.big).toBeNull();
    expect(w.log.filter((l) => l.message.startsWith('data used up'))).toHaveLength(1);
    expect(run(knock(w, 'lena')).knock!.end).toBe('slow'); expect(online(run(knock(w, 'lena')), 'lena')!.slow).toBe(true);
    expect(download(w, 'lena')).toBe(w);
  });
});

describe('walls', () => {
  it('change who reaches whom, both ways, and leave every tunnel open', () => {
    const w = start(0), names = (x: World, who: Who) => reached(x, who).sort();
    expect(names(w, 'sam')).toEqual([]); expect(names(w, 'ada')).toEqual(['jonas', 'lena', 'tomas']); expect(names(w, 'mira')).toEqual([]);
    const open = wall(w, 'workshop', 'guests', true);
    expect(names(open, 'sam')).toEqual(['lena', 'tomas']); expect(names(open, 'lena')).toContain('sam'); expect(open.sessions).toBe(w.sessions);
    expect(rules(open)).toContain('10.20.3.0/24 . 10.20.2.0/24'); expect(rules(w)).not.toContain('10.20.3.0');
    expect(said(open).at(-1)).toBe('nft add element inet vpn may_talk { 10.20.2.0/24 . 10.20.3.0/24, 10.20.3.0/24 . 10.20.2.0/24 }');
  });
});

describe('the record', () => {
  it('shows every way of changing it', async () => {
    const see = async (t: Parameters<typeof archive>[0]) => check(await archive(t));
    expect(await see('none')).toEqual({ days: [true, true, true, true, true], elsewhere: true });
    expect(await see('line')).toEqual({ days: [true, true, false, true, true], elsewhere: true });
    expect(await see('seal')).toEqual({ days: [true, true, true, false, true], elsewhere: true });
    expect(await see('all')).toEqual({ days: [true, true, true, true, true], elsewhere: false });
    expect((await archive('line')).days[CHANGED.day][CHANGED.line].time).toBe(CHANGED.time);
  });
});
