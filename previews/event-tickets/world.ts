// The whole ticket platform, in memory and pure: every function takes the world and gives back the next one. Orders are the only record of what is
// taken: a seat is held while an order for it waits, sold once that order is paid, and free again when the order is cancelled, refunded or runs out.
import { buildSectionTree, type SectionMapShape, type SectionNode } from '@/modules/domains/event/SeatMapPicker';
import type { SeatStatus } from '@/modules/domains/event/types';
import { ARTISTS, CITIES, COUNTRIES, EVENTS, PEOPLE, POSTS, SESSIONS, SIGN_IN, VENUES, type Category, type Lang } from './data';

export type Section = {
  id: string; name: string; kind: 'seats' | 'standing';
  /** On the plan: the corner, the size and the turn in degrees. */
  x: number; y: number; w: number; h: number; turn: number; form: 'box' | 'fan' | 'round';
  rows: number; cols: number; capacity: number; /** Not for sale at the moment. */ off?: boolean;
};
export type Venue = { id: string; name: string; city: string; street: string; about: string; sections: Section[]; /** Seats whose section is gone: the check of the data finds them. */ loose: { section: string; seats: number }[] };
export type City = { id: string; name: string; country: string; zone: string };
export type Artist = { id: string; name: string; about: string; hue: number };
/** What the posters say. What is sold is a session: this event, in that hall, on that night. */
export type Event = { id: string; name: string; category: Category; artists: string[]; about: string; hue: number };
export type Session = { id: number; event: string; venue: string; at: number; opens: number; paused: boolean; /** In the smallest unit of the currency, by section. */ prices: Record<string, number> };
export type Status = 'pending' | 'completed' | 'cancelled' | 'refunded';
export type Method = 'stripe' | 'paypal';
export type Line = { section: string; seat?: string; price: number; usedAt?: number };
export type MailKind = 'placed' | 'paid' | 'cancelled' | 'refunded';
export type Order = {
  id: number; pnr: string; session: number; buyer: string; mine?: true; lines: Line[]; status: Status; at: number;
  /** Until when it may still be paid; after that the seats go back on sale. */
  until: number; paidAt?: number; method?: Method; /** Times "Pay" arrived; the money moves once. */ tries: number; expired?: true;
  mails: { kind: MailKind; at: number }[]; /** Another buyer makes up their mind then. */ decides?: number;
};
export type Post = { id: string; title: string; text: string; category: 'news' | 'guide'; hue: number; draft: boolean; at: number };
export type Role = 'owner' | 'manager';
export type Person = { id: number; name: string; at: string; role: Role };
export type User = { id: number; name: string; by: string; since: number; admin: boolean };
export type Letter = { id: number; subject: string; at: number; sent: number };
export type Reason = 'payload' | 'unknown' | 'pending' | 'cancelled' | 'refunded' | 'venue' | 'night' | 'early' | 'used';
export type Scan = { id: number; at: number; session: number; text: string; ok: boolean; reason?: Reason; when?: number; who?: string; place?: string };
export type World = {
  lang: Lang; currency: 'EUR' | 'TRY'; now: number; dice: number; next: number;
  cities: City[]; countries: { id: string; name: string }[]; venues: Venue[]; artists: Artist[]; events: Event[]; sessions: Session[]; orders: Order[];
  posts: Post[]; staff: Person[]; users: User[]; letters: Letter[]; readers: number; scans: Scan[];
  settings: { hold: number; most: number; early: number };
  /** The session a visitor is looking at: the other buyers are there too. */
  watched?: number;
};

export const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const slug = (text: string) => text.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** The moment it is `hour:minute` in that zone, on the day of `at` there plus `days`. */
export function local(zone: string, at: number, days: number, hour: number, minute: number): number {
  const day = new Date(at + days * DAY).toLocaleDateString('en-CA', { timeZone: zone }), guess = Date.parse(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
  const shift = (t: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(t).map((x) => [x.type, x.value])); return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - t; };
  return guess - shift(guess - shift(guess));
}

