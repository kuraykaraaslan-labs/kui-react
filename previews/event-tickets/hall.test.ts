import { describe, expect, it } from 'vitest';
import { HOLD, MAX, newOffice, officeFor, pass, pay, review, scan, toDoor, toggle } from './hall';

const free = (o = newOffice()) => Object.keys(o.seats).filter((id) => o.seats[id] === 'AVAILABLE');

describe('the ticket office', () => {
  it('holds at most four seats, and only free ones', () => {
    const o = newOffice();
    expect(free(o).slice(0, 6).reduce(toggle, o).mine).toHaveLength(MAX);
    const sold = Object.keys(o.seats).find((id) => o.seats[id] === 'SOLD')!;
    expect(toggle(o, sold).mine).toEqual([]);
  });
  it('never gives a held seat to another buyer, and keeps free seats in the hall', () => {
    let o = toggle(newOffice(), 'stalls-D4');
    for (let i = 0; i < HOLD - 1; i++) { o = pass(o); expect(o.seats['stalls-D4']).toBe('AVAILABLE'); }
    expect(o.mine).toEqual(['stalls-D4']);
    expect(free(pass(newOffice(), 3600)).length).toBeGreaterThan(50);
  });
  it('lets the seats go when the time is over, also from the payment step', () => {
    const o = pass(review(toggle(newOffice(), 'stalls-D4')), HOLD);
    expect(o).toMatchObject({ step: 'seats', mine: [], expired: true });
    expect(pay(o).tickets).toEqual([]);
  });
  it('a ticket opens the door once, and one of another evening never', () => {
    let o = toDoor(pay(review(['stalls-D4', 'stalls-D5'].reduce(toggle, newOffice()))));
    expect(new Set(o.tickets.map((t) => t.code)).size).toBe(3);
    const [first, second, other] = o.tickets.map((t) => t.code);
    o = scan(o, first, 1000); expect(o.answer?.result).toBe('in');
    o = scan(o, first, 2000); expect(o.answer).toMatchObject({ result: 'used', usedAt: 1000 });
    o = scan(o, second, 3000); expect(o.answer?.result).toBe('in');
    expect(scan(o, other, 4000).answer?.result).toBe('other');
  });
  it('stands at each view the page can ask for', () => {
    for (const look of ['seats', 'hold', 'ticket', 'door'] as const) expect(officeFor(look).step).toBe(look);
  });
});
