import { describe, expect, it } from 'vitest';
import { addSession, basket, cancel, check, codeOf, DAY, drop, free, from, inside, jump, local, mine, order, outline, pause, pay, refund, removePerson, removeSection, repair, saleOf, saveSection, scan, seatsOf, section, selling, session, start, take, taken, tick, total, treeOf, venue, type World } from './world';

const NOW = Date.parse('2027-03-10T09:00:00Z'), fresh = () => start(NOW, 'en');
const two = (w = fresh()) => take(take(w, 1, 'stalls', 'stalls/D4'), 1, 'stalls', 'stalls/D5');
const bought = (w = two()) => pay(w, basket(w)!.id, 'stripe');

describe('the platform', () => {
  it('starts with nights that are full, half full, paused and not yet on sale, and every order has its own number', () => {
    const w = fresh();
    expect(w.sessions.map((s) => saleOf(w, s))).toEqual(['open', 'open', 'open', 'open', 'open', 'open', 'paused', 'open', 'out', 'open', 'open', 'soon', 'open']);
    expect(new Set(w.orders.map((o) => o.pnr)).size).toBe(w.orders.length);
    expect(w.orders.every((o) => /^[A-Z2-9]{6}$/.test(o.pnr))).toBe(true);
    expect(from(w, 'strings')).toBe(1800);
  });
  it('never sells a place twice', () => {
    let w: World = { ...fresh(), watched: 1 };
    for (let i = 0; i < 1500; i++) w = tick(w);
    for (const s of w.sessions) { const seats = w.orders.filter((o) => o.session === s.id && (o.status === 'completed' || o.status === 'pending')).flatMap((o) => o.lines.flatMap((l) => l.seat ?? [])); expect(new Set(seats).size).toBe(seats.length); }
    expect(free(w, session(w, 1))).toBeGreaterThan(30);
  });
  it('writes the hour of the hall, also over a change of clocks', () => {
    const at = local('America/New_York', NOW, 4, 20, 0);
    expect(new Date(at).toISOString()).toBe('2027-03-15T00:00:00.000Z');
    const w = addSession(fresh(), { event: 'mic', venue: 'club', date: '2027-03-12', time: '20:00', prices: { room: 100 } });
    expect(new Date(w.sessions.at(-1)!.at).toISOString()).toBe('2027-03-13T01:00:00.000Z');
  });
});

describe('an order', () => {
  it('holds its seats, takes no seat of another and no more than allowed', () => {
    let w = two();
    expect(basket(w)!.lines).toHaveLength(2);
    expect(taken(w, 1).seats.get('stalls/D4')).toBe('HELD');
    const sold = [...taken(w, 1).seats].find(([, s]) => s === 'SOLD')![0];
    expect(take(w, 1, sold.split('/')[0], sold)).toBe(w);
    for (const id of seatsOf(section(w, session(w, 1), 'balcony')!)) w = take(w, 1, 'balcony', id);
    expect(basket(w)!.lines).toHaveLength(w.settings.most);
    expect(take(fresh(), 7, 'stalls', 'stalls/D4').orders).toHaveLength(fresh().orders.length);
  });
  it('counts standing places instead of seats', () => {
    let w = fresh(); const s = session(w, 4), floor = section(w, s, 'floor')!, before = free(w, s);
    w = take(take(w, 4, floor.id), 4, floor.id);
    expect(free(w, s)).toBe(before - 2);
    expect(basket(drop(w, floor.id))!.lines).toHaveLength(1);
    expect(basket(drop(drop(w, floor.id), floor.id))).toBeUndefined();
  });
  it('lets the seats go when the time is over, and cannot be paid then', () => {
    let w = two(); const id = basket(w)!.id;
    w = tick(w, w.settings.hold * 60);
    expect(order(w, id)).toMatchObject({ status: 'cancelled', expired: true });
    expect(taken(w, 1).seats.has('stalls/D4')).toBe(false);
    expect(order(pay(w, id, 'stripe'), id)!.status).toBe('cancelled');
  });
  it('is paid once, however often "Pay" arrives', () => {
    const w = two(), id = basket(w)!.id, once = pay(w, id, 'stripe'), twice = pay(once, id, 'stripe');
    expect(taken(twice, 1).money).toBe(taken(once, 1).money);
    expect(order(twice, id)).toMatchObject({ status: 'completed', tries: 2 });
    expect(order(twice, id)!.mails.filter((m) => m.kind === 'paid')).toHaveLength(1);
    expect(total(order(twice, id)!)).toBe(9600);
  });
  it('gives the seats back when it is refunded, but not after the door', () => {
    const w = bought(), id = mine(w)[0].id;
    expect(taken(refund(w, id), 1).seats.has('stalls/D4')).toBe(false);
    expect(cancel(w, id)).toBe(w);
    const evening = scan(jump(w, session(w, 1).at - 1000), 1, codeOf(mine(w)[0], 0));
    expect(refund(evening, id)).toBe(evening);
  });
});