const by = <T extends { id: string | number }>(list: T[], id: T['id'] | undefined) => list.find((x) => x.id === id);
export const session = (w: World, id: number) => by(w.sessions, id)!;
export const order = (w: World, id: number) => by(w.orders, id);
export const event = (w: World, id: string) => by(w.events, id)!;
export const venue = (w: World, id: string) => by(w.venues, id)!;
export const artist = (w: World, id: string) => by(w.artists, id)!;
export const city = (w: World, id: string) => by(w.cities, id)!;
export const zoneOf = (w: World, s: Session) => city(w, venue(w, s.venue).city).zone;
export const section = (w: World, s: Session, id: string) => by(venue(w, s.venue).sections, id);
/** Sections of the hall that this night sells, in the order of the plan. */
export const selling = (w: World, s: Session) => venue(w, s.venue).sections.filter((x) => !x.off && s.prices[x.id] !== undefined);
export const nights = (w: World, id: string) => w.sessions.filter((s) => s.event === id && s.at > w.now).sort((a, b) => a.at - b.at);
export const total = (o: Order) => o.lines.reduce((n, l) => n + l.price, 0);
export const codeOf = (o: Order, i: number) => `${o.pnr}-${i + 1}`;

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const seatsOf = (s: Section): string[] => (s.kind === 'seats' ? Array.from({ length: s.rows }, (_, r) => Array.from({ length: s.cols }, (_, c) => `${s.id}/${LETTERS[r]}${c + 1}`)).flat() : []);
export const placeOf = (seat: string) => seat.slice(seat.indexOf('/') + 1);
export const holds = (s: Section) => (s.kind === 'seats' ? s.rows * s.cols : s.capacity);

type Taken = { seats: Map<string, 'HELD' | 'SOLD'>; count: Map<string, number>; sold: number; money: number };
const memo = new WeakMap<Order[], Map<number, Taken>>();
/** What is taken on one night, read from its orders. */
export function taken(w: World, id: number): Taken {
  let all = memo.get(w.orders);
  if (!all) {
    all = new Map();
    for (const o of w.orders) if (o.status === 'pending' || o.status === 'completed') {
      let t = all.get(o.session);
      if (!t) all.set(o.session, (t = { seats: new Map(), count: new Map(), sold: 0, money: 0 }));
      for (const l of o.lines) { if (l.seat) t.seats.set(l.seat, o.status === 'pending' ? 'HELD' : 'SOLD'); t.count.set(l.section, (t.count.get(l.section) ?? 0) + 1); if (o.status === 'completed') { t.sold++; t.money += l.price; } }
    }
    memo.set(w.orders, all);
  }
  return all.get(id) ?? { seats: new Map(), count: new Map(), sold: 0, money: 0 };
}
export const room = (w: World, s: Session) => selling(w, s).reduce((n, x) => n + holds(x), 0);
export const left = (w: World, s: Session, x: Section) => Math.max(0, holds(x) - (taken(w, s.id).count.get(x.id) ?? 0));
export const free = (w: World, s: Session) => selling(w, s).reduce((n, x) => n + left(w, s, x), 0);
export type Sale = 'open' | 'soon' | 'paused' | 'out' | 'over';
export const saleOf = (w: World, s: Session): Sale => (s.at <= w.now ? 'over' : s.paused ? 'paused' : s.opens > w.now ? 'soon' : free(w, s) === 0 ? 'out' : 'open');
export const from = (w: World, id: string) => Math.min(...nights(w, id).flatMap((s) => selling(w, s).map((x) => s.prices[x.id])));

const roll = (w: World): [number, World] => { const dice = (Math.imul(w.dice, 1103515245) + 12345) & 0x7fffffff; return [(dice >>> 8) / (0x7fffffff >>> 8), { ...w, dice }]; };
/** Six letters and digits for one number, never the same for two, and not to be guessed from the one before. */
const pnrOf = (n: number) => { let v = (n * 387_420_489 + 90_210_007) % 32 ** 6, out = ''; for (let i = 0; i < 6; i++) { out += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v % 32]; v = Math.floor(v / 32); } return out; };
const put = (w: World, o: Order): World => ({ ...w, orders: w.orders.map((x) => (x.id === o.id ? o : x)) });
const mail = (o: Order, kind: MailKind, at: number): Order => ({ ...o, mails: [...o.mails, { kind, at }] });

