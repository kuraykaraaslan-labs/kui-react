// The evening's ticket office: the hall, the seats, the other buyers and the door. Pure, and the same answers give the same evening.
import { buildSectionTree, type SectionMapShape, type SectionNode } from '@/modules/domains/event/SeatMapPicker';
import type { EventSectionPricing, SeatStatus, VenueSection } from '@/modules/domains/event/types';

export type SectionId = 'stalls' | 'left' | 'right' | 'balcony';
type Section = { id: SectionId; rows: string; seats: number; price: { en: number; tr: number }; accessible?: string[] };

export const SECTIONS: Section[] = [
  { id: 'stalls', rows: 'ABCDEFGH', seats: 9, price: { en: 48, tr: 1200 }, accessible: ['H1', 'H9'] },
  { id: 'left', rows: 'ABCDEF', seats: 5, price: { en: 36, tr: 900 } },
  { id: 'right', rows: 'ABCDEF', seats: 5, price: { en: 36, tr: 900 } },
  { id: 'balcony', rows: 'ABCDE', seats: 9, price: { en: 22, tr: 550 } },
];
/** The hall as drawn; narrow, so its words can still be read on a phone. */
export const MAP = {
  viewBox: '0 0 460 390',
  stage: { points: '135,12 325,12 325,54 135,54', x: 230, y: 33 },
  shapes: [
    { sectionId: 'stalls', points: '122,78 338,78 352,236 108,236', labelX: 230, labelY: 157 },
    { sectionId: 'left', points: '14,66 110,78 96,236 8,222', labelX: 57, labelY: 152 },
    { sectionId: 'right', points: '446,66 350,78 364,236 452,222', labelX: 403, labelY: 152 },
    { sectionId: 'balcony', points: '36,260 424,260 448,374 12,374', labelX: 230, labelY: 317 },
  ] satisfies SectionMapShape[],
};

export const HOLD = 300;
export const MAX = 4;
/** What a link on the page around the frame can ask for. */
export const LOOKS = ['seats', 'hold', 'ticket', 'door'] as const;
export type Look = (typeof LOOKS)[number];
export const isLook = (name: unknown): name is Look => LOOKS.includes(name as Look);

export type Ticket = { code: string; seat?: string; /** Not one of tonight's. */ other?: true; usedAt?: number };
export type Answer = { code: string; result: 'in' | 'used' | 'other'; usedAt?: number };
export type Office = {
  step: Look;
  /** Seconds since the sale opened. */
  at: number;
  seats: Record<string, SeatStatus>;
  /** Seats other buyers hold, and when their hold is decided. */
  others: Record<string, number>;
  mine: string[];
  /** Seconds left of the visitor's hold; none before the first seat. */
  left?: number;
  expired?: boolean;
  tickets: Ticket[];
  answer?: Answer;
  dice: number;
};

const ids = SECTIONS.flatMap((s) => [...s.rows].flatMap((row) => Array.from({ length: s.seats }, (_, i) => `${s.id}-${row}${i + 1}`)));
export const seatOf = (id: string) => { const [section, place] = id.split('-') as [SectionId, string]; return { section, row: place[0], number: place.slice(1) }; };
const roll = (o: Office): [number, Office] => { const dice = (Math.imul(o.dice, 1103515245) + 12345) & 0x7fffffff; return [(dice >>> 8) / (0x7fffffff >>> 8), { ...o, dice }]; };

export function newOffice(): Office {
  let o: Office = { step: 'seats', at: 0, seats: {}, others: {}, mine: [], tickets: [], dice: 2027 };
  const seats: Record<string, SeatStatus> = {};
  for (const id of ids) { let r: number; [r, o] = roll(o); seats[id] = r < (/-[AB]/.test(id) ? 0.7 : 0.28) ? 'SOLD' : 'AVAILABLE'; }
  // The best places are what the page's "two seats on hold" chooses.
  for (const id of ['stalls-D4', 'stalls-D5']) seats[id] = 'AVAILABLE';
  return { ...o, seats };
}

const release = (o: Office): Office => ({ ...o, seats: { ...o.seats, ...Object.fromEntries(o.mine.map((id) => [id, 'AVAILABLE' as const])) }, mine: [], left: undefined });

/** Take a seat, or give it back. A seat someone else has, or one too many, changes nothing. */
export function toggle(o: Office, id: string): Office {
  if (o.step !== 'seats') return o;
  if (o.mine.includes(id)) { const mine = o.mine.filter((x) => x !== id); return { ...o, mine, left: mine.length ? o.left : undefined }; }
  if (o.seats[id] !== 'AVAILABLE' || o.mine.length >= MAX) return o;
  return { ...o, mine: [...o.mine, id], left: o.left ?? HOLD, expired: undefined };
}