describe('the door', () => {
  const say = (w: World, at: number, code: string) => { const s = scan(w, at, code).scans[0]; return s.ok ? 'in' : s.reason; };
  it('opens once for the right ticket and names the reason otherwise', () => {
    let w = bought(); const o = mine(w)[0], code = codeOf(o, 0);
    expect(say(w, 1, code)).toBe('early');
    w = jump(w, session(w, 1).at - 40 * 60_000);
    expect(say(w, 1, 'hello')).toBe('payload');
    expect(say(w, 1, 'ZZZZZZ-1')).toBe('unknown');
    expect(say(w, 1, `${o.pnr}-9`)).toBe('unknown');
    expect(say(w, 2, code)).toBe('night');
    expect(say(w, 4, code)).toBe('venue');
    expect(say(refund(w, o.id), 1, code)).toBe('refunded');
    w = scan(w, 1, code.toLowerCase());
    expect(w.scans[0]).toMatchObject({ ok: true, who: 'Sample visitor', place: 'Stalls, D4' });
    expect(inside(w, 1)).toBe(1);
    w = scan(w, 1, code);
    expect(w.scans[0]).toMatchObject({ ok: false, reason: 'used' });
    expect(say(w, 1, codeOf(o, 1))).toBe('in');
  });
});

describe('the office', () => {
  it('moves a section but keeps a sold seat, and the buyer sees the new plan', () => {
    const w = fresh(), stalls = venue(w, 'hall').sections[0];
    const moved = saveSection(w, 'hall', { ...stalls, x: 60, turn: 20 }) as World;
    expect(venue(moved, 'hall').sections[0]).toMatchObject({ x: 60, turn: 20 });
    expect(outline(venue(moved, 'hall').sections[0])).not.toEqual(outline(stalls));
    expect(saveSection(w, 'hall', { ...stalls, rows: 1 })).toBe('sold');
    expect(removeSection(w, 'hall', 'stalls')).toBe('sold');
    expect(treeOf(saveSection(w, 'hall', { ...stalls, rows: 10 }) as World, session(w, 1))[0].seats).toHaveLength(90);
  });
  it('finds sections without seats and seats without a section, and repairs them', () => {
    let w = fresh();
    expect(check(w).map((f) => f.kind)).toEqual(['ghost', 'loose']);
    for (const f of check(w)) w = repair(w, f);
    expect(check(w)).toEqual([]);
    const s = { ...venue(w, 'hall').sections[0], id: 'new', name: 'New' };
    w = saveSection(w, 'hall', s) as World;
    expect(check(w).every((f) => f.kind === 'price')).toBe(true);
    expect(selling(w, session(w, 1))).toHaveLength(4);
    w = removeSection(w, 'hall', 'new') as World;
    expect(check(w).map((f) => f.kind)).toEqual(['loose']);
  });
  it('stops a sale, and keeps an owner', () => {
    const w = pause(fresh(), 1, true);
    expect(saleOf(w, session(w, 1))).toBe('paused');
    expect(two(w).orders).toHaveLength(w.orders.length);
    expect(removePerson(w, 1)).toBe(w);
    expect(removePerson(w, 2).staff).toHaveLength(w.staff.length - 1);
    expect(saleOf(jump(w, session(w, 1).at + DAY), session(w, 1))).toBe('over');
  });
});