export function start(now: number, lang: Lang): World {
  const say = (t: { en: string; tr: string }) => t[lang], pick = lang === 'tr' ? 1 : 0;
  let w: World = {
    lang, currency: lang === 'tr' ? 'TRY' : 'EUR', now, dice: 2027, next: 1, scans: [], orders: [], readers: 1284, settings: { hold: 5, most: 6, early: 60 },
    cities: CITIES.map((c) => ({ ...c, name: say(c.name) })), countries: COUNTRIES.map((c) => ({ ...c, name: say(c.name) })),
    venues: VENUES.map((v) => ({ ...v, name: say(v.name), street: say(v.street), about: say(v.about), sections: v.sections.map((x) => ({ ...x, name: say(x.name) })) })),
    artists: ARTISTS.map((a) => ({ ...a, name: say(a.name), about: say(a.about) })), events: EVENTS.map((e) => ({ ...e, name: say(e.name), about: say(e.about) })),
    sessions: SESSIONS.map((s, i) => ({ id: i + 1, event: s.event, venue: s.venue, paused: !!s.paused, at: local(CITIES.find((c) => c.id === VENUES.find((v) => v.id === s.venue)!.city)!.zone, now, s.day, s.hour, s.minute), opens: now + (s.opens ? s.opens * DAY : -30 * DAY), prices: Object.fromEntries(Object.entries(s.prices).map(([k, p]) => [k, p[pick] * 100])) })),
    posts: POSTS.map((p, i) => ({ id: p.id, category: p.category, hue: p.hue, title: say(p.title), text: say(p.text), draft: !!p.draft, at: now - (3 + i * 6) * DAY })),
    staff: [{ id: 1, name: 'Hana V.', at: 'hall', role: 'owner' }, { id: 2, name: 'Finn O.', at: 'hall', role: 'manager' }, { id: 3, name: 'Jale D.', at: 'arena', role: 'owner' }, { id: 4, name: 'Ivo P.', at: 'club', role: 'owner' }, { id: 5, name: 'Lena B.', at: 'boats', role: 'owner' }, { id: 6, name: 'Ren H.', at: 'boats', role: 'manager' }, { id: 7, name: 'Selin G.', at: 'strings', role: 'owner' }],
    users: PEOPLE.map((name, i) => ({ id: i + 1, name, by: SIGN_IN[(i * 7) % 4], since: now - (4 + i * 17) * DAY, admin: i === 3 })),
    letters: [{ id: 1, subject: lang === 'tr' ? 'Bu ay sahnede' : 'On stage this month', at: now - 12 * DAY, sent: 1251 }],
  };
  // The nights as they stand today: every taken seat has an order behind it, one to four seats side by side.
  const orders: Omit<Order, 'id' | 'pnr'>[] = [];
  SESSIONS.forEach((plan, i) => {
    const s = w.sessions[i];
    for (const x of selling(w, s)) {
      const all = seatsOf(x), many = holds(x);
      let at = 0;
      while (at < many) {
        let r: number, q: number, z: number; [r, w] = roll(w); [q, w] = roll(w); [z, w] = roll(w);
        const n = Math.min(many - at, 1 + Math.floor(q * 4), x.kind === 'seats' ? x.cols - (at % x.cols) : 9), front = x.kind === 'seats' && at < x.cols * 2 ? 1.5 : 0.92;
        if (r < plan.full * (plan.full === 1 ? 2 : front)) {
          const placed = Math.round(now - (0.02 + z * z * 20) * DAY), lines = Array.from({ length: n }, (_, k): Line => ({ section: x.id, seat: all[at + k], price: s.prices[x.id] })), back = plan.full < 1 && r < 0.012;
          orders.push({ session: s.id, buyer: PEOPLE[Math.floor(z * 997) % PEOPLE.length], lines, at: placed, until: placed + 5 * MIN, status: back ? 'refunded' : 'completed', paidAt: placed + 2 * MIN, method: q < 0.7 ? 'stripe' : 'paypal', tries: 1, mails: [{ kind: 'placed', at: placed }, { kind: 'paid', at: placed + 2 * MIN }, ...(back ? [{ kind: 'refunded' as const, at: placed + DAY / 24 }] : [])] });
        }
        at += n;
      }
    }
  });
  const BEST = ['stalls/D4', 'stalls/D5', 'stalls/D6'];
  w.orders = orders.filter((o) => o.session !== 1 || !o.lines.some((l) => BEST.includes(l.seat ?? ''))).sort((a, b) => a.at - b.at).map((o, i) => ({ ...o, id: 1000 + i, pnr: pnrOf(i + 1) }));
  return { ...w, next: 1000 + w.orders.length };
}

