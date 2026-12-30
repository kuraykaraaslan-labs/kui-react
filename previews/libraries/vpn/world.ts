// A pretend VPN service for many companies: each has its own subnets, DHCP, gateways, sites, people, devices and rules, and nobody sees another's.
// Pure: every action takes the world and gives the next one; tick() is one second. Acted out from the real product's behaviour, none of its code
// is in here. Companies and people are made up; public addresses are from the ranges kept for examples (RFC 5737).
import { block, has, inside, ip, mac, mask, nextFree, overlaps, show, size, sure, usable, write, type Block } from './net';

export const CITIES = {
  amsterdam: [52.37, 4.9], berlin: [52.52, 13.4], lisbon: [38.72, -9.14], madrid: [40.42, -3.7], milan: [45.46, 9.19], oslo: [59.91, 10.75],
  porto: [41.15, -8.61], prague: [50.08, 14.44], vienna: [48.21, 16.37], warsaw: [52.23, 21.01], singapore: [1.35, 103.82],
} as const satisfies Record<string, readonly [number, number]>;
export type City = keyof typeof CITIES;
export const CITY_LIST = Object.keys(CITIES) as City[];
/** Where a gateway can stand. */
export const REGIONS: readonly City[] = ['amsterdam', 'berlin', 'lisbon', 'madrid', 'milan', 'vienna', 'warsaw', 'singapore'];

export type Reservation = { mac: string; ip: string; name: string };
export type Dhcp = { on: boolean; from: string; to: string; lease: number; router: string; dns: string[]; domain: string; ntp: string; reservations: Reservation[] };
export type Subnet = { id: string; name: string; cidr: string; dhcp: Dhcp };
/** A machine that asked for an address over the bridge. Devices with a tunnel keep theirs themselves. */
export type Lease = { subnet: string; ip: string; mac: string; name: string; until: number };
export type GatewayState = 'up' | 'draining' | 'down';
export type Gateway = { id: string; name: string; city: City; proto: 'udp' | 'tcp'; port: number; address: string; max: number; state: GatewayState };
/** An office network behind a connector. `seen` is the range the others reach it by: another one when its own is taken. */
export type Site = { id: string; name: string; city: City; lan: string; seen: string; up: boolean };
export type Group = { id: string; name: string; subnet: string; quota: number; full: boolean };
export type User = { id: string; name: string; group: string; role: 'owner' | 'admin' | 'member'; on: boolean };
export type Os = 'windows' | 'macos' | 'linux' | 'ios' | 'android';
export type Session = { gateway: string; city: City; from: string; since: number; rx: number; tx: number; rate: number; slow: boolean };
export type Device = { id: string; name: string; user: string; os: Os; ip: string | null; used: number; serial: string; until: number; revoked: boolean; session: Session | null; last: { city: City; at: number } | null; out: number };
export type Service = 'any' | 'web' | 'ssh' | 'rdp' | 'db' | 'print';
export const PORTS: Record<Service, string> = { any: '*', web: 'tcp 80, 443', ssh: 'tcp 22', rdp: 'tcp 3389', db: 'tcp 5432', print: 'tcp 9100' };
export const SERVICES = Object.keys(PORTS) as Service[];
/** `any`, `group:<id>`, `site:<id>` or `internet`. */
export type Target = string;
export type Rule = { id: string; from: Target; to: Target; service: Service; allow: boolean; on: boolean };
export type Dns = { servers: string[]; zones: { domain: string; server: string }[]; records: { name: string; ip: string }[]; block: boolean };
export type Settings = { mfa: boolean; travel: boolean; rekey: number; mtu: number; keep: number };
export type Step = 'ask' | 'quota' | 'gateway' | 'address' | 'routes' | 'place';
export const STEPS: readonly Step[] = ['ask', 'quota', 'gateway', 'address', 'routes', 'place'];
export type Found = { step: Step; mark: 'ok' | 'warn' | 'no'; why: string; a?: string; n?: number; city?: City };
export type Decision = { id: string; at: number; device: string; city: City; steps: Found[]; end: 'in' | 'slow' | 'out' };
export type Severity = 'info' | 'warning' | 'critical';
export type Entry = { id: string; at: number; by: 'you' | 'system'; kind: Kind; a?: string; b?: string; n?: number };
export type Alert = Entry & { severity: Severity; open: boolean };
export type Kind = 'gatewayAdded' | 'gatewayRemoved' | 'gatewayUp' | 'gatewayDraining' | 'gatewayDown' | 'moved' | 'dropped' | 'subnetAdded' | 'subnetRemoved' | 'dhcpSaved' | 'reserved' | 'unreserved' | 'leased' | 'full' | 'refused' | 'siteAdded' | 'siteRemoved' | 'siteUp' | 'siteDown'
  | 'deviceAdded' | 'revoked' | 'renewed' | 'kicked' | 'connected' | 'denied' | 'travel' | 'quota' | 'topup' | 'certSoon' | 'ruleAdded' | 'ruleRemoved' | 'ruleSwitched' | 'ruleMoved' | 'userAdded' | 'userOn' | 'userOff' | 'groupAdded' | 'groupSaved' | 'dnsSaved' | 'settingsSaved' | 'tenantAdded' | 'suspended' | 'resumed';
