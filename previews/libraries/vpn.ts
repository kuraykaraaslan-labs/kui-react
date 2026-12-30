// A pretend control plane of a VPN: who knocks, what is decided step by step, what everyone may reach, and a sealed record of it all. No screen
// and no clock of its own: tick() is one second. Acted out from its written rules; none of the product's code is in here. Addresses are from the
// ranges kept for examples (RFC 5737) and private ones.
export type Group = 'office' | 'workshop' | 'guests';
export type Who = 'mira' | 'jonas' | 'ada' | 'lena' | 'tomas' | 'ruben' | 'sam' | 'lost';
export type City = 'porto' | 'berlin' | 'vienna' | 'oslo' | 'prague' | 'lisbon' | 'singapore';
export type Step = 'ask' | 'quota' | 'address' | 'routes' | 'place';
export type Mark = 'ok' | 'warn' | 'no';
/** What a step found: a word the page has a sentence for, and its numbers. */
export type Found = { mark: Mark; why: string; n?: number; text?: string };
export type Knock = { id: number; who: Who; city: City; done: Partial<Record<Step, Found>>; wait: number; end: 'in' | 'slow' | 'out' | null };
export type Session = { who: Who; cid: number; city: City; since: number; rate: number; slow: boolean };
export type Line = { id: string; ts: number; severity: 'debug' | 'info' | 'warn' | 'error'; message: string; source: string };
export type World = {
  now: number; start: number; next: number; sessions: Session[]; leases: Partial<Record<Who, string>>; seen: Partial<Record<Who, { city: City; at: number }>>;
  used: Record<Who, number>; big: Who | null; blocked: Partial<Record<Who, number>>; known: Who[]; service: boolean; walls: Record<string, boolean>; changes: number;
  waiting: { who: Who; city: City }[]; knock: Knock | null; log: Line[];
};

export const STEPS: readonly Step[] = ['ask', 'quota', 'address', 'routes', 'place'];
export const GROUPS: readonly Group[] = ['office', 'workshop', 'guests'];
export const PEOPLE: Record<Who, { group: Group; home: City; limit: number; withdrawn?: true }> = {
  mira: { group: 'office', home: 'porto', limit: 60 }, jonas: { group: 'office', home: 'berlin', limit: 60 }, ada: { group: 'office', home: 'vienna', limit: 60 },
  lena: { group: 'workshop', home: 'oslo', limit: 40 }, tomas: { group: 'workshop', home: 'prague', limit: 40 }, ruben: { group: 'workshop', home: 'lisbon', limit: 40 },
  sam: { group: 'guests', home: 'lisbon', limit: 5 }, lost: { group: 'office', home: 'berlin', limit: 60, withdrawn: true },
};
const PLACES: Record<City, { at: [number, number]; ip: string }> = {
  porto: { at: [41.15, -8.61], ip: '192.0.2.14' }, berlin: { at: [52.52, 13.4], ip: '192.0.2.52' }, vienna: { at: [48.21, 16.37], ip: '198.51.100.8' }, oslo: { at: [59.91, 10.75], ip: '198.51.100.61' },
  prague: { at: [50.08, 14.44], ip: '198.51.100.90' }, lisbon: { at: [38.72, -9.14], ip: '203.0.113.7' }, singapore: { at: [1.35, 103.82], ip: '203.0.113.204' },
};
/** Nobody moves faster than an airliner, and places this close are the same place. */
export const FASTEST = 800, NEAR = 100;
/** Seconds a certificate stays out after it was thrown out, and Mbit/s for someone whose data is used up. */
export const OUT_FOR = 300, SLOW = 1;
/** Ticks one step stays on the screen. The real ones take no time worth showing. */
const SHOWN = 5;
const NET: Record<Group, number> = { office: 1, workshop: 2, guests: 3 };
export const subnet = (g: Group) => `10.20.${NET[g]}.0/24`;

export const pair = (a: Group, b: Group) => [a, b].sort((x, y) => NET[x] - NET[y]).join('-');
export const PAIRS = GROUPS.flatMap((a, i) => GROUPS.slice(i).map((b) => [a, b] as const));
export const groupsOf = (w: World, g: Group) => GROUPS.filter((o) => w.walls[pair(g, o)]);
/** The people someone reaches now: both online, and their groups may talk. */
export const reached = (w: World, who: Who) => (online(w, who) ? w.sessions.map((s) => s.who).filter((o) => o !== who && w.walls[pair(PEOPLE[who].group, PEOPLE[o].group)]) : []);
export const online = (w: World, who: Who) => w.sessions.find((s) => s.who === who);