/* ── The visitor ── */
export const mine = (w: World) => w.orders.filter((o) => o.mine).sort((a, b) => b.at - a.at);
export const basket = (w: World) => w.orders.find((o) => o.mine && o.status === 'pending');
const place = (w: World, at: number, buyer: string, lines: Line[], more: Partial<Order>): World => ({ ...w, next: w.next + 1, orders: [...w.orders, { id: w.next, pnr: pnrOf(w.next - 999), session: at, buyer, lines, status: 'pending', at: w.now, until: w.now + w.settings.hold * MIN, tries: 0, mails: [{ kind: 'placed', at: w.now }], ...more }] });

/** Take one place for the visitor's order. Asking and taking are one step, so two people can never both get the same seat. */
export function take(w: World, id: number, sectionId: string, seat?: string): World {
  const s = session(w, id), x = section(w, s, sectionId), old = basket(w);
  if (!x || saleOf(w, s) !== 'open' || !selling(w, s).includes(x) || left(w, s, x) < 1) return w;
  if (x.kind === 'seats' ? !seat || taken(w, id).seats.has(seat) || !seatsOf(x).includes(seat) : seat) return w;
  const line: Line = { section: x.id, seat, price: s.prices[x.id] };
  if (old && old.session === id) return old.lines.length >= w.settings.most ? w : put(w, { ...old, lines: [...old.lines, line] });
  return place(old ? cancel(w, old.id) : w, id, ME[w.lang], [line], { mine: true });
}
export const ME = { en: 'Sample visitor', tr: 'Örnek ziyaretçi' };
/** Give one place back; the last one ends the order. */
export function drop(w: World, sectionId: string, seat?: string): World {
  const o = basket(w), at = o ? o.lines.findIndex((l) => (seat ? l.seat === seat : l.section === sectionId && !l.seat)) : -1;
  if (!o || at < 0) return w;
  return o.lines.length === 1 ? { ...w, orders: w.orders.filter((x) => x.id !== o.id) } : put(w, { ...o, lines: o.lines.filter((_, i) => i !== at) });
}
/** "Pay" may arrive twice, from an impatient finger or a repeated message: the order's number is the key, and the money moves once. */
export function pay(w: World, id: number, method: Method): World {
  const o = order(w, id);
  if (!o || o.status === 'cancelled' || o.status === 'refunded') return w;
  if (o.status === 'completed') return put(w, { ...o, tries: o.tries + 1 });
  if (o.until <= w.now) return w;
  return put(w, mail({ ...o, status: 'completed', method, paidAt: w.now, tries: o.tries + 1, decides: undefined }, 'paid', w.now));
}
export function cancel(w: World, id: number, expired?: true): World {
  const o = order(w, id);
  return o?.status === 'pending' ? put(w, mail({ ...o, status: 'cancelled', expired, decides: undefined }, 'cancelled', w.now)) : w;
}
export function refund(w: World, id: number): World {
  const o = order(w, id);
  return o?.status === 'completed' && !o.lines.some((l) => l.usedAt) ? put(w, mail({ ...o, status: 'refunded' }, 'refunded', w.now)) : w;
}