export type Plan = 'team' | 'business' | 'enterprise';
export const PLANS: Record<Plan, { devices: number; prefix: number }> = { team: { devices: 10, prefix: 23 }, business: { devices: 50, prefix: 21 }, enterprise: { devices: 500, prefix: 20 } };
export type Tenant = {
  id: string; name: string; plan: Plan; on: boolean; block: string; subnets: Subnet[]; leases: Lease[]; gateways: Gateway[]; sites: Site[]; groups: Group[]; users: User[]; devices: Device[]; rules: Rule[];
  dns: Dns; settings: Settings; refused: Record<string, number>; decisions: Decision[]; alerts: Alert[]; log: Entry[]; traffic: { at: number; down: number; up: number }[];
};
export type World = { now: number; start: number; seq: number; tenants: Tenant[] };

/** The provider's own range (RFC 6598); every company gets a block of it that is nobody else's. */
export const POOL = '100.64.0.0/10';
/** Where a second office with the same addresses is shown to the others. */
export const STAND_IN = '10.200.0.0/16';
/** Nobody moves faster than an airliner (km/h); places this close (km) are the same place; seconds out after a trip nobody can make; Mbit/s once the data is used up; seconds a machine stays refused. */
export const FASTEST = 800, NEAR = 100, OUT_FOR = 300, SLOW = 1, REFUSED_FOR = 600;
const DAY = 86400e3;