/** Time passes: the hold runs down, and other buyers take a seat, pay for it or let it go. */
export function pass(o: Office, seconds = 1): Office {
  let n = o;
  for (let i = 0; i < seconds; i++) {
    if (n.step !== 'seats' && n.step !== 'hold') return n;
    n = { ...n, at: n.at + 1 };
    if (n.left !== undefined) {
      n = { ...n, left: n.left - 1 };
      if (n.left! <= 0) n = { ...release(n), step: 'seats', expired: true };
    }
    for (const [id, until] of Object.entries(n.others)) if (until <= n.at) {
      let r: number; [r, n] = roll(n);
      const { [id]: _done, ...others } = n.others;
      n = { ...n, others, seats: { ...n.seats, [id]: r < 0.6 ? 'SOLD' : 'AVAILABLE' } };
    }
    // The hall never sells out here: a visitor who stays long still finds seats.
    const free = ids.filter((id) => n.seats[id] === 'AVAILABLE' && !n.mine.includes(id));
    if (n.at % 3 === 0 && free.length > 60) {
      let r: number; [r, n] = roll(n);
      const id = free[Math.floor(r * free.length)] ?? free[0];
      n = { ...n, seats: { ...n.seats, [id]: 'HELD' }, others: { ...n.others, [id]: n.at + 20 } };
    }
  }
  return n;
}

export const review = (o: Office): Office => (o.mine.length ? { ...o, step: 'hold' } : o);
export const back = (o: Office): Office => (o.step === 'hold' ? { ...o, step: 'seats' } : o.step === 'door' ? { ...o, step: 'ticket', answer: undefined } : o);
/** The demo's payment: nothing is asked for and nothing leaves the page. */
export function pay(o: Office): Office {
  if (o.step !== 'hold' || !o.mine.length) return o;
  const tickets = o.mine.map((id, i): Ticket => ({ seat: id, code: `DEMO-${(4096 + ((o.dice >>> 6) + i * 977) % 61440).toString(16).toUpperCase()}` }));
  return { ...o, step: 'ticket', left: undefined, tickets, seats: { ...o.seats, ...Object.fromEntries(o.mine.map((id) => [id, 'SOLD' as const])) } };
}
export const toDoor = (o: Office): Office => (o.step === 'ticket' ? { ...o, step: 'door', answer: undefined, tickets: o.tickets.some((t) => t.other) ? o.tickets : [...o.tickets, { code: 'DEMO-0000', other: true }] } : o);
/** One scan. A ticket opens the door once. `now` is the clock at the door. */
export function scan(o: Office, code: string, now: number): Office {
  const ticket = o.tickets.find((t) => t.code === code);
  if (o.step !== 'door' || !ticket) return o;
  if (ticket.other) return { ...o, answer: { code, result: 'other' } };
  if (ticket.usedAt !== undefined) return { ...o, answer: { code, result: 'used', usedAt: ticket.usedAt } };
  return { ...o, answer: { code, result: 'in' }, tickets: o.tickets.map((t) => (t === ticket ? { ...t, usedAt: now } : t)) };
}

/** The office as it stands at a view the page asks for. */
export function officeFor(look: Look): Office {
  const chosen = ['stalls-D4', 'stalls-D5'].reduce(toggle, newOffice());
  return look === 'seats' ? newOffice() : look === 'hold' ? review(pass(chosen, 24)) : look === 'ticket' ? pay(review(chosen)) : toDoor(pay(review(chosen)));
}

export const priceOf = (id: string, lang: 'en' | 'tr') => SECTIONS.find((s) => s.id === seatOf(id).section)!.price[lang];

export function treeOf(o: Office, lang: 'en' | 'tr', names: Record<SectionId, string>): SectionNode[] {
  const sections: VenueSection[] = SECTIONS.map((s, i) => ({ sectionId: s.id, venueId: 'hall', name: names[s.id], sortOrder: i }));
  const pricing: EventSectionPricing[] = SECTIONS.map((s) => ({ eventSectionPricingId: s.id, eventId: 'evening', sectionId: s.id, name: names[s.id], price: s.price[lang], currency: lang === 'tr' ? 'TRY' : 'EUR', soldCount: 0, active: true }));
  return buildSectionTree(sections, ids.map((id) => {
    const { section, row, number } = seatOf(id);
    return { status: o.seats[id], seat: { seatId: id, sectionId: section, row, number, companionSeat: false, accessible: Boolean(SECTIONS.find((s) => s.id === section)!.accessible?.includes(row + number)) } };
  }), pricing);
}