/** Time passes. Orders that ran out let their seats go, and other buyers come, choose and decide. */
export function tick(w: World, seconds = 1): World {
  let n: World = { ...w, now: w.now + seconds * 1000 };
  for (const o of n.orders) if (o.status === 'pending') {
    if (o.until <= n.now) n = cancel(n, o.id, true);
    else if (o.decides && o.decides <= n.now) { let r: number; [r, n] = roll(n); n = r < 0.7 ? pay(n, o.id, r < 0.5 ? 'stripe' : 'paypal') : cancel(n, o.id); }
  }
  const [r, once] = roll(n), [q, both] = roll(once); n = both;
  // While nobody looks at a night, the others buy a little here and there, so the office has orders to watch.
  const s = by(n.sessions, n.watched) ?? n.sessions[Math.floor(q * n.sessions.length)];
  if (s && r < (n.watched ? 0.35 : 0.15) * seconds && saleOf(n, s) === 'open' && free(n, s) > room(n, s) * 0.3) {
    let a: number, b: number, c: number; [a, n] = roll(n); [b, n] = roll(n); [c, n] = roll(n);
    const open = selling(n, s).filter((x) => left(n, s, x) > 0), x = open[Math.floor(a * open.length)] ?? open[0], seats = seatsOf(x), used = taken(n, s.id).seats;
    const at = seats.findIndex((id, i) => i >= Math.floor(b * seats.length) && !used.has(id)), pair = at >= 0 && c > 0.4 && (at + 1) % x.cols !== 0 && !used.has(seats[at + 1]);
    if (x.kind === 'standing' || at >= 0) n = place(n, s.id, PEOPLE[Math.floor(c * PEOPLE.length)], (x.kind === 'standing' ? [undefined] : seats.slice(at, at + (pair ? 2 : 1))).map((seat) => ({ section: x.id, seat, price: s.prices[x.id] })), { decides: n.now + (8 + Math.floor(b * 14)) * 1000 });
  }
  return n;
}
/** The demo's own clock: go to the evening, to stand at its door. */
export const jump = (w: World, to: number): World => (to > w.now ? tick(w, Math.round((to - w.now) / 1000)) : w);

/* ── The door ── */
/** One question to the server: read the code, check it, mark it. A refusal always says why. */
export function scan(w: World, at: number, text: string): World {
  const s = session(w, at), code = text.trim().toUpperCase(), parts = /^([A-Z2-9]{6})-(\d{1,2})$/.exec(code), o = parts ? w.orders.find((x) => x.pnr === parts[1]) : undefined, i = parts ? +parts[2] - 1 : -1, line = o?.lines[i];
  const theirs = o && session(w, o.session);
  const reason: Reason | undefined = !parts ? 'payload' : !o || !line ? 'unknown' : o.status !== 'completed' ? o.status : theirs!.venue !== s.venue ? 'venue' : o.session !== at ? 'night' : line.usedAt ? 'used' : w.now < s.at - w.settings.early * MIN ? 'early' : undefined;
  const entry: Scan = { id: w.scans.length + 1, at: w.now, session: at, text: code || text, ok: !reason, reason, when: reason === 'used' ? line!.usedAt : reason === 'early' ? s.at - w.settings.early * MIN : reason === 'night' ? theirs!.at : undefined, ...(line && !['venue', 'unknown'].includes(reason ?? '') ? { who: o!.buyer, place: [section(w, theirs!, line.section)?.name, line.seat && placeOf(line.seat)].filter(Boolean).join(', ') } : {}) };
  const next = { ...w, scans: [entry, ...w.scans].slice(0, 60) };
  return reason ? next : put(next, { ...o!, lines: o!.lines.map((l, k) => (k === i ? { ...l, usedAt: w.now } : l)) });
}
export const inside = (w: World, id: number) => w.orders.reduce((n, o) => n + (o.session === id ? o.lines.filter((l) => l.usedAt).length : 0), 0);