export const tenant = (w: World, id: string) => w.tenants.find((t) => t.id === id)!;
export const online = (t: Tenant) => t.devices.filter((d): d is Device & { session: Session } => !!d.session);
export const on = (t: Tenant, gateway: string) => online(t).filter((d) => d.session.gateway === gateway).length;
export const userOf = (t: Tenant, d: Device) => t.users.find((u) => u.id === d.user)!;
export const groupOf = (t: Tenant, d: Device) => t.groups.find((g) => g.id === userOf(t, d).group)!;
export const nameOf = (t: Tenant, target: Target): string | null => { const [kind, id] = target.split(':'); return (kind === 'group' ? t.groups : kind === 'site' ? t.sites : []).find((x) => x.id === id)?.name ?? null; };
export function kilometres(a: City, b: City): number {
  const r = Math.PI / 180, p = CITIES[a], q = CITIES[b], h = Math.sin(((q[0] - p[0]) * r) / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin(((q[1] - p[1]) * r) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
/** The nearest gateway that takes new connections and has room. */
export const nearest = (t: Tenant, city: City): Gateway | undefined => t.gateways.filter((g) => g.state === 'up' && on(t, g.id) < g.max).sort((a, b) => kilometres(a.city, city) - kilometres(b.city, city))[0];

const edit = (w: World, id: string, change: (t: Tenant) => Tenant): World => ({ ...w, seq: w.seq + 1, tenants: w.tenants.map((t) => (t.id === id ? change(t) : t)) });
type Said = { a?: string; b?: string; n?: number; by?: Entry['by']; alert?: Severity };
function note(w: World, t: Tenant, kind: Kind, { alert, by = 'you', ...rest }: Said = {}): Tenant {
  const entry: Entry = { id: `${w.now}-${w.seq}-${t.log.length}-${kind}`, at: w.now, by, kind, ...rest };
  return { ...t, log: [entry, ...t.log].slice(0, 300), alerts: alert ? [{ ...entry, severity: alert, open: true }, ...t.alerts].slice(0, 60) : t.alerts };
}
const id = (w: World, kind: string) => `${kind}${w.seq}`;
const swap = <T extends { id: string }>(list: T[], one: string, change: (x: T) => T) => list.map((x) => (x.id === one ? change(x) : x));

/* Subnets */
export type Wrong = 'name' | 'used' | 'block' | 'outside' | 'overlap' | 'small' | 'ip' | 'range' | 'mac' | 'macUsed' | 'taken' | 'port' | 'portUsed' | 'domain' | 'number' | 'none' | 'first';
export type Faults<K extends string> = Partial<Record<K, Wrong>>;
/** What stands in the way, by name: the subnet it would lie over. */
export const clash = (t: Tenant, b: Block) => t.subnets.find((s) => overlaps(sure(s.cidr), b));
const named = (name: string, all: { name: string }[]): Wrong | undefined => (!name.trim() ? 'name' : all.some((x) => x.name.toLowerCase() === name.trim().toLowerCase()) ? 'used' : undefined);
const faults = <K extends string>(all: Record<K, Wrong | undefined | false | null>) => Object.fromEntries(Object.entries(all).filter(([, v]) => v)) as Faults<K>;
export function checkSubnet(t: Tenant, name: string, cidr: string): Faults<'name' | 'cidr'> {
  const b = block(cidr);
  return faults({ name: named(name, t.subnets), cidr: !b ? 'block' : !inside(sure(t.block), b) ? 'outside' : b.prefix > 29 ? 'small' : clash(t, b) && 'overlap' });
}
export const freeSubnet = (t: Tenant, prefix: number) => { const b = nextFree(sure(t.block), prefix, t.subnets.map((s) => sure(s.cidr))); return b && write(b); };
/** Sensible options for a new subnet: the first address is the gateway's, the next few stay free for machines set by hand. */
export function options(cidr: string, domain: string): Dhcp {
  const b = sure(cidr), first = b.from + (size(b.prefix) >= 64 ? 10 : 2);
  return { on: true, from: show(first), to: show(b.to - 1), lease: 3600, router: show(b.from + 1), dns: [show(b.from + 1)], domain, ntp: '', reservations: [] };
}
export const slug = (name: string) => name.trim().toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
export const domainOf = (t: { name: string }) => `${slug(t.name).split('-')[0]}.example`;
export const addSubnet = (w: World, tid: string, name: string, cidr: string) => edit(w, tid, (t) => note(w, { ...t, subnets: [...t.subnets, { id: id(w, 's'), name: name.trim(), cidr: write(sure(cidr)), dhcp: options(cidr, domainOf(t)) }] }, 'subnetAdded', { a: name.trim(), b: cidr }));
export const usersOfSubnet = (t: Tenant, sid: string) => t.groups.filter((g) => g.subnet === sid);
export const removeSubnet = (w: World, tid: string, sid: string) => edit(w, tid, (t) => (usersOfSubnet(t, sid).length ? t : note(w, { ...t, subnets: t.subnets.filter((s) => s.id !== sid), leases: t.leases.filter((l) => l.subnet !== sid) }, 'subnetRemoved', { a: t.subnets.find((s) => s.id === sid)?.name })));

/* DHCP */
export type Use = 'name' | 'router' | 'device' | 'kept' | 'lease' | 'reserved' | 'free' | 'static' | 'end';
export type Cell = { ip: string; use: Use; name?: string; mac?: string };
/** Every address of a subnet and who has it. */
export function addresses(t: Tenant, s: Subnet): Cell[] {
  const b = sure(s.cidr), from = ip(s.dhcp.from)!, to = ip(s.dhcp.to)!;
  const devices = new Map(t.devices.filter((d) => d.ip).map((d) => [d.ip!, d])), leases = new Map(t.leases.filter((l) => l.subnet === s.id).map((l) => [l.ip, l])), kept = new Map(s.dhcp.reservations.map((r) => [r.ip, r]));
  return Array.from({ length: size(b.prefix) }, (_, i): Cell => {
    const n = b.from + i, text = show(n), d = devices.get(text), l = leases.get(text), r = kept.get(text);
    if (n === b.from) return { ip: text, use: 'name' };
    if (n === b.to) return { ip: text, use: 'end' };
    if (text === s.dhcp.router) return { ip: text, use: 'router' };
    if (d) return { ip: text, use: d.session ? 'device' : 'kept', name: d.name };
    if (l) return { ip: text, use: 'lease', name: l.name, mac: l.mac };
    if (r) return { ip: text, use: 'reserved', name: r.name, mac: r.mac };
    return { ip: text, use: n >= from && n <= to ? 'free' : 'static' };
  });
}
export function usage(t: Tenant, s: Subnet) { const all = addresses(t, s), taken = all.filter((c) => ['device', 'kept', 'lease', 'reserved'].includes(c.use)).length, free = all.filter((c) => c.use === 'free').length; return { taken, free, all: usable(sure(s.cidr)) }; }
const freeIn = (t: Tenant, s: Subnet, start = 0): string | null => { const free = addresses(t, s).filter((c) => c.use === 'free'); return free.length ? free[start % free.length].ip : null; };
/** The same name starts its search at the same place, so it gets the same address again when that is still free. */
const hash = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
export type Edit = Omit<Dhcp, 'reservations'>;
export function checkDhcp(s: Subnet, d: Edit): Faults<'from' | 'to' | 'router' | 'dns' | 'domain' | 'ntp' | 'lease'> {
  const b = sure(s.cidr), [from, to, router] = [ip(d.from), ip(d.to), ip(d.router)], good = (n: number | null) => (n === null ? 'ip' : n <= b.from || n >= b.to ? 'outside' : undefined);
  return faults({
    from: good(from), to: good(to) ?? (from !== null && to !== null && to < from ? 'range' : undefined), router: good(router) ?? (router !== null && from !== null && to !== null && router >= from && router <= to ? 'taken' : undefined),
    dns: !d.dns.length ? 'none' : d.dns.some((x) => ip(x) === null) && 'ip', domain: !!d.domain && !/^[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(d.domain) && 'domain', ntp: !!d.ntp && ip(d.ntp) === null && 'ip', lease: !(d.lease >= 60) && 'number',
  });
}
export const saveDhcp = (w: World, tid: string, sid: string, d: Edit) => edit(w, tid, (t) => note(w, { ...t, subnets: swap(t.subnets, sid, (s) => ({ ...s, dhcp: { ...d, reservations: s.dhcp.reservations } })) }, 'dhcpSaved', { a: t.subnets.find((s) => s.id === sid)?.name }));
export function checkReservation(t: Tenant, s: Subnet, r: Reservation): Faults<'name' | 'mac' | 'ip'> {
  const n = ip(r.ip), m = mac(r.mac), b = sure(s.cidr), cell = n !== null && has(b, n) ? addresses(t, s).find((c) => c.ip === show(n)) : undefined;
  return faults({ name: !r.name.trim() && 'name', mac: !m ? 'mac' : s.dhcp.reservations.some((x) => x.mac === m) && 'macUsed', ip: n === null ? 'ip' : !cell || cell.use === 'name' || cell.use === 'end' ? 'outside' : cell.use !== 'free' && cell.use !== 'static' && cell.mac !== m && 'taken' });
}
export const reserve = (w: World, tid: string, sid: string, r: Reservation) => edit(w, tid, (t) => note(w, { ...t, subnets: swap(t.subnets, sid, (s) => ({ ...s, dhcp: { ...s.dhcp, reservations: [...s.dhcp.reservations, { mac: mac(r.mac)!, ip: show(ip(r.ip)!), name: r.name.trim() }] } })) }, 'reserved', { a: r.name.trim(), b: r.ip }));
export const unreserve = (w: World, tid: string, sid: string, m: string) => edit(w, tid, (t) => note(w, { ...t, subnets: swap(t.subnets, sid, (s) => ({ ...s, dhcp: { ...s.dhcp, reservations: s.dhcp.reservations.filter((r) => r.mac !== m) } })) }, 'unreserved', { a: m }));

export type Said4 = { type: 'DISCOVER' | 'OFFER' | 'REQUEST' | 'ACK' | 'DECLINE'; from: 'machine' | 'server'; text: string };
export type Talk = { mac: string; name: string; lines: Said4[]; ip: string | null; end: 'given' | 'full' | 'off' | 'refused' | 'declined' };
/** What goes along with the address, by its number in RFC 2132. */
export const sent = (t: Tenant, s: Subnet): [number, string][] => {
  const b = sure(s.cidr), d = s.dhcp;
  return [[1, mask(b.prefix)], [3, d.router], [6, d.dns.join(', ')], ...(d.domain ? [[15, d.domain] as [number, string]] : []), ...(d.ntp ? [[42, d.ntp] as [number, string]] : []), [51, `${d.lease} s`], [54, d.router], ...(t.sites.length ? [[121, t.sites.map((x) => `${x.seen} → ${d.router}`).join(', ')] as [number, string]] : [])];
};
/** A machine is plugged in and asks for an address. `twice`: it finds the address already in use and says no. */
export function plug(w: World, tid: string, sid: string, m: string, name: string, twice = false): { world: World; talk: Talk } {
  const t = tenant(w, tid), s = t.subnets.find((x) => x.id === sid)!, ask: Said4 = { type: 'DISCOVER', from: 'machine', text: `${m} → 255.255.255.255` };
  const end = (e: Talk['end'], lines: Said4[], address: string | null, world: World) => ({ world, talk: { mac: m, name, lines, ip: address, end: e } });
  if (!s.dhcp.on) return end('off', [ask], null, w);
  if ((t.refused[m] ?? 0) > w.now) return end('refused', [ask], null, w);
  const mine = s.dhcp.reservations.find((r) => r.mac === m)?.ip ?? t.leases.find((l) => l.mac === m && l.subnet === sid)?.ip ?? freeIn(t, s, hash(m));
  if (!mine) return end('full', [ask], null, edit(w, tid, (x) => note(w, x, 'full', { a: s.name, by: 'system', alert: 'critical' })));
  const lines: Said4[] = [ask, { type: 'OFFER', from: 'server', text: mine }, { type: 'REQUEST', from: 'machine', text: mine }, { type: 'ACK', from: 'server', text: `${mine}, ${s.dhcp.lease} s` }];
  if (twice) return end('declined', [...lines, { type: 'DECLINE', from: 'machine', text: mine }], null, edit(w, tid, (x) => note(w, { ...x, leases: x.leases.filter((l) => l.mac !== m), refused: { ...x.refused, [m]: w.now + REFUSED_FOR * 1000 } }, 'refused', { a: name, b: mine, by: 'system', alert: 'warning' })));
  return end('given', lines, mine, edit(w, tid, (x) => note(w, { ...x, leases: [...x.leases.filter((l) => l.mac !== m), { subnet: sid, ip: mine, mac: m, name, until: w.now + s.dhcp.lease * 1000 }] }, 'leased', { a: name, b: mine, by: 'system' })));
}
export const release = (w: World, tid: string, m: string) => edit(w, tid, (t) => ({ ...t, leases: t.leases.filter((l) => l.mac !== m) }));

/* Gateways */
export function checkGateway(t: Tenant, name: string, port: number): Faults<'name' | 'port'> { return faults({ name: named(name, t.gateways), port: !(Number.isInteger(port) && port > 0 && port < 65536) && 'port' }); }
const publicIp = (n: number) => `${['192.0.2', '198.51.100', '203.0.113'][n % 3]}.${10 + ((n * 37) % 240)}`;
export const addGateway = (w: World, tid: string, g: Pick<Gateway, 'name' | 'city' | 'proto' | 'port' | 'max'>) => edit(w, tid, (t) => note(w, { ...t, gateways: [...t.gateways, { ...g, name: g.name.trim(), id: id(w, 'g'), address: publicIp(w.seq + 40), state: 'up' }] }, 'gatewayAdded', { a: g.name.trim() }));
/** Everyone on a gateway that goes away gets the nearest other one; who finds no room is cut off. */
function moveAway(w: World, t: Tenant, gid: string): Tenant {
  const going = online(t).filter((d) => d.session.gateway === gid), name = t.gateways.find((g) => g.id === gid)?.name;
  let next = t, moved = 0, dropped = 0;
  for (const d of going) {
    const to = nearest(next, d.session.city);
    if (to) moved++; else dropped++;
    next = { ...next, devices: swap(next.devices, d.id, (x) => ({ ...x, session: to ? { ...d.session, gateway: to.id } : null, last: { city: d.session.city, at: w.now } })) };
  }
  if (moved) next = note(w, next, 'moved', { n: moved, a: name, by: 'system' });
  return dropped ? note(w, next, 'dropped', { n: dropped, a: name, by: 'system', alert: 'critical' }) : next;
}
const GATEWAY: Record<GatewayState, Kind> = { up: 'gatewayUp', draining: 'gatewayDraining', down: 'gatewayDown' };
export const setGateway = (w: World, tid: string, gid: string, state: GatewayState) => edit(w, tid, (t) => {
  const next = note(w, { ...t, gateways: swap(t.gateways, gid, (g) => ({ ...g, state })) }, GATEWAY[state], { a: t.gateways.find((g) => g.id === gid)?.name, alert: state === 'down' ? 'warning' : undefined });
  return state === 'down' ? moveAway(w, next, gid) : next;
});
export const removeGateway = (w: World, tid: string, gid: string) => edit(w, tid, (t) => { const next = moveAway(w, { ...t, gateways: swap(t.gateways, gid, (g) => ({ ...g, state: 'down' })) }, gid); return note(w, { ...next, gateways: next.gateways.filter((g) => g.id !== gid) }, 'gatewayRemoved', { a: t.gateways.find((g) => g.id === gid)?.name }); });
export function serverConf(t: Tenant, g: Gateway): string {
  const b = sure(t.block);
  return [`# ${g.name}`, `proto ${g.proto}`, `port ${g.port}`, 'dev tun', 'topology subnet', `server ${show(b.from)} ${mask(b.prefix)} nopool`, `max-clients ${g.max}`, 'data-ciphers AES-256-GCM:CHACHA20-POLY1305', 'tls-version-min 1.3', `reneg-sec ${t.settings.rekey * 60}`, `tun-mtu ${t.settings.mtu}`, 'verify-client-cert require', 'crl-verify crl.pem', 'keepalive 10 60', 'management /run/openvpn/control.sock unix', 'management-client-auth', ...t.sites.map((s) => { const r = sure(s.seen); return `route ${show(r.from)} ${mask(r.prefix)}`; })].join('\n');
}

/* Sites */
/** The range the others use for a new office: its own, or one that stands in for it when that is taken. */
export function seenAs(t: Tenant, lan: string): string | null {
  const b = sure(lan), taken = [sure(t.block), ...t.sites.map((s) => sure(s.seen))];
  if (!taken.some((x) => overlaps(x, b))) return write(b);
  const other = nextFree(sure(STAND_IN), b.prefix, taken);
  return other && write(other);
}
export function checkSite(t: Tenant, name: string, lan: string): Faults<'name' | 'lan'> { const b = block(lan); return faults({ name: named(name, t.sites), lan: !b ? 'block' : b.prefix < 17 ? 'range' : b.prefix > 30 ? 'small' : !seenAs(t, lan) && 'overlap' }); }
export const addSite = (w: World, tid: string, s: Pick<Site, 'name' | 'city' | 'lan'>) => edit(w, tid, (t) => note(w, { ...t, sites: [...t.sites, { id: id(w, 'o'), name: s.name.trim(), city: s.city, lan: write(sure(s.lan)), seen: seenAs(t, s.lan)!, up: true }] }, 'siteAdded', { a: s.name.trim(), b: s.lan }));
export const removeSite = (w: World, tid: string, sid: string) => edit(w, tid, (t) => note(w, { ...t, sites: t.sites.filter((s) => s.id !== sid), rules: t.rules.filter((r) => r.to !== `site:${sid}`) }, 'siteRemoved', { a: t.sites.find((s) => s.id === sid)?.name }));
export const setSite = (w: World, tid: string, sid: string, up: boolean) => edit(w, tid, (t) => note(w, { ...t, sites: swap(t.sites, sid, (s) => ({ ...s, up })) }, up ? 'siteUp' : 'siteDown', { a: t.sites.find((s) => s.id === sid)?.name, alert: up ? undefined : 'critical' }));
/** The same machine by its own address and by the one the others use. */
export function through(s: Site, address: string): string | null { const n = ip(address), a = sure(s.lan), b = sure(s.seen); return n !== null && has(a, n) ? show(b.from + (n - a.from)) : n !== null && has(b, n) ? show(a.from + (n - b.from)) : null; }

/* Access rules: the first that fits decides; when none does, the answer is no. */
export function mayReach(t: Tenant, from: string, to: Target, service: Service): { allow: boolean; rule: Rule | null } {
  const rule = t.rules.find((r) => r.on && (r.from === 'any' || r.from === `group:${from}`) && (r.to === 'any' || r.to === to) && (r.service === 'any' || r.service === service)) ?? null;
  return { allow: !!rule?.allow, rule };
}
/** Reachable with at least one service. */
export const reaches = (t: Tenant, from: string, to: Target) => SERVICES.filter((s) => s !== 'any').filter((s) => mayReach(t, from, to, s).allow);
export const targets = (t: Tenant): Target[] => [...t.groups.map((g) => `group:${g.id}`), ...t.sites.map((s) => `site:${s.id}`), 'internet'];
export const addRule = (w: World, tid: string, r: Omit<Rule, 'id' | 'on'>) => edit(w, tid, (t) => note(w, { ...t, rules: [{ ...r, id: id(w, 'r'), on: true }, ...t.rules] }, 'ruleAdded'));
export const removeRule = (w: World, tid: string, rid: string) => edit(w, tid, (t) => note(w, { ...t, rules: t.rules.filter((r) => r.id !== rid) }, 'ruleRemoved'));
export const switchRule = (w: World, tid: string, rid: string, now: boolean) => edit(w, tid, (t) => note(w, { ...t, rules: swap(t.rules, rid, (r) => ({ ...r, on: now })) }, 'ruleSwitched'));
export const moveRule = (w: World, tid: string, rid: string, by: -1 | 1) => edit(w, tid, (t) => {
  const rules = [...t.rules], i = rules.findIndex((r) => r.id === rid), j = i + by;
  if (i < 0 || j < 0 || j >= rules.length) return t;
  [rules[i], rules[j]] = [rules[j], rules[i]];
  return note(w, { ...t, rules }, 'ruleMoved');
});
/** The rules as the kernel reads them. */
export function nft(t: Tenant): string {
  const range = (x: Target) => { const [kind, one] = x.split(':'); return kind === 'group' ? t.subnets.find((s) => s.id === t.groups.find((g) => g.id === one)?.subnet)?.cidr : t.sites.find((s) => s.id === one)?.seen; };
  const inner = [t.block, ...t.sites.map((s) => s.seen)].join(', ');
  const lines = t.rules.filter((r) => r.on).map((r) => ['   ', r.from !== 'any' && `ip saddr ${range(r.from)}`, r.to === 'internet' ? `ip daddr != { ${inner} }` : r.to !== 'any' && `ip daddr ${range(r.to)}`, r.service !== 'any' && `tcp dport { ${PORTS[r.service].slice(4)} }`, r.allow ? 'accept' : 'drop'].filter(Boolean).join(' '));
  return [`table inet vpn_${slug(t.name).replace(/-/g, '_')} {`, '  chain forward {', '    type filter hook forward priority filter; policy drop;', '    ct state established,related accept', ...lines, '  }', '}'].join('\n');
}

/* People and devices */
export function checkNew(name: string, all: { name: string }[]): Faults<'name'> { return faults({ name: named(name, all) }); }
export const addUser = (w: World, tid: string, u: Pick<User, 'name' | 'group' | 'role'>) => edit(w, tid, (t) => note(w, { ...t, users: [...t.users, { ...u, name: u.name.trim(), id: id(w, 'u'), on: true }] }, 'userAdded', { a: u.name.trim() }));
const cut = (w: World, d: Device): Device => (d.session ? { ...d, session: null, last: { city: d.session.city, at: w.now } } : d);
export const setUser = (w: World, tid: string, uid: string, now: boolean) => edit(w, tid, (t) => note(w, { ...t, users: swap(t.users, uid, (u) => ({ ...u, on: now })), devices: now ? t.devices : t.devices.map((d) => (d.user === uid ? cut(w, d) : d)) }, now ? 'userOn' : 'userOff', { a: t.users.find((u) => u.id === uid)?.name }));
/** Someone in another group gets an address of that group's subnet the next time. */
export const regroup = (w: World, tid: string, uid: string, group: string) => edit(w, tid, (t) => note(w, { ...t, users: swap(t.users, uid, (u) => ({ ...u, group })), devices: t.devices.map((d) => (d.user === uid ? { ...cut(w, d), ip: null } : d)) }, 'groupSaved', { a: t.groups.find((g) => g.id === group)?.name }));
export const addGroup = (w: World, tid: string, g: Omit<Group, 'id'>) => edit(w, tid, (t) => note(w, { ...t, groups: [...t.groups, { ...g, name: g.name.trim(), id: id(w, 'p') }] }, 'groupAdded', { a: g.name.trim() }));
export const saveGroup = (w: World, tid: string, gid: string, change: Partial<Pick<Group, 'quota' | 'full'>>) => edit(w, tid, (t) => note(w, { ...t, groups: swap(t.groups, gid, (g) => ({ ...g, ...change })) }, 'groupSaved', { a: t.groups.find((g) => g.id === gid)?.name }));
const serial = (n: number) => ((n * 2654435761) % 2 ** 32).toString(16).padStart(8, '0').toUpperCase().match(/../g)!.join(':');
export const roomForDevices = (t: Tenant) => PLANS[t.plan].devices - t.devices.filter((d) => !d.revoked).length;
export const addDevice = (w: World, tid: string, d: Pick<Device, 'name' | 'user' | 'os'>) => edit(w, tid, (t) => note(w, { ...t, devices: [...t.devices, { ...d, name: d.name.trim(), id: id(w, 'd'), ip: null, used: 0, serial: serial(w.seq), until: w.now + 365 * DAY, revoked: false, session: null, last: null, out: 0 }] }, 'deviceAdded', { a: d.name.trim() }));
const device = (w: World, tid: string, did: string, kind: Kind, change: (d: Device) => Device) => edit(w, tid, (t) => note(w, { ...t, devices: swap(t.devices, did, change) }, kind, { a: t.devices.find((d) => d.id === did)?.name }));
export const revoke = (w: World, tid: string, did: string) => device(w, tid, did, 'revoked', (d) => ({ ...cut(w, d), revoked: true, ip: null }));
export const renew = (w: World, tid: string, did: string) => device(w, tid, did, 'renewed', (d) => ({ ...d, serial: serial(w.seq + 7), until: w.now + 365 * DAY, revoked: false }));
export const kick = (w: World, tid: string, did: string) => device(w, tid, did, 'kicked', (d) => cut(w, d));
export const topUp = (w: World, tid: string, did: string) => device(w, tid, did, 'topup', (d) => ({ ...d, used: 0, session: d.session && { ...d.session, slow: false } }));
export function profile(t: Tenant, d: Device): string {
  const all = t.gateways.filter((g) => g.state !== 'down');
  return ['client', 'dev tun', ...all.map((g) => `remote ${slug(g.name)}.${domainOf(t)} ${g.port} ${g.proto}`), 'remote-cert-tls server', 'data-ciphers AES-256-GCM:CHACHA20-POLY1305', 'auth-nocache', ...(t.settings.mfa ? ['auth-user-pass', 'static-challenge "Code" 0'] : []), `# ${d.name}, ${d.serial}`, '<cert>…</cert>', '<key>…</key>', '<tls-crypt>…</tls-crypt>'].join('\n');
}

/** The ranges a device hears about: the offices and groups its rules open. */
export const routes = (t: Tenant, d: Device): string[] => { const g = groupOf(t, d); return targets(t).filter((x) => x !== 'internet' && reaches(t, g.id, x).length).map((x) => { const [kind, one] = x.split(':'); return kind === 'site' ? t.sites.find((s) => s.id === one)! : t.subnets.find((s) => s.id === t.groups.find((p) => p.id === one)!.subnet)!; }).map((x) => ('seen' in x ? x.seen : x.cidr)); };
/** A device knocks from a city. Everything is decided here, one question after the other; the first no ends it. */
export function connect(w: World, tid: string, did: string, city: City): World {
  const t = tenant(w, tid), d = t.devices.find((x) => x.id === did)!, u = userOf(t, d), g = groupOf(t, d), s = t.subnets.find((x) => x.id === g.subnet)!, steps: Found[] = [];
  const add = (step: Step, mark: Found['mark'], why: string, rest: Partial<Found> = {}) => { steps.push({ step, mark, why, ...rest }); return mark !== 'no'; };
  const slow = d.used >= g.quota, gate = nearest({ ...t, devices: t.devices.filter((x) => x !== d) }, city), address = d.ip ?? freeIn(t, s, hash(d.id + d.name));
  const last = d.session ? { city: d.session.city, at: w.now } : d.last, km = last ? kilometres(last.city, city) : 0, hours = last ? (w.now - last.at) / 3600e3 : 0;
  const ask = !t.on ? 'suspended' : d.revoked ? 'revoked' : d.until <= w.now ? 'expired' : !u.on ? 'off' : d.out > w.now ? 'out' : null;
  const good = (ask ? add('ask', 'no', ask, { n: Math.ceil((d.out - w.now) / 60e3) }) : add('ask', 'ok', 'yes', { a: g.name }))
    && (slow ? add('quota', 'warn', 'empty', { n: SLOW }) : add('quota', 'ok', 'left', { n: g.quota - d.used }))
    && (gate ? add('gateway', 'ok', 'near', { a: gate.name, n: kilometres(gate.city, city) }) : add('gateway', 'no', 'none'))
    && (address ? add('address', 'ok', d.ip ? 'same' : 'fresh', { a: address }) : add('address', 'no', 'full', { a: s.name }))
    && add('routes', 'ok', 'routes', { a: routes(t, d).join(', '), n: routes(t, d).length })
    && (!t.settings.travel ? add('place', 'ok', 'unwatched') : !last ? add('place', 'ok', 'first') : km < NEAR ? add('place', 'ok', 'near') : km / hours > FASTEST ? add('place', 'no', d.session ? 'twice' : 'travel', { n: km, a: String(Math.round(hours * 60)), city: last.city }) : add('place', 'ok', 'possible', { n: km }));
  const far = ['travel', 'twice'].includes(steps.at(-1)!.why), decision: Decision = { id: `${w.now}-${w.seq}`, at: w.now, device: did, city, steps, end: !good ? 'out' : slow ? 'slow' : 'in' };
  return edit(w, tid, (x) => {
    const next: Tenant = {
      ...x, decisions: [decision, ...x.decisions].slice(0, 40),
      devices: swap(x.devices, did, (y) => (good ? { ...y, ip: address, last: { city, at: w.now }, session: { gateway: gate!.id, city, from: publicIp(hash(y.id) + CITY_LIST.indexOf(city)), since: w.now, rx: 0, tx: 0, rate: 1, slow } } : far ? { ...cut(w, y), ip: address, out: w.now + OUT_FOR * 1000 } : y)),
    };
    return far ? note(w, next, 'travel', { a: d.name, n: km, by: 'system', alert: 'critical' }) : good ? note(w, next, 'connected', { a: d.name, b: gate!.name, by: 'system' }) : note(w, next, 'denied', { a: d.name, b: steps.at(-1)!.why, by: 'system' });
  });
}

/* The rest of a company's settings */
export function checkDns(t: Tenant, r: { name: string; ip: string }): Faults<'name' | 'ip'> { return faults({ name: !/^[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(r.name.trim()) ? 'domain' : t.dns.records.some((x) => x.name === r.name.trim()) && 'used', ip: ip(r.ip) === null && 'ip' }); }
export const saveDns = (w: World, tid: string, change: Partial<Dns>) => edit(w, tid, (t) => note(w, { ...t, dns: { ...t.dns, ...change } }, 'dnsSaved'));
/** Who answers for a name, and with what: an own record, the server of its zone, or the general ones. */
export function resolve(t: Tenant, name: string): { by: 'record' | 'zone' | 'blocked' | 'public'; a: string } {
  const n = name.trim().toLowerCase(), own = t.dns.records.find((r) => r.name === n || `${r.name}.${domainOf(t)}` === n), zone = t.dns.zones.filter((z) => n === z.domain || n.endsWith(`.${z.domain}`)).sort((a, b) => b.domain.length - a.domain.length)[0];
  return own ? { by: 'record', a: own.ip } : zone ? { by: 'zone', a: zone.server } : t.dns.block && /(^|\.)(ads|track|malware)\./.test(`.${n}`) ? { by: 'blocked', a: '0.0.0.0' } : { by: 'public', a: t.dns.servers[0] };
}
export const saveSettings = (w: World, tid: string, change: Partial<Settings>) => edit(w, tid, (t) => note(w, { ...t, settings: { ...t.settings, ...change } }, 'settingsSaved'));
export const closeAlert = (w: World, tid: string, aid?: string) => edit(w, tid, (t) => ({ ...t, alerts: t.alerts.map((a) => (!aid || a.id === aid ? { ...a, open: false } : a)) }));

/* The provider */
export const freeTenant = (w: World, prefix: number) => { const b = nextFree(sure(POOL), prefix, w.tenants.map((t) => sure(t.block))); return b && write(b); };
const RULES = (site?: string): Rule[] => [{ id: 'r1', from: 'any', to: 'internet', service: 'web', allow: true, on: true }, ...(site ? [{ id: 'r2', from: 'any', to: `site:${site}`, service: 'any' as const, allow: true, on: true }] : [])];
const SETTINGS: Settings = { mfa: true, travel: true, rekey: 60, mtu: 1420, keep: 365 };
const fresh = (tid: string, name: string, plan: Plan, cidr: string): Tenant => ({ id: tid, name, plan, on: true, block: cidr, subnets: [], leases: [], gateways: [], sites: [], groups: [], users: [], devices: [], rules: RULES(), dns: { servers: ['192.0.2.53', '198.51.100.53'], zones: [], records: [], block: true }, settings: SETTINGS, refused: {}, decisions: [], alerts: [], log: [], traffic: [] });
/** A new company starts with a subnet, a group, its owner and a gateway: enough to add the first device. */
export function addTenant(w: World, name: string, plan: Plan, city: City, words: { subnet: string; group: string; owner: string }): World {
  const cidr = freeTenant(w, PLANS[plan].prefix);
  if (!cidr) return w;
  const tid = id(w, 't'), t = fresh(tid, name.trim(), plan, cidr), first = write({ from: sure(cidr).from, prefix: 25 });
  const made: Tenant = { ...t, subnets: [{ id: 's1', name: words.subnet, cidr: first, dhcp: options(first, domainOf(t)) }], groups: [{ id: 'p1', name: words.group, subnet: 's1', quota: 50, full: false }], users: [{ id: 'u1', name: words.owner, group: 'p1', role: 'owner', on: true }], gateways: [{ id: 'g1', name: `${slug(name).slice(0, 12)}-1`, city, proto: 'udp', port: 1194, address: publicIp(w.seq + 90), max: 100, state: 'up' }] };
  return { ...w, seq: w.seq + 1, tenants: [...w.tenants, note(w, made, 'tenantAdded', { a: name.trim(), b: cidr })] };
}
export const setTenant = (w: World, tid: string, now: boolean) => edit(w, tid, (t) => note(w, { ...t, on: now, devices: now ? t.devices : t.devices.map((d) => cut(w, d)) }, now ? 'resumed' : 'suspended', { a: t.name }));

/** One second. */
export function tick(w: World): World {
  const next = { ...w, now: w.now + 1000 }, second = Math.round((next.now - w.start) / 1000);
  return { ...next, tenants: next.tenants.map((t) => {
    let down = 0, up = 0;
    const empty: string[] = [];
    const devices = t.devices.map((d) => {
      if (!d.session) return d;
      const limit = groupOf(t, d).quota, h = hash(d.id + d.name), rate = d.session.slow ? SLOW : Math.max(0.2, Math.round((((h % 90) / 10) * (1.2 + Math.sin(second / (5 + (h % 7)) + h) + 0.4 * Math.sin(second / 2 + h)) + 0.4) * 10) / 10), used = d.used + rate / 8000, slow = used >= limit;
      down += rate * 0.8; up += rate * 0.2;
      if (slow && !d.session.slow) empty.push(d.name);
      return { ...d, used, session: { ...d.session, rate, slow, rx: d.session.rx + rate / 10, tx: d.session.tx + rate / 40 } };
    });
    // A machine asks again after half of its time, so a lease only ends when the machine is gone.
    const leases = t.leases.map((l) => { const lease = (t.subnets.find((s) => s.id === l.subnet)?.dhcp.lease ?? 3600) * 1000; return l.until - next.now < lease / 2 ? { ...l, until: next.now + lease } : l; });
    let out: Tenant = { ...t, devices, leases, traffic: [...t.traffic, { at: next.now, down: Math.round(down * 10) / 10, up: Math.round(up * 10) / 10 }].slice(-90) };
    for (const a of empty) out = note(next, out, 'quota', { a, by: 'system', alert: 'warning' });
    return out;
  }) };
}