export function kilometres(a: City, b: City): number {
  const r = Math.PI / 180, [p, q] = [PLACES[a].at, PLACES[b].at], h = Math.sin(((q[0] - p[0]) * r) / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin(((q[1] - p[1]) * r) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}

const write = (w: World, source: string, severity: Line['severity'], ...messages: string[]): World => ({ ...w, log: [...w.log, ...messages.map((message, i) => ({ id: `${w.now}-${w.log.length + i}`, ts: w.now, severity, message, source }))].slice(-200) });

export function start(at: number): World {
  const on: Who[] = ['jonas', 'ada', 'lena', 'tomas', 'sam'], ago: Partial<Record<Who, number>> = { jonas: 40, ada: 190, lena: 75, tomas: 260, sam: 12 };
  return {
    now: at, start: at, next: 12, service: true, changes: 0, big: null, blocked: {}, waiting: [], knock: null, log: [], known: [...on, 'mira'],
    sessions: on.map((who, i) => ({ who, cid: 7 + i, city: PEOPLE[who].home, since: at - ago[who]! * 60e3, rate: 1, slow: false })),
    leases: { mira: '10.20.1.14', jonas: '10.20.1.22', ada: '10.20.1.9', lena: '10.20.2.31', tomas: '10.20.2.17', sam: '10.20.3.5' },
    seen: { ...Object.fromEntries(on.map((who) => [who, { city: PEOPLE[who].home, at: at - ago[who]! * 60e3 }])), mira: { city: 'porto', at: at - 15 * 3600e3 } },
    used: { mira: 12.4, jonas: 21.7, ada: 8.9, lena: 38.9, tomas: 15.2, ruben: 0, sam: 1.1, lost: 0 },
    walls: { 'office-office': true, 'office-workshop': true, 'office-guests': false, 'workshop-workshop': true, 'workshop-guests': false, 'guests-guests': false },
  };
}

/** Someone is at the door. One is let in or turned away at a time; the others wait. */
export function knock(w: World, who: Who, city: City = PEOPLE[who].home): World {
  if (w.waiting.some((x) => x.who === who && x.city === city)) return w;
  const next = { ...w, waiting: [...w.waiting, { who, city }] };
  return next.knock && !next.knock.end ? next : open(next);
}
function open(w: World): World {
  const [first, ...waiting] = w.waiting;
  if (!first) return w;
  return write({ ...w, waiting, next: w.next + 1, knock: { id: w.next, ...first, done: {}, wait: SHOWN, end: null } }, 'openvpn', 'info', `>CLIENT:CONNECT,${w.next},1`, `>CLIENT:ENV,common_name=${first.who}`, `>CLIENT:ENV,trusted_ip=${PLACES[first.city].ip}`);
}
/** The first free address of the group, looked for from a place that belongs to the name, so it is the same on every try. */
function fresh(w: World, who: Who): string {
  const taken = new Set(Object.values(w.leases)), from = [...who].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 200, 7);
  for (let i = 0; i < 200; i++) { const ip = `10.20.${NET[PEOPLE[who].group]}.${10 + ((from + i) % 200)}`; if (!taken.has(ip)) return ip; }
  throw new Error('no address left');
}

function find(w: World, k: Knock, step: Step): Found {
  const p = PEOPLE[k.who];
  if (step === 'ask') {
    const until = w.blocked[k.who] ?? 0;
    if (until > w.now) return { mark: 'no', why: 'blocked', n: Math.ceil((until - w.now) / 60e3) };
    if (!w.service) return w.known.includes(k.who) ? { mark: 'warn', why: 'memory' } : { mark: 'no', why: 'silent' };
    return p.withdrawn ? { mark: 'no', why: 'withdrawn' } : { mark: 'ok', why: 'yes' };
  }
  if (step === 'quota') { const left = p.limit - w.used[k.who]; return left > 0 ? { mark: 'ok', why: 'left', n: left } : { mark: 'warn', why: 'empty', n: SLOW }; }
  if (step === 'address') return w.leases[k.who] ? { mark: 'ok', why: 'same', text: w.leases[k.who] } : { mark: 'ok', why: 'fresh', text: fresh(w, k.who) };
  if (step === 'routes') return { mark: 'ok', why: 'routes', text: groupsOf(w, p.group).join(' ') };
  const last = w.seen[k.who];
  if (!last) return { mark: 'ok', why: 'first' };
  const km = kilometres(last.city, k.city), hours = (w.now - last.at) / 3600e3;
  if (km < NEAR) return { mark: 'ok', why: 'near' };
  return km / hours > FASTEST ? { mark: 'no', why: 'travel', n: km, text: String(Math.round(hours * 60)) } : { mark: 'ok', why: 'possible', n: km };
}

const REASON: Record<string, string> = { blocked: 'thrown out a moment ago', silent: 'nobody to ask', withdrawn: 'certificate withdrawn' };

function decide(w: World, k: Knock): World {
  const step = STEPS.find((s) => !k.done[s])!, found = find(w, k, step), last = step === 'place', slow = k.done.quota?.why === 'empty';
  const it: Knock = { ...k, wait: SHOWN, done: { ...k.done, [step]: found }, end: found.mark === 'no' ? 'out' : last ? (slow ? 'slow' : 'in') : null };
  let next: World = { ...w, knock: it };
  if (step === 'ask' && found.mark === 'no') return write(next, 'control', 'warn', `client-deny ${k.id} 1 "${REASON[found.why]}"`);
  if (step === 'ask' && w.service) next = { ...next, known: [...new Set([...w.known, k.who])] };
  if (step === 'address') next = { ...next, leases: { ...w.leases, [k.who]: found.text } };
  // The answer goes out here. Where the person is can only be weighed with a tunnel, so that comes after, and may close it again.
  if (step === 'routes') {
    next = write({ ...next, sessions: [...w.sessions.filter((s) => s.who !== k.who), { who: k.who, cid: k.id, city: k.city, since: w.now, rate: 1, slow }] }, 'control', 'info',
      `client-auth ${k.id} 1`, `ifconfig-push ${w.leases[k.who]} 255.255.0.0`, ...groupsOf(w, PEOPLE[k.who].group).map((g) => `push "route ${subnet(g).replace('/24', '')} 255.255.255.0"`), 'END');
  }
  if (last && found.mark === 'no') {
    return write({ ...next, sessions: next.sessions.filter((s) => s.who !== k.who), blocked: { ...w.blocked, [k.who]: w.now + OUT_FOR * 1000 }, big: w.big === k.who ? null : w.big }, 'control', 'error',
      `impossible travel: ${k.who}, ${found.n} km in ${found.text} min`, `client-kill ${k.id}`);
  }
  if (last) next = { ...next, seen: { ...w.seen, [k.who]: { city: k.city, at: w.now } } };
  return next;
}

/** One second. */
export function tick(w: World): World {
  let next: World = { ...w, now: w.now + 1000 };
  const second = Math.round((next.now - next.start) / 1000), used = { ...w.used };
  next.sessions = next.sessions.map((s, i) => {
    const wave = 1.5 + Math.sin(second / 7 + i * 2) + 0.4 * Math.sin(second / 2 + i), rate = s.slow ? SLOW : w.big === s.who ? 120 : Math.round(wave * 20) / 10;
    used[s.who] += rate / 8000;
    return { ...s, rate };
  });
  next.used = used;
  for (const s of next.sessions) {
    if (s.slow || used[s.who] < PEOPLE[s.who].limit) continue;
    next = write({ ...next, big: next.big === s.who ? null : next.big, sessions: next.sessions.map((x) => (x === s ? { ...x, slow: true, rate: SLOW } : x)) }, 'control', 'warn', `data used up: ${s.who}, ${PEOPLE[s.who].limit} GB`, `tc class change dev tun0 parent 1: classid 1:${s.cid} htb rate ${SLOW}mbit`);
  }
  // Whoever owns the certificate comes back from home as soon as the door opens again.
  for (const [who, until] of Object.entries(next.blocked) as [Who, number][]) if (until <= next.now) { next = { ...next, blocked: { ...next.blocked, [who]: undefined } }; if (!online(next, who)) next = knock(next, who); }
  const k = next.knock;
  if (k && !k.end) return k.wait > 0 ? { ...next, knock: { ...k, wait: k.wait - 1 } } : decide(next, k);
  return next.waiting.length ? (k!.wait > 0 ? { ...next, knock: { ...k!, wait: k!.wait - 1 } } : open(next)) : next;
}

/** A download that uses up what is left of someone's data. */
export function download(w: World, who: Who): World { return online(w, who) && !online(w, who)!.slow ? { ...w, big: who } : w; }
export const setService = (w: World, service: boolean): World => write({ ...w, service }, 'control', service ? 'info' : 'warn', service ? 'permission service answers again' : 'permission service does not answer, using what is remembered');
/** A wall between two groups comes or goes. Only a list in the kernel changes: every tunnel stays as it is. */
export function wall(w: World, a: Group, b: Group, may: boolean): World {
  const next = { ...w, walls: { ...w.walls, [pair(a, b)]: may }, changes: w.changes + 1 }, one = `${subnet(a)} . ${subnet(b)}`, both = a === b ? one : `${one}, ${subnet(b)} . ${subnet(a)}`;
  return write(next, 'control', 'info', `nft ${may ? 'add' : 'delete'} element inet vpn may_talk { ${both} }`);
}
/** The walls as the kernel reads them. */
export function rules(w: World): string {
  const all = PAIRS.filter(([a, b]) => w.walls[pair(a, b)]).flatMap(([a, b]) => (a === b ? [[a, a]] : [[a, b], [b, a]])) as [Group, Group][];
  const list = all.length ? `\n    elements = {\n${all.map(([a, b]) => `      ${subnet(a)} . ${subnet(b)},`).join('\n')}\n    }` : '';
  return `table inet vpn {\n  set may_talk {\n    type ipv4_addr . ipv4_addr\n    flags interval${list}\n  }\n  chain forward {\n    type filter hook forward priority filter; policy drop;\n    iifname "tun0" oifname "tun0" ip saddr . ip daddr @may_talk accept\n  }\n}`;
}

/* The record. Each day is sealed with SHA-256 over its lines and the seal of the day before; the newest seal is also kept elsewhere. */
export type Entry = { time: string; who: Who; what: 'in' | 'out' | 'denied'; city: City };
export type Trick = 'none' | 'line' | 'seal' | 'all';
export const DAYS: readonly Entry[][] = [
  [{ time: '08:02', who: 'ada', what: 'in', city: 'vienna' }, { time: '08:40', who: 'tomas', what: 'in', city: 'prague' }, { time: '17:31', who: 'ada', what: 'out', city: 'vienna' }],
  [{ time: '07:55', who: 'jonas', what: 'in', city: 'berlin' }, { time: '11:14', who: 'sam', what: 'in', city: 'lisbon' }, { time: '18:06', who: 'jonas', what: 'out', city: 'berlin' }],
  [{ time: '08:11', who: 'mira', what: 'in', city: 'porto' }, { time: '23:47', who: 'tomas', what: 'in', city: 'prague' }, { time: '23:58', who: 'tomas', what: 'out', city: 'prague' }],
  [{ time: '08:20', who: 'lena', what: 'in', city: 'oslo' }, { time: '09:03', who: 'lost', what: 'denied', city: 'berlin' }, { time: '16:45', who: 'lena', what: 'out', city: 'oslo' }],
  [{ time: '07:49', who: 'ada', what: 'in', city: 'vienna' }, { time: '08:15', who: 'mira', what: 'in', city: 'porto' }, { time: '17:20', who: 'mira', what: 'out', city: 'porto' }],
];
/** The line somebody would like to be different: a visit shortly before midnight. */
export const CHANGED = { day: 2, line: 1, time: '09:47' };
export async function seal(before: string, day: readonly Entry[]): Promise<string> {
  const text = [before, ...day.map((e) => `${e.time} ${e.who} ${e.what} ${e.city}`)].join('\n'), sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function chain(days: readonly Entry[][]): Promise<string[]> { const out: string[] = []; for (const day of days) out.push(await seal(out.at(-1) ?? '', day)); return out; }
export type Archive = { days: Entry[][]; seals: string[]; elsewhere: string };
/** The archive after somebody has been at it: a line changed, its day sealed again as well, or every day after it too. */
export async function archive(trick: Trick): Promise<Archive> {
  const real = await chain(DAYS), elsewhere = real.at(-1)!;
  if (trick === 'none') return { days: DAYS.map((d) => [...d]), seals: real, elsewhere };
  const days = DAYS.map((d, i) => d.map((e, j) => (i === CHANGED.day && j === CHANGED.line ? { ...e, time: CHANGED.time } : e)));
  if (trick === 'all') return { days, seals: await chain(days), elsewhere };
  return { days, elsewhere, seals: trick === 'line' ? real : await Promise.all(real.map((s, i) => (i === CHANGED.day ? seal(real[i - 1], days[i]) : s))) };
}
/** Counts again: which days fit their seal, and whether the newest seal is the one kept elsewhere. */
export async function check(a: Archive): Promise<{ days: boolean[]; elsewhere: boolean }> {
  return { days: await Promise.all(a.days.map(async (d, i) => (await seal(a.seals[i - 1] ?? '', d)) === a.seals[i])), elsewhere: a.seals.at(-1) === a.elsewhere };
}