/* ── The office ── */
const swap = <T extends { id: string | number }>(list: T[], one: T) => (list.some((x) => x.id === one.id) ? list.map((x) => (x.id === one.id ? one : x)) : [one, ...list]);
const fresh = (list: { id: string }[], name: string) => { const base = slug(name) || 'item'; let id = base, n = 2; while (list.some((x) => x.id === id)) id = `${base}-${n++}`; return id; };
export const saveEvent = (w: World, e: Omit<Event, 'id' | 'hue'> & { id?: string }): World => ({ ...w, events: swap(w.events, { hue: (w.events.length * 67) % 360, ...by(w.events, e.id), ...e, id: e.id ?? fresh(w.events, e.name) }) });
export const removeEvent = (w: World, id: string): World => (w.sessions.some((s) => s.event === id) ? w : { ...w, events: w.events.filter((e) => e.id !== id) });
/** The hour is the hall's own: 20:30 there is 20:30 on the ticket, whatever the clock of whoever types it. */
export function addSession(w: World, s: { event: string; venue: string; date: string; time: string; prices: Record<string, number> }): World {
  const zone = city(w, venue(w, s.venue).city).zone, [hour, minute] = s.time.split(':').map(Number);
  return { ...w, sessions: [...w.sessions, { id: Math.max(0, ...w.sessions.map((x) => x.id)) + 1, event: s.event, venue: s.venue, at: local(zone, Date.parse(`${s.date}T12:00:00Z`), 0, hour, minute), opens: w.now, paused: false, prices: s.prices }] };
}
export const pause = (w: World, id: number, paused: boolean): World => ({ ...w, sessions: w.sessions.map((s) => (s.id === id ? { ...s, paused } : s)) });
export const setPrice = (w: World, id: number, x: string, price: number): World => ({ ...w, sessions: w.sessions.map((s) => (s.id === id ? { ...s, prices: { ...s.prices, [x]: price } } : s)) });

/** Places of a section that a buyer has or holds on a night still to come. */
const busy = (w: World, v: string, x: string) => { const at = new Set(w.sessions.filter((s) => s.venue === v && s.at > w.now).map((s) => s.id)); return w.orders.filter((o) => at.has(o.session) && (o.status === 'completed' || o.status === 'pending')).flatMap((o) => o.lines.filter((l) => l.section === x)); };
export type Refusal = 'sold';
/** A section may move and turn at any time; a sold seat may not disappear under its buyer. */
export function saveSection(w: World, v: string, x: Section): World | Refusal {
  const old = venue(w, v), was = by(old.sections, x.id), keep = new Set(seatsOf(x)), sold = was ? busy(w, v, x.id) : [];
  if (sold.length && (x.kind !== was!.kind || (x.kind === 'seats' ? sold.some((l) => !keep.has(l.seat!)) : x.capacity < Math.max(...w.sessions.filter((s) => s.venue === v).map((s) => taken(w, s.id).count.get(x.id) ?? 0))))) return 'sold';
  return { ...w, venues: swap(w.venues, { ...old, sections: was ? old.sections.map((y) => (y.id === x.id ? x : y)) : [...old.sections, x] }) };
}
export function removeSection(w: World, v: string, x: string): World | Refusal {
  const old = venue(w, v), was = by(old.sections, x);
  if (!was) return w;
  return busy(w, v, x).length ? 'sold' : { ...w, venues: swap(w.venues, { ...old, sections: old.sections.filter((y) => y.id !== x), loose: holds(was) && was.kind === 'seats' ? [...old.loose, { section: x, seats: holds(was) }] : old.loose }) };
}
export const newSection = (w: World, v: string, name: string): Section => ({ id: fresh(venue(w, v).sections, name), name, kind: 'seats', x: 170, y: 170, w: 120, h: 80, turn: 0, form: 'box', rows: 4, cols: 6, capacity: 100 });

export type Finding = { id: string; kind: 'ghost' | 'loose' | 'price'; venue: string; what: string; count?: number; session?: number };
/** What a relational database lets happen and a buyer would stumble over: sections with no seat, seats with no section, a night with a section without a price. */
export const check = (w: World): Finding[] => [
  ...w.venues.flatMap((v) => v.sections.filter((x) => !holds(x)).map((x): Finding => ({ id: `ghost-${v.id}-${x.id}`, kind: 'ghost', venue: v.id, what: x.name }))),
  ...w.venues.flatMap((v) => v.loose.map((x): Finding => ({ id: `loose-${v.id}-${x.section}`, kind: 'loose', venue: v.id, what: x.section, count: x.seats }))),
  ...w.sessions.filter((s) => s.at > w.now).flatMap((s) => venue(w, s.venue).sections.filter((x) => holds(x) && !x.off && s.prices[x.id] === undefined).map((x): Finding => ({ id: `price-${s.id}-${x.id}`, kind: 'price', venue: s.venue, what: x.name, session: s.id }))),
];
export function repair(w: World, f: Finding): World {
  if (f.kind === 'price') return w;
  return { ...w, venues: w.venues.map((v) => (v.id !== f.venue ? v : f.kind === 'ghost' ? { ...v, sections: v.sections.filter((x) => `ghost-${v.id}-${x.id}` !== f.id) } : { ...v, loose: v.loose.filter((x) => `loose-${v.id}-${x.section}` !== f.id) })) };
}

export const addPerson = (w: World, name: string, at: string, role: Role): World => ({ ...w, staff: [...w.staff, { id: Math.max(0, ...w.staff.map((p) => p.id)) + 1, name, at, role }] });
/** A hall or an artist is never left without an owner. */
export const removePerson = (w: World, id: number): World => { const p = by(w.staff, id); return !p || (p.role === 'owner' && w.staff.filter((x) => x.at === p.at && x.role === 'owner').length < 2) ? w : { ...w, staff: w.staff.filter((x) => x.id !== id) }; };
export const savePost = (w: World, p: Pick<Post, 'title' | 'text' | 'category' | 'draft'> & { id?: string }): World => ({ ...w, posts: swap(w.posts, { hue: (w.posts.length * 83) % 360, at: w.now, ...by(w.posts, p.id), ...p, id: p.id ?? fresh(w.posts, p.title) }) });
export const removePost = (w: World, id: string): World => ({ ...w, posts: w.posts.filter((p) => p.id !== id) });
export const sendLetter = (w: World, subject: string): World => ({ ...w, letters: [{ id: w.letters.length + 1, subject, at: w.now, sent: w.readers }, ...w.letters] });
export const subscribe = (w: World): World => ({ ...w, readers: w.readers + 1 });

/* ── The plan of a hall: the drawing the office edits is the one the buyer chooses on ── */
export const PLAN = { viewBox: '0 0 460 390', w: 460, h: 390, stage: { points: '135,12 325,12 325,54 135,54', x: 230, y: 33 } };
export function outline(s: Section): [number, number][] {
  const cx = s.x + s.w / 2, cy = s.y + s.h / 2, a = (s.turn * Math.PI) / 180, inset = s.w * 0.07;
  const raw: [number, number][] = s.form === 'round' ? Array.from({ length: 32 }, (_, i) => [cx + (Math.cos((i / 16) * Math.PI) * s.w) / 2, cy + (Math.sin((i / 16) * Math.PI) * s.h) / 2]) : s.form === 'fan' ? [[s.x + inset, s.y], [s.x + s.w - inset, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]] : [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]];
  return raw.map(([x, y]) => [Math.round(cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a)), Math.round(cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a))]);
}
export const pointsOf = (s: Section) => outline(s).map((p) => p.join(',')).join(' ');
export const shapesOf = (w: World, s: Session): SectionMapShape[] => selling(w, s).map((x) => ({ sectionId: x.id, points: pointsOf(x), labelX: Math.round(x.x + x.w / 2), labelY: Math.round(x.y + x.h / 2) }));
/** The night as the seat map wants it; a seat of the visitor's own order counts as free there, so it can be given back. */
export function treeOf(w: World, s: Session): SectionNode[] {
  const used = taken(w, s.id).seats, own = new Set(basket(w)?.lines.map((l) => l.seat)), open = selling(w, s);
  const nodes = buildSectionTree(
    open.map((x, i) => ({ sectionId: x.id, venueId: s.venue, name: x.name, sortOrder: i })),
    open.flatMap((x) => (x.kind === 'seats' ? seatsOf(x).map((id) => ({ status: (own.has(id) ? 'AVAILABLE' : (used.get(id) ?? 'AVAILABLE')) as SeatStatus, seat: { seatId: id, sectionId: x.id, row: placeOf(id)[0], number: placeOf(id).slice(1), companionSeat: false, accessible: x.id === 'stalls' && /H[19]$/.test(id) } })) : [])),
    open.map((x) => ({ eventSectionPricingId: x.id, eventId: s.event, sectionId: x.id, name: x.name, price: s.prices[x.id] / 100, currency: w.currency, soldCount: 0, active: true })),
  );
  return nodes.map((n, i) => (open[i].kind === 'standing' ? { ...n, standing: { left: left(w, s, open[i]), total: open[i].capacity } } : n));
}
