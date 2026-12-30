// A pretend VPN service for many companies. People's devices and gateways are both VPN clients: each has a certificate, a tunnel and an address.
// A gateway also brings what stands behind it: routed (TUN), it announces its LAN; bridged (TAP), its machines join a subnet here and get their
// address from this DHCP server, which runs in no other case. Everyone, clients and machines behind a gateway alike, is held to the same
// firewall and website filter, can be kicked or blocked, and leaves a line in the log.
// Pure: every action takes the world and gives the next one; tick() is one second. Acted out from the real product's behaviour, none of its code
// is in here. Companies and people are made up; public addresses are from the ranges kept for examples (RFC 5737).
import { block, has, inside, ip, mac, mask, nextFree, overlaps, show, size, sure, usable, write, type Block } from './net';

export const CITIES = {
  amsterdam: [52.37, 4.9], berlin: [52.52, 13.4], lisbon: [38.72, -9.14], madrid: [40.42, -3.7], milan: [45.46, 9.19], oslo: [59.91, 10.75],
  porto: [41.15, -8.61], prague: [50.08, 14.44], vienna: [48.21, 16.37], warsaw: [52.23, 21.01], singapore: [1.35, 103.82],
} as const satisfies Record<string, readonly [number, number]>;
export type City = keyof typeof CITIES;
export const CITY_LIST = Object.keys(CITIES) as City[];
/** Where a server can stand. */
export const REGIONS: readonly City[] = ['amsterdam', 'berlin', 'lisbon', 'madrid', 'milan', 'vienna', 'warsaw', 'singapore'];

export type Reservation = { mac: string; ip: string; name: string };
export type Dhcp = { on: boolean; from: string; to: string; lease: number; router: string; dns: string[]; domain: string; ntp: string; reservations: Reservation[] };
/** `routed`: for clients with a tunnel of their own, told their address with it. `bridged`: for machines behind bridged gateways, which ask by DHCP. */
export type Mode = 'routed' | 'bridged';
export type Subnet = { id: string; name: string; cidr: string; mode: Mode; dhcp: Dhcp };
export type ServerState = 'up' | 'draining' | 'down';
export type Server = { id: string; name: string; city: City; proto: 'udp' | 'tcp'; port: number; address: string; max: number; state: ServerState };
/** What makes a client a gateway. Routed: `lan` behind it, and `seen`, the range the others reach it by (another one when its own is taken). Bridged: the subnet its machines join. */
export type Behind = { mode: 'routed'; lan: string; seen: string } | { mode: 'bridged'; subnet: string };
/** Something behind a gateway. Routed, only its address is known here; bridged, its MAC too, and a lease. */
export type Machine = { id: string; gateway: string; name: string; ip: string; mac: string | null; until: number | null; rate: number; used: number; /** Away after a kick until then. */ back: number };
export type Group = { id: string; name: string; subnet: string; quota: number; full: boolean };
export type User = { id: string; name: string; group: string; role: 'owner' | 'admin' | 'member'; on: boolean };
export type Os = 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'router';
export type Session = { server: string; city: City; from: string; since: number; rx: number; tx: number; rate: number; slow: boolean };
/** A VPN client: somebody's device (`user`), or a gateway (`behind`, in the group kept for them). `back`: thrown out, it dials again by itself then; `WAITS`: as soon as somebody opens the way again. */
export type Device = { id: string; name: string; user: string | null; group: string | null; behind: Behind | null; os: Os; ip: string | null; used: number; serial: string; until: number; revoked: boolean; session: Session | null; last: { city: City; at: number } | null; back: number };
export type Client = Device & { user: string };
export type Gateway = Device & { behind: Behind };
/** Kept out until somebody lets it in again, or until a time. */
export type Ban = { id: string; kind: 'device' | 'machine'; ref: string; name: string; at: number; until: number | null; by: 'you' | 'system' };
export type Service = 'any' | 'web' | 'ssh' | 'rdp' | 'db' | 'print';
export const PORTS: Record<Service, string> = { any: '*', web: 'tcp 80, 443', ssh: 'tcp 22', rdp: 'tcp 3389', db: 'tcp 5432', print: 'tcp 9100' };
export const SERVICES = Object.keys(PORTS) as Service[];
/** `any`, `group:<id>`, `gateway:<id>` (what stands behind it) or `internet`. */
export type Target = string;
export type Rule = { id: string; from: Target; to: Target; service: Service; allow: boolean; on: boolean; hits: number };
export type Dns = { servers: string[]; zones: { domain: string; server: string }[]; records: { name: string; ip: string }[] };
export const CATEGORIES = ['malware', 'phishing', 'ads', 'adult', 'gambling', 'social', 'streaming'] as const;
export type Category = (typeof CATEGORIES)[number];
/** Which websites are closed: for the whole company, and for a group or a gateway of its own (`own`) or not at all (`off`). */
export type Filter = { categories: Category[]; allow: string[]; deny: string[]; own: Record<Target, { mode: 'own' | 'off'; categories: Category[] }> };
/** One attempt to reach something, and what decided it. */
export type Flow = { id: string; at: number; kind: 'device' | 'machine'; ref: string; name: string; via: string | null; to: Target; dest: string; service: Service; allow: boolean; why: 'rule' | 'none' | 'filter' | 'ban'; rule?: string; category?: Category | 'list' };
export type Settings = { mfa: boolean; travel: boolean; rekey: number; mtu: number; keep: number };
export type Step = 'ask' | 'quota' | 'server' | 'address' | 'routes' | 'place';
export const STEPS: readonly Step[] = ['server', 'ask', 'quota', 'place', 'address', 'routes'];
export type Found = { step: Step; mark: 'ok' | 'warn' | 'no'; why: string; a?: string; n?: number; city?: City };
export type Decision = { id: string; at: number; device: string; city: City; steps: Found[]; end: 'in' | 'slow' | 'out' };
export type Severity = 'info' | 'warning' | 'critical';
export type Entry = { id: string; at: number; by: 'you' | 'system'; kind: Kind; a?: string; b?: string; n?: number };
export type Alert = Entry & { severity: Severity; open: boolean };
export type Kind = 'serverAdded' | 'serverRemoved' | 'serverUp' | 'serverDraining' | 'serverDown' | 'moved' | 'dropped' | 'subnetAdded' | 'subnetRemoved' | 'dhcpSaved' | 'reserved' | 'unreserved' | 'leased' | 'full' | 'refused' | 'gatewayAdded' | 'gatewayRemoved' | 'gatewayAway'
  | 'deviceAdded' | 'revoked' | 'renewed' | 'kicked' | 'banned' | 'unbanned' | 'connected' | 'denied' | 'travel' | 'quota' | 'topup' | 'certSoon' | 'ruleAdded' | 'ruleRemoved' | 'ruleSwitched' | 'ruleMoved' | 'userAdded' | 'userOn' | 'userOff' | 'groupAdded' | 'groupSaved' | 'dnsSaved' | 'filterSaved' | 'settingsSaved' | 'tenantAdded' | 'suspended' | 'resumed';
export type Plan = 'team' | 'business' | 'enterprise';
export const PLANS: Record<Plan, { devices: number; prefix: number }> = { team: { devices: 10, prefix: 23 }, business: { devices: 50, prefix: 21 }, enterprise: { devices: 500, prefix: 20 } };
export type Tenant = {
  id: string; name: string; plan: Plan; on: boolean; block: string; subnets: Subnet[]; servers: Server[]; groups: Group[]; users: User[]; devices: Device[]; machines: Machine[]; bans: Ban[]; rules: Rule[];
  dns: Dns; filter: Filter; settings: Settings; refused: Record<string, number>; decisions: Decision[]; flows: Flow[]; alerts: Alert[]; log: Entry[]; traffic: { at: number; down: number; up: number }[];
};
export type World = { now: number; start: number; seq: number; tenants: Tenant[] };

/** The provider's own range (RFC 6598); every company gets a block of it that is nobody else's. */
export const POOL = '100.64.0.0/10';
/** Where a LAN whose addresses are taken is shown to the others: the far end of the same range, never given to a company. */
export const STAND_IN = '100.127.0.0/16';
/** Nobody moves faster than an airliner (km/h); places this close (km) are the same place; seconds out after a trip nobody can make; Mbit/s once the data is used up; seconds a machine stays refused. */
export const FASTEST = 800, NEAR = 100, OUT_FOR = 300, SLOW = 1, REFUSED_FOR = 600, BACK_AFTER = 6;
/** For `back`: until a server is up, the person is switched on or the company resumed. */
export const WAITS = Infinity;
const DAY = 86400e3;

export const tenant = (w: World, id: string) => w.tenants.find((t) => t.id === id)!;
type Online<T> = T & { session: Session };
/** Clients with an open tunnel, people's devices and gateways. */
export const online = (t: Tenant) => t.devices.filter((d): d is Online<Device> => !!d.session);
export const clients = (t: Tenant) => t.devices.filter((d): d is Client => !d.behind);
export const gateways = (t: Tenant) => t.devices.filter((d): d is Gateway => !!d.behind);
export const on = (t: Tenant, server: string) => online(t).filter((d) => d.session.server === server).length;
export const userOf = (t: Tenant, d: Device) => t.users.find((u) => u.id === d.user);
export const groupOf = (t: Tenant, d: Device) => { const g = userOf(t, d)?.group ?? d.group; return t.groups.find((x) => x.id === g)!; };
export const gatewayOf = (t: Tenant, m: Machine) => gateways(t).find((g) => g.id === m.gateway)!;
export const banOf = (t: Tenant, ref: string) => t.bans.find((b) => b.ref === ref);
export type Presence = 'on' | 'away' | 'back' | 'banned';
/** Is a machine there? Only while the tunnel of its gateway is. */
export const presence = (t: Tenant, m: Machine): Presence => (banOf(t, m.id) ? 'banned' : !gatewayOf(t, m).session ? 'away' : m.back ? 'back' : 'on');
export const present = (t: Tenant) => t.machines.filter((m) => presence(t, m) === 'on');
export const nameOf = (t: Tenant, target: Target): string | null => { const [kind, id] = target.split(':'); return (kind === 'group' ? t.groups : kind === 'gateway' ? t.devices : []).find((x) => x.id === id)?.name ?? null; };
export function kilometres(a: City, b: City): number {
  const r = Math.PI / 180, p = CITIES[a], q = CITIES[b], h = Math.sin(((q[0] - p[0]) * r) / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin(((q[1] - p[1]) * r) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
/** The nearest server that takes new connections and has room: the one the DNS names to whoever asks for the company's server from there. */
export const nearest = (t: Tenant, city: City): Server | undefined => t.servers.filter((g) => g.state === 'up' && on(t, g.id) < g.max).sort((a, b) => kilometres(a.city, city) - kilometres(b.city, city))[0];

/** The subnet a client's own address is from. A bridged gateway sits in the one it bridges, a routed one with the other gateways. */
export const homeOf = (t: Tenant, d: Device) => t.subnets.find((s) => s.id === (d.behind?.mode === 'bridged' ? d.behind.subnet : groupOf(t, d).subnet))!;
/** Where a client ends up. A bridged subnet is one cable, so all its gateways have to meet on the same server. */
function serverFor(t: Tenant, d: Device, city: City): Server | undefined {
  const rest = { ...t, devices: t.devices.filter((x) => x !== d) }, b = d.behind;
  const peer = b?.mode === 'bridged' && online(rest).find((x) => x.behind?.mode === 'bridged' && x.behind.subnet === b.subnet);
  if (!peer) return nearest(rest, city);
  const there = t.servers.find((s) => s.id === peer.session.server);
  return there?.state === 'up' && on(rest, there.id) < there.max ? there : undefined;
}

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
/** Sensible options for a new subnet: the next few addresses stay free for machines set by hand. A bridged one has a router of its own, the server's
 *  end of the bridge; routed ones all share the server's address in the tunnel, the first of the company's block. */
export function options(cidr: string, domain: string, all: string, mode: Mode): Dhcp {
  const b = sure(cidr), router = show((mode === 'bridged' ? b : sure(all)).from + 1), first = b.from + (size(b.prefix) >= 64 ? 10 : 2);
  return { on: true, from: show(first), to: show(b.to - 1), lease: 3600, router, dns: [router], domain, ntp: '', reservations: [] };
}
export const slug = (name: string) => name.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
export const domainOf = (t: { name: string }) => `${slug(t.name).split('-')[0]}.example`;
export const addSubnet = (w: World, tid: string, name: string, cidr: string, mode: Mode = 'routed') => edit(w, tid, (t) => note(w, { ...t, subnets: [...t.subnets, { id: id(w, 's'), name: name.trim(), cidr: write(sure(cidr)), mode, dhcp: options(cidr, domainOf(t), t.block, mode) }] }, 'subnetAdded', { a: name.trim(), b: cidr }));
/** Who still needs a subnet: groups whose devices live in it, gateways whose machines do. */
export const usersOfSubnet = (t: Tenant, sid: string): { name: string }[] => [...t.groups.filter((g) => g.subnet === sid), ...gateways(t).filter((g) => g.behind.mode === 'bridged' && g.behind.subnet === sid)];
export const removeSubnet = (w: World, tid: string, sid: string) => edit(w, tid, (t) => (usersOfSubnet(t, sid).length ? t : note(w, { ...t, subnets: t.subnets.filter((s) => s.id !== sid) }, 'subnetRemoved', { a: t.subnets.find((s) => s.id === sid)?.name })));
/** Machines with a lease in a subnet. */
export const leasesOf = (t: Tenant, sid: string) => t.machines.filter((m) => { const b = gatewayOf(t, m).behind; return b.mode === 'bridged' && b.subnet === sid; });

/* DHCP */
export type Use = 'name' | 'router' | 'device' | 'kept' | 'lease' | 'reserved' | 'free' | 'static' | 'end';
export type Cell = { ip: string; use: Use; name?: string; mac?: string };
/** Every address of a subnet and who has it. */
export function addresses(t: Tenant, s: Subnet): Cell[] {
  const b = sure(s.cidr), from = ip(s.dhcp.from)!, to = ip(s.dhcp.to)!;
  const devices = new Map(t.devices.filter((d) => d.ip).map((d) => [d.ip!, d])), leases = new Map(leasesOf(t, s.id).map((l) => [l.ip, l])), kept = new Map(s.dhcp.reservations.map((r) => [r.ip, r]));
  return Array.from({ length: size(b.prefix) }, (_, i): Cell => {
    const n = b.from + i, text = show(n), d = devices.get(text), l = leases.get(text), r = kept.get(text);
    if (n === b.from) return { ip: text, use: 'name' };
    if (n === b.to) return { ip: text, use: 'end' };
    if (text === s.dhcp.router) return { ip: text, use: 'router' };
    if (d) return { ip: text, use: d.session ? 'device' : 'kept', name: d.name };
    if (l) return { ip: text, use: 'lease', name: l.name, mac: l.mac ?? undefined };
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
    from: good(from), to: good(to) ?? (from !== null && to !== null && to < from ? 'range' : undefined), router: s.mode === 'bridged' && (good(router) ?? (router !== null && from !== null && to !== null && router >= from && router <= to ? 'taken' : undefined)),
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
export type Talk = { mac: string; name: string; lines: Said4[]; ip: string | null; end: 'given' | 'full' | 'off' | 'refused' | 'declined' | 'cut' | 'banned' };
/** What goes along with the address, by its number in RFC 2132. No routes (121): they would make a machine ignore its router (RFC 3442), and every way leads there anyway. */
export const sent = (s: Subnet): [number, string][] => {
  const b = sure(s.cidr), d = s.dhcp;
  return [[1, mask(b.prefix)], [3, d.router], [6, d.dns.join(', ')], ...(d.domain ? [[15, d.domain] as [number, string]] : []), ...(d.ntp ? [[42, d.ntp] as [number, string]] : []), [51, `${d.lease} s`], [54, d.router]];
};
/** The ranges behind routed gateways, as the others reach them. */
export const lans = (t: Tenant) => gateways(t).flatMap((g) => (g.behind.mode === 'routed' ? [g.behind.seen] : []));
/** What the control plane answers OpenVPN when a client is let in, in place of DHCP. `iroute` stays on the server: this LAN is behind that client. */
export function pushed(t: Tenant, s: Subnet, d?: Device): string[] {
  const address = d?.ip ?? s.dhcp.from, b = d?.behind, route = (x: string) => { const r = sure(x); return `${show(r.from)} ${mask(r.prefix)}`; };
  if (b?.mode === 'bridged') return [`ifconfig-push ${address} ${mask(sure(s.cidr).prefix)}`];
  return [`ifconfig-push ${address} ${mask(sure(t.block).prefix)}`, ...(b ? [`iroute ${route(b.seen)}`] : [...s.dhcp.dns.map((x) => `push "dhcp-option DNS ${x}"`), ...(s.dhcp.domain ? [`push "dhcp-option DOMAIN ${s.dhcp.domain}"`] : [])]),
    ...(d && !b && groupOf(t, d).full ? ['push "redirect-gateway def1"'] : []), ...(d ? routes(t, d) : []).filter((x) => !inside(sure(t.block), sure(x))).map((x) => `push "route ${route(x)}"`)];
}
/** A machine is plugged in behind a bridged gateway and asks for an address. `twice`: it finds the address already in use and says no. */
export function plug(w: World, tid: string, gid: string, m: string, name: string, twice = false): { world: World; talk: Talk } {
  const t = tenant(w, tid), g = gateways(t).find((x) => x.id === gid)!, sid = g.behind.mode === 'bridged' ? g.behind.subnet : '', s = t.subnets.find((x) => x.id === sid)!, ask: Said4 = { type: 'DISCOVER', from: 'machine', text: `${m} → 255.255.255.255` };
  const end = (e: Talk['end'], lines: Said4[], address: string | null, world: World) => ({ world, talk: { mac: m, name, lines, ip: address, end: e } });
  if (!g.session) return end('cut', [ask], null, w);
  if (!s.dhcp.on) return end('off', [ask], null, w);
  if (banOf(t, m)) return end('banned', [ask], null, w);
  if ((t.refused[m] ?? 0) > w.now) return end('refused', [ask], null, w);
  const known = t.machines.find((x) => x.id === m), mine = s.dhcp.reservations.find((r) => r.mac === m)?.ip ?? known?.ip ?? freeIn(t, s, hash(m));
  if (!mine) return end('full', [ask], null, edit(w, tid, (x) => note(w, x, 'full', { a: s.name, by: 'system', alert: 'critical' })));
  const lines: Said4[] = [ask, { type: 'OFFER', from: 'server', text: mine }, { type: 'REQUEST', from: 'machine', text: mine }, { type: 'ACK', from: 'server', text: `${mine}, ${s.dhcp.lease} s` }];
  if (twice) return end('declined', [...lines, { type: 'DECLINE', from: 'machine', text: mine }], null, edit(w, tid, (x) => note(w, { ...x, machines: x.machines.filter((l) => l.id !== m), refused: { ...x.refused, [m]: w.now + REFUSED_FOR * 1000 } }, 'refused', { a: name, b: mine, by: 'system', alert: 'warning' })));
  return end('given', lines, mine, edit(w, tid, (x) => note(w, { ...x, machines: [...x.machines.filter((l) => l.id !== m), { id: m, gateway: gid, name, ip: mine, mac: m, until: w.now + s.dhcp.lease * 1000, rate: 0.1, used: known?.used ?? 0, back: 0 }] }, 'leased', { a: name, b: mine, by: 'system' })));
}

/* Servers */
export function checkServer(t: Tenant, name: string, port: number): Faults<'name' | 'port'> { return faults({ name: named(name, t.servers), port: !(Number.isInteger(port) && port > 0 && port < 65536) ? 'port' : wires(t).some((_, i) => bridgePort(i) === port) && 'portUsed' }); }
const publicIp = (n: number) => `${['192.0.2', '198.51.100', '203.0.113'][n % 3]}.${10 + ((n * 37) % 240)}`;
export const addServer = (w: World, tid: string, g: Pick<Server, 'name' | 'city' | 'proto' | 'port' | 'max'>) => edit(w, tid, (t) => again(w, note(w, { ...t, servers: [...t.servers, { ...g, name: g.name.trim(), id: id(w, 'v'), address: publicIp(w.seq + 40), state: 'up' }] }, 'serverAdded', { a: g.name.trim() })));
/** A tunnel cannot be handed over: when a server goes away its tunnels close, and the clients dial again; the DNS then names them the nearest other one. */
function moveAway(w: World, t: Tenant, gid: string): Tenant {
  const going = online(t).filter((d) => d.session.server === gid).map((d) => d.id), a = t.servers.find((g) => g.id === gid)?.name, other = t.servers.some((g) => g.state === 'up' && g.id !== gid);
  if (!going.length) return t;
  const next = { ...t, devices: t.devices.map((d) => (going.includes(d.id) ? { ...cut(w, d), back: other ? w.now + BACK_AFTER * 1000 : WAITS } : d)) };
  return other ? note(w, next, 'moved', { n: going.length, a, by: 'system' }) : note(w, next, 'dropped', { n: going.length, a, by: 'system', alert: 'critical' });
}
/** Whoever waits dials now. */
const again = (w: World, t: Tenant, who = (_: Device) => true): Tenant => ({ ...t, devices: t.devices.map((d) => (d.back === WAITS && who(d) ? { ...d, back: w.now + BACK_AFTER * 1000 } : d)) });
const wait = (w: World, d: Device): Device => ({ ...cut(w, d), back: d.session ? WAITS : d.back });
const SERVER: Record<ServerState, Kind> = { up: 'serverUp', draining: 'serverDraining', down: 'serverDown' };
export const setServer = (w: World, tid: string, gid: string, state: ServerState) => edit(w, tid, (t) => {
  const next = note(w, { ...t, servers: swap(t.servers, gid, (g) => ({ ...g, state })) }, SERVER[state], { a: t.servers.find((g) => g.id === gid)?.name, alert: state === 'down' ? 'warning' : undefined });
  return state === 'down' ? moveAway(w, next, gid) : state === 'up' ? again(w, next) : next;
});
export const removeServer = (w: World, tid: string, gid: string) => edit(w, tid, (t) => { const next = moveAway(w, { ...t, servers: swap(t.servers, gid, (g) => ({ ...g, state: 'down' })) }, gid); return note(w, { ...next, servers: next.servers.filter((g) => g.id !== gid) }, 'serverRemoved', { a: t.servers.find((g) => g.id === gid)?.name }); });
/** The port of the bridge for the n-th bridged subnet; one more when the tunnels already use it. */
const bridgePort = (n: number) => 1195 + n;
/** A server that stops says so. Without it a client only notices after the minute of `keepalive`; over TCP it notices by itself. */
const BYE = 'explicit-exit-notify 1';
const wires = (t: Tenant) => t.subnets.filter((s) => s.mode === 'bridged');
/** One OpenVPN process serves TUN or TAP, never both, so each bridged subnet has a process of its own beside the one for the tunnels. */
export function serverConf(t: Tenant, g: Server): string {
  const b = sure(t.block), shared = (name: string) => ['ca ca.crt', 'cert server.crt', 'key server.key', 'dh none', 'tls-crypt tls-crypt.key', 'crl-verify crl.pem', 'remote-cert-tls client', 'tls-version-min 1.3', 'data-ciphers AES-256-GCM:CHACHA20-POLY1305', `reneg-sec ${t.settings.rekey * 60}`, `tun-mtu ${t.settings.mtu}`, 'keepalive 10 60', `management /run/openvpn/${name}.sock unix`, 'management-client-auth', 'auth-user-pass-optional'];
  return [`# ${g.name}: tunnels`, `proto ${g.proto}`, `port ${g.port}`, 'dev tun0', 'topology subnet', `server ${show(b.from)} ${mask(b.prefix)} nopool`, `max-clients ${g.max}`, ...(g.proto === 'udp' ? [BYE] : []), ...shared('tunnels'),
    ...(t.settings.mfa ? ['# The code is asked again after 12 hours, not at every new dial', 'auth-gen-token 43200 3600 external-auth', 'auth-gen-token-secret tokens.key'] : []),
    '# Addresses, iroute and routes: from the control plane, for each client', ...wires(t).flatMap((s, i) => ['', `# ${g.name}: bridge for ${s.name}, ${s.cidr}`, 'proto udp', `port ${bridgePort(i)}`, `dev tap${i}`, 'server-bridge nogw', BYE, ...shared(slug(s.name))])].join('\n');
}

/* Gateways: VPN clients that bring what stands behind them */
/** The range the others use for a LAN: its own when nobody has it yet, or one that stands in for it. Whoever had it first keeps it. */
export function seenAs(t: Tenant, lan: string): string | null {
  const b = sure(lan), taken = [sure(t.block), ...lans(t).map(sure)];
  if (!taken.some((x) => overlaps(x, b))) return write(b);
  const other = nextFree(sure(STAND_IN), b.prefix, taken);
  return other && write(other);
}
export type NewGateway = { name: string; mode: Mode; lan: string; subnet: string };
export function checkGateway(t: Tenant, g: NewGateway): Faults<'name' | 'lan' | 'subnet'> {
  const b = block(g.lan);
  return faults({ name: named(g.name, t.devices), lan: g.mode === 'routed' && (!b ? 'block' : b.prefix < 17 ? 'range' : b.prefix > 30 ? 'small' : !seenAs(t, g.lan) && 'overlap'), subnet: g.mode === 'bridged' && !t.subnets.some((s) => s.id === g.subnet && s.mode === 'bridged') && 'none' });
}
/** Gateways have a group of their own, for their address in the tunnel. */
export const GATEWAYS = 'gateways';
export const addGateway = (w: World, tid: string, g: NewGateway) => edit(w, tid, (t) => note(w, { ...t, devices: [...t.devices, { id: id(w, 'd'), name: g.name.trim(), user: null, group: GATEWAYS, os: 'router', behind: g.mode === 'routed' ? { mode: 'routed', lan: write(sure(g.lan)), seen: seenAs(t, g.lan)! } : { mode: 'bridged', subnet: g.subnet }, ip: null, used: 0, serial: serial(w.seq), until: w.now + 365 * DAY, revoked: false, session: null, last: null, back: 0 }] }, 'gatewayAdded', { a: g.name.trim() }));
export const removeGateway = (w: World, tid: string, gid: string) => edit(w, tid, (t) => { const gone = new Set([gid, ...t.machines.filter((m) => m.gateway === gid).map((m) => m.id)]), target = `gateway:${gid}`; return note(w, { ...t, devices: t.devices.filter((d) => d.id !== gid), machines: t.machines.filter((m) => m.gateway !== gid), bans: t.bans.filter((b) => !gone.has(b.ref)), rules: t.rules.filter((r) => r.from !== target && r.to !== target) }, 'gatewayRemoved', { a: t.devices.find((d) => d.id === gid)?.name }); });
/** The same machine by its own address and by the one the others use. */
export function through(b: Behind, address: string): string | null {
  if (b.mode === 'bridged') return null;
  const n = ip(address), own = sure(b.lan), other = sure(b.seen);
  return n !== null && has(own, n) ? show(other.from + (n - own.from)) : n !== null && has(other, n) ? show(own.from + (n - other.from)) : null;
}
/** The address the others reach a machine by. */
export const seenIp = (t: Tenant, m: Machine) => through(gatewayOf(t, m).behind, m.ip) ?? m.ip;
/** What a gateway's router needs once, when a range stands in for its LAN: one address for one address, both ways. */
export function translation(b: Behind): string | null {
  return b.mode === 'bridged' || b.lan === b.seen ? null : ['table ip vpn_lan {', '  chain in {', '    type nat hook prerouting priority dstnat;', `    iifname "tun0" ip daddr ${b.seen} dnat ip prefix to ip daddr map { ${b.seen} : ${b.lan} }`, '  }', '  chain out {', '    type nat hook postrouting priority srcnat;', `    oifname "tun0" ip saddr ${b.lan} snat ip prefix to ip saddr map { ${b.lan} : ${b.seen} }`, '  }', '}'].join('\n');
}

/* Firewall: the first rule that fits decides; when none does, the answer is no. A source is a group or what stands behind a gateway. */
export function mayReach(t: Tenant, from: Target, to: Target, service: Service): { allow: boolean; rule: Rule | null } {
  const rule = t.rules.find((r) => r.on && (r.from === 'any' || r.from === from) && (r.to === 'any' || r.to === to) && (r.service === 'any' || r.service === service)) ?? null;
  return { allow: !!rule?.allow, rule };
}
export const reaches = (t: Tenant, from: Target, to: Target) => SERVICES.filter((s) => s !== 'any').filter((s) => mayReach(t, from, to, s).allow);
/** Groups of people; gateways are told apart by what stands behind them. */
export const groupsOf = (t: Tenant) => t.groups.filter((g) => g.id !== GATEWAYS);
export const sources = (t: Tenant): Target[] => [...groupsOf(t).map((g) => `group:${g.id}`), ...gateways(t).map((g) => `gateway:${g.id}`)];
export const targets = (t: Tenant): Target[] => [...sources(t), 'internet'];
export const sourceOf = (t: Tenant, d: Device): Target => (d.behind ? `gateway:${d.id}` : `group:${groupOf(t, d).id}`);
export const addRule = (w: World, tid: string, r: Omit<Rule, 'id' | 'on' | 'hits'>) => edit(w, tid, (t) => note(w, { ...t, rules: [{ ...r, id: id(w, 'r'), on: true, hits: 0 }, ...t.rules] }, 'ruleAdded'));
export const removeRule = (w: World, tid: string, rid: string) => edit(w, tid, (t) => note(w, { ...t, rules: t.rules.filter((r) => r.id !== rid) }, 'ruleRemoved'));
export const switchRule = (w: World, tid: string, rid: string, now: boolean) => edit(w, tid, (t) => note(w, { ...t, rules: swap(t.rules, rid, (r) => ({ ...r, on: now })) }, 'ruleSwitched'));
export const moveRule = (w: World, tid: string, rid: string, by: -1 | 1) => edit(w, tid, (t) => {
  const rules = [...t.rules], i = rules.findIndex((r) => r.id === rid), j = i + by;
  if (i < 0 || j < 0 || j >= rules.length) return t;
  [rules[i], rules[j]] = [rules[j], rules[i]];
  return note(w, { ...t, rules }, 'ruleMoved');
});
/** The rules as the kernel reads them. Machines behind a bridged gateway share a subnet, so they stand in a set, filled as their addresses are given. */
export function nft(t: Tenant): string {
  const set = (g: Gateway) => `behind_${slug(g.name).replace(/-/g, '_')}`, bridged = gateways(t).filter((g) => g.behind.mode === 'bridged');
  // Two groups in one subnet cannot be told apart by their range, so they get sets as well.
  const shared = groupsOf(t).filter((g) => t.groups.some((x) => x !== g && x.subnet === g.subnet)), team = (g: Group) => `group_${slug(g.name).replace(/-/g, '_')}`;
  const range = (x: Target) => { const [kind, one] = x.split(':'), g = gateways(t).find((d) => d.id === one), p = t.groups.find((y) => y.id === one); return kind === 'group' && p ? (shared.includes(p) ? `@${team(p)}` : t.subnets.find((s) => s.id === p.subnet)?.cidr) : g?.behind.mode === 'routed' ? g.behind.seen : g && `@${set(g)}`; };
  const elements = (list: string[]) => (list.length ? [`    elements = { ${list.join(', ')} }`] : []), inner = [t.block, ...lans(t)].join(', ');
  const banned = [...t.bans.map((b) => { const m = t.machines.find((x) => x.id === b.ref), address = m ? seenIp(t, m) : t.devices.find((d) => d.id === b.ref)?.ip; return address && `${address}${b.until === null ? '' : ` timeout ${Math.round((b.until - b.at) / 1000)}s`}`; }).filter((x): x is string => !!x), ...t.machines.filter((m) => m.back && !banOf(t, m.id)).map((m) => `${seenIp(t, m)} timeout ${BACK_AFTER}s`)];
  const lines = t.rules.filter((r) => r.on).map((r) => ['   ', r.from !== 'any' && `ip saddr ${range(r.from)}`, r.to === 'internet' ? `ip daddr != { ${inner} }` : r.to !== 'any' && `ip daddr ${range(r.to)}`, r.service !== 'any' && `tcp dport { ${PORTS[r.service].slice(4)} }`, `counter packets ${r.hits}`, r.allow ? 'accept' : 'drop'].filter(Boolean).join(' '));
  return [`table inet vpn_${slug(t.name).replace(/-/g, '_')} {`, '  set blocked {', '    type ipv4_addr', '    flags timeout', ...elements(banned), '  }', ...shared.flatMap((g) => [`  set ${team(g)} {`, '    type ipv4_addr', ...elements(clients(t).filter((d) => d.ip && groupOf(t, d) === g).map((d) => d.ip!)), '  }']), ...bridged.flatMap((g) => [`  set ${set(g)} {`, '    type ipv4_addr', ...elements(t.machines.filter((m) => m.gateway === g.id).map((m) => m.ip)), '  }']), ...(bridged.length > 1 ? ['  # br_netfilter is on, so what goes from one bridged site to another passes here too'] : []), '  chain forward {', '    type filter hook forward priority filter; policy drop;', '    ip saddr @blocked drop', '    ip daddr @blocked drop', '    ct state established,related accept', ...lines, '  }', '  chain out {', '    type nat hook postrouting priority srcnat;', `    ip saddr ${t.block} ip daddr != { ${inner} } masquerade`, '  }', '}'].join('\n');
}

/* Websites. The filter answers in the DNS: a closed name leads nowhere. Whoever asks another DNS server gets past it; the texts say so. */
/** A few made-up sites, so there is something to open and to close. */
export const SITES: Record<string, Category | null> = { 'news.example': null, 'maps.example': null, 'mail.example': null, 'updates.example': null, 'friends.example': 'social', 'video.example': 'streaming', 'banner-ads.example': 'ads', 'lucky-casino.example': 'gambling', 'free-codec.example': 'malware', 'your-bank-login.example': 'phishing', 'over-18.example': 'adult' };
const under = (name: string, domain: string) => name === domain || name.endsWith(`.${domain}`);
export const categoryOf = (name: string): Category | null => Object.entries(SITES).find(([d]) => under(name, d))?.[1] ?? null;
export const closedFor = (t: Tenant, from: Target): Category[] => { const own = t.filter.own[from]; return !own ? t.filter.categories : own.mode === 'off' ? [] : own.categories; };
/** The lists go before the categories, and the open list before the closed one. */
export function mayOpen(t: Tenant, from: Target, name: string): { allow: boolean; by: Category | 'list' | null } {
  const n = name.trim().toLowerCase(), c = categoryOf(n);
  if (t.filter.own[from]?.mode === 'off') return { allow: true, by: null };
  if (t.filter.allow.some((d) => under(n, d))) return { allow: true, by: 'list' };
  if (t.filter.deny.some((d) => under(n, d))) return { allow: false, by: 'list' };
  return c && closedFor(t, from).includes(c) ? { allow: false, by: c } : { allow: true, by: null };
}
export const saveFilter = (w: World, tid: string, change: Partial<Filter>) => edit(w, tid, (t) => note(w, { ...t, filter: { ...t.filter, ...change } }, 'filterSaved'));
export const checkSite = (t: Tenant, list: 'allow' | 'deny', name: string): Wrong | undefined => (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(name.trim()) ? 'domain' : t.filter[list].includes(name.trim().toLowerCase()) ? 'used' : undefined);

/* Out and kept out */
const forget = (list: Ban[], ref: string) => list.filter((b) => b.ref !== ref);
/** Closes a tunnel; the client dials again. A machine behind a gateway has none, so the firewall drops it for as many seconds. Only a block keeps them out. */
export const kick = (w: World, tid: string, kind: Ban['kind'], ref: string) => edit(w, tid, (t) => {
  const it = kind === 'device' ? t.devices.find((d) => d.id === ref) : t.machines.find((m) => m.id === ref), back = w.now + BACK_AFTER * 1000;
  if (!it) return t;
  return note(w, kind === 'device' ? { ...t, devices: swap(t.devices, ref, (d) => ({ ...cut(w, d), back: d.session ? back : d.back })) } : { ...t, machines: swap(t.machines, ref, (m) => ({ ...m, back, rate: 0 })) }, 'kicked', { a: it.name });
});
export const ban = (w: World, tid: string, kind: Ban['kind'], ref: string, minutes: number | null) => edit(w, tid, (t) => shut(w, t, kind, ref, minutes === null ? null : w.now + minutes * 60e3, 'you'));
function shut(w: World, t: Tenant, kind: Ban['kind'], ref: string, until: number | null, by: Ban['by']): Tenant {
  const it = kind === 'device' ? t.devices.find((d) => d.id === ref) : t.machines.find((m) => m.id === ref);
  if (!it) return t;
  const next: Tenant = { ...t, bans: [{ id: id(w, 'b'), kind, ref, name: it.name, at: w.now, until, by }, ...forget(t.bans, ref)], devices: t.devices.map((d) => (d.id === ref ? { ...cut(w, d), back: 0 } : d)), machines: t.machines.map((m) => (m.id === ref ? { ...m, rate: 0, back: 0 } : m)) };
  return by === 'you' ? note(w, next, 'banned', { a: it.name }) : next;
}
/** Let in again: a device dials by itself, a machine is there again. */
export const unban = (w: World, tid: string, ref: string) => edit(w, tid, (t) => note(w, { ...t, bans: forget(t.bans, ref), devices: t.devices.map((d) => (d.id === ref && d.last ? { ...d, back: w.now + BACK_AFTER * 1000 } : d)) }, 'unbanned', { a: banOf(t, ref)?.name }));

/* People and devices */
export function checkNew(name: string, all: { name: string }[]): Faults<'name'> { return faults({ name: named(name, all) }); }
export const addUser = (w: World, tid: string, u: Pick<User, 'name' | 'group' | 'role'>) => edit(w, tid, (t) => note(w, { ...t, users: [...t.users, { ...u, name: u.name.trim(), id: id(w, 'u'), on: true }] }, 'userAdded', { a: u.name.trim() }));
const cut = <T extends Device>(w: World, d: T): T => (d.session ? { ...d, session: null, back: 0, last: { city: d.session.city, at: w.now } } : { ...d, back: 0 });
export const setUser = (w: World, tid: string, uid: string, now: boolean) => edit(w, tid, (t) => { const next = note(w, { ...t, users: swap(t.users, uid, (u) => ({ ...u, on: now })), devices: now ? t.devices : t.devices.map((d) => (d.user === uid ? wait(w, d) : d)) }, now ? 'userOn' : 'userOff', { a: t.users.find((u) => u.id === uid)?.name }); return now ? again(w, next, (d) => d.user === uid) : next; });
/** Someone in another group gets an address of that group's subnet the next time. */
export const regroup = (w: World, tid: string, uid: string, group: string) => edit(w, tid, (t) => note(w, { ...t, users: swap(t.users, uid, (u) => ({ ...u, group })), devices: t.devices.map((d) => (d.user === uid ? { ...cut(w, d), ip: null } : d)) }, 'groupSaved', { a: t.groups.find((g) => g.id === group)?.name }));
export const addGroup = (w: World, tid: string, g: Omit<Group, 'id'>) => edit(w, tid, (t) => note(w, { ...t, groups: [...t.groups, { ...g, name: g.name.trim(), id: id(w, 'p') }] }, 'groupAdded', { a: g.name.trim() }));
export const saveGroup = (w: World, tid: string, gid: string, change: Partial<Pick<Group, 'quota' | 'full'>>) => edit(w, tid, (t) => note(w, { ...t, groups: swap(t.groups, gid, (g) => ({ ...g, ...change })) }, 'groupSaved', { a: t.groups.find((g) => g.id === gid)?.name }));
const serial = (n: number) => ((n * 2654435761) % 2 ** 32).toString(16).padStart(8, '0').toUpperCase().match(/../g)!.join(':');
export const roomForDevices = (t: Tenant) => PLANS[t.plan].devices - t.devices.filter((d) => !d.revoked).length;
export const addDevice = (w: World, tid: string, d: { name: string; user: string; os: Os }) => edit(w, tid, (t) => note(w, { ...t, devices: [...t.devices, { ...d, name: d.name.trim(), id: id(w, 'd'), group: null, behind: null, ip: null, used: 0, serial: serial(w.seq), until: w.now + 365 * DAY, revoked: false, session: null, last: null, back: 0 }] }, 'deviceAdded', { a: d.name.trim() }));
const device = (w: World, tid: string, did: string, kind: Kind, change: (d: Device) => Device) => edit(w, tid, (t) => note(w, { ...t, devices: swap(t.devices, did, change) }, kind, { a: t.devices.find((d) => d.id === did)?.name }));
export const revoke = (w: World, tid: string, did: string) => device(w, tid, did, 'revoked', (d) => ({ ...cut(w, d), revoked: true, ip: null }));
export const renew = (w: World, tid: string, did: string) => device(w, tid, did, 'renewed', (d) => ({ ...d, serial: serial(w.seq + 7), until: w.now + 365 * DAY, revoked: false }));
export const topUp = (w: World, tid: string, did: string) => device(w, tid, did, 'topup', (d) => ({ ...d, used: 0, session: d.session && { ...d.session, slow: false } }));
/** The name in it leads to the nearest server that is up; a bridged gateway asks for the server its bridge is on. */
export function profile(t: Tenant, d: Device): string {
  const b = d.behind, wire = b?.mode === 'bridged' ? wires(t).findIndex((s) => s.id === b.subnet) : -1, code = t.settings.mfa && !b;
  const remotes = wire >= 0 ? [`remote ${slug(wires(t)[wire].name)}.vpn.${domainOf(t)} ${bridgePort(wire)} udp`] : [...new Set(t.servers.filter((g) => g.state !== 'down').map((g) => `remote vpn.${domainOf(t)} ${g.port} ${g.proto}`))];
  return ['client', wire >= 0 ? 'dev tap' : 'dev tun', ...remotes, 'connect-timeout 5', 'resolv-retry infinite', 'nobind', 'persist-tun', 'remote-cert-tls server', 'tls-version-min 1.3', 'data-ciphers AES-256-GCM:CHACHA20-POLY1305', `tun-mtu ${t.settings.mtu}`, ...(code ? ['auth-user-pass', 'auth-nocache', 'static-challenge "Code" 0'] : ['auth-retry nointeract']), `# ${d.name}, ${d.serial}`, '<ca>…</ca>', '<cert>…</cert>', '<key>…</key>', '<tls-crypt>…</tls-crypt>'].join('\n');
}

/** The ranges a client hears about: the LANs and groups its rules open. */
export const routes = (t: Tenant, d: Device): string[] => { const from = sourceOf(t, d); return [...new Set(targets(t).filter((x) => x !== 'internet' && x !== `gateway:${d.id}` && reaches(t, from, x).length).map((x) => { const [kind, one] = x.split(':'), b = gateways(t).find((g) => g.id === one)?.behind; return kind === 'gateway' && b?.mode === 'routed' ? b.seen : t.subnets.find((s) => s.id === (b?.mode === 'bridged' ? b.subnet : t.groups.find((p) => p.id === one)?.subnet))!.cidr; }))]; };
/** A client knocks from a city, a person's device or a gateway. Everything is decided here, one question after the other; the first no ends it. */
export function connect(w: World, tid: string, did: string, city: City): World {
  const t = tenant(w, tid), d = t.devices.find((x) => x.id === did)!, u = userOf(t, d), g = groupOf(t, d), s = homeOf(t, d), steps: Found[] = [], out = banOf(t, did);
  const add = (step: Step, mark: Found['mark'], why: string, rest: Partial<Found> = {}) => { steps.push({ step, mark, why, ...rest }); return mark !== 'no'; };
  const slow = d.used >= g.quota, server = serverFor(t, d, city), address = d.ip ?? freeIn(t, s, hash(d.id + d.name));
  const last = d.session ? { city: d.session.city, at: w.now } : d.last, km = last ? kilometres(last.city, city) : 0, hours = last ? (w.now - last.at) / 3600e3 : 0;
  const ask = !t.on ? 'suspended' : d.revoked ? 'revoked' : d.until <= w.now ? 'expired' : u && !u.on ? 'off' : out ? (out.until ? 'out' : 'banned') : null, b = d.behind;
  const good = (server ? add('server', 'ok', 'near', { a: server.name, n: kilometres(server.city, city) }) : add('server', 'no', 'none'))
    && (ask ? add('ask', 'no', ask, { n: Math.ceil(((out?.until ?? 0) - w.now) / 60e3) }) : add('ask', 'ok', b ? 'gateway' : 'yes', { a: g.name }))
    && (slow ? add('quota', 'warn', 'empty', { n: SLOW }) : add('quota', 'ok', 'left', { n: g.quota - d.used }))
    && (!t.settings.travel ? add('place', 'ok', 'unwatched') : !last ? add('place', 'ok', 'first') : km < NEAR ? add('place', 'ok', 'near') : km / hours > FASTEST ? add('place', 'no', d.session ? 'twice' : 'travel', { n: km, a: String(Math.round(hours * 60)), city: last.city }) : add('place', 'ok', 'possible', { n: km }))
    && (address ? add('address', 'ok', d.ip ? 'same' : 'fresh', { a: address }) : add('address', 'no', 'full', { a: s.name }))
    && (!b ? add('routes', 'ok', 'routes', { a: routes(t, d).join(', ') }) : b.mode === 'bridged' ? add('routes', 'ok', 'bridged', { a: t.subnets.find((x) => x.id === b.subnet)?.name }) : b.lan === b.seen ? add('routes', 'ok', 'lan', { a: b.lan }) : add('routes', 'ok', 'standIn', { a: `${b.lan} → ${b.seen}` }));
  const far = ['travel', 'twice'].includes(steps.at(-1)!.why), decision: Decision = { id: `${w.now}-${w.seq}`, at: w.now, device: did, city, steps, end: !good ? 'out' : slow ? 'slow' : 'in' };
  return edit(w, tid, (x) => {
    let next: Tenant = { ...x, decisions: [decision, ...x.decisions].slice(0, 40), devices: swap(x.devices, did, (y) => (good ? { ...y, ip: address, back: 0, last: { city, at: w.now }, session: { server: server!.id, city, from: publicIp(hash(y.id) + CITY_LIST.indexOf(city)), since: w.now, rx: 0, tx: 0, rate: 1, slow } } : { ...y, back: steps.at(-1)!.why === 'none' ? WAITS : 0, ip: far ? address : y.ip })) };
    if (far) next = shut(w, next, 'device', did, w.now + OUT_FOR * 1000, 'system');
    return far ? note(w, next, 'travel', { a: d.name, n: km, by: 'system', alert: 'critical' }) : good ? note(w, next, 'connected', { a: d.name, b: server!.name, by: 'system' }) : note(w, next, 'denied', { a: d.name, b: steps.at(-1)!.why, by: 'system' });
  });
}

/* The rest of a company's settings */
export function checkDns(t: Tenant, r: { name: string; ip: string }): Faults<'name' | 'ip'> { return faults({ name: !/^[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(r.name.trim()) ? 'domain' : t.dns.records.some((x) => x.name === r.name.trim()) && 'used', ip: ip(r.ip) === null && 'ip' }); }
export const saveDns = (w: World, tid: string, change: Partial<Dns>) => edit(w, tid, (t) => note(w, { ...t, dns: { ...t.dns, ...change } }, 'dnsSaved'));
/** Who answers for a name, and with what: an own record, the server of its zone, nobody when the filter closes it, or the general ones. */
export function resolve(t: Tenant, name: string, from: Target = 'any'): { by: 'record' | 'zone' | 'closed' | 'public'; a: string } {
  const n = name.trim().toLowerCase(), own = t.dns.records.find((r) => r.name === n || `${r.name}.${domainOf(t)}` === n), zone = t.dns.zones.filter((z) => under(n, z.domain)).sort((a, b) => b.domain.length - a.domain.length)[0];
  return own ? { by: 'record', a: own.ip } : zone ? { by: 'zone', a: zone.server } : !mayOpen(t, from, n).allow ? { by: 'closed', a: '0.0.0.0' } : { by: 'public', a: t.dns.servers[0] };
}
export const saveSettings = (w: World, tid: string, change: Partial<Settings>) => edit(w, tid, (t) => note(w, { ...t, settings: { ...t.settings, ...change } }, 'settingsSaved'));
export const closeAlert = (w: World, tid: string, aid?: string) => edit(w, tid, (t) => ({ ...t, alerts: t.alerts.map((a) => (!aid || a.id === aid ? { ...a, open: false } : a)) }));

/* The provider */
export const freeTenant = (w: World, prefix: number) => { const b = nextFree(sure(POOL), prefix, [...w.tenants.map((t) => sure(t.block)), sure(STAND_IN)]); return b && write(b); };
const RULES: Rule[] = [{ id: 'r1', from: 'any', to: 'internet', service: 'web', allow: true, on: true, hits: 0 }];
const SETTINGS: Settings = { mfa: true, travel: true, rekey: 60, mtu: 1420, keep: 365 };
const fresh = (tid: string, name: string, plan: Plan, cidr: string): Tenant => ({ id: tid, name, plan, on: true, block: cidr, subnets: [], servers: [], groups: [], users: [], devices: [], machines: [], bans: [], rules: RULES, dns: { servers: ['192.0.2.53', '198.51.100.53'], zones: [], records: [] }, filter: { categories: ['malware', 'phishing'], allow: [], deny: [], own: {} }, settings: SETTINGS, refused: {}, decisions: [], flows: [], alerts: [], log: [], traffic: [] });
/** A new company starts with a subnet, a group, its owner and a server: enough to add the first device or gateway. */
export function addTenant(w: World, name: string, plan: Plan, city: City, words: { subnet: string; group: string; owner: string; gateways: string }): World {
  const cidr = freeTenant(w, PLANS[plan].prefix);
  if (!cidr) return w;
  const tid = id(w, 't'), t = fresh(tid, name.trim(), plan, cidr), first = write({ from: sure(cidr).from, prefix: 25 });
  const second = write({ from: sure(cidr).from + 128, prefix: 28 }), made: Tenant = { ...t, subnets: [{ id: 's1', name: words.subnet, cidr: first, mode: 'routed', dhcp: options(first, domainOf(t), cidr, 'routed') }, { id: 's2', name: words.gateways, cidr: second, mode: 'routed', dhcp: options(second, domainOf(t), cidr, 'routed') }], groups: [{ id: 'p1', name: words.group, subnet: 's1', quota: 50, full: false }, { id: GATEWAYS, name: words.gateways, subnet: 's2', quota: 1000, full: false }], users: [{ id: 'u1', name: words.owner, group: 'p1', role: 'owner', on: true }], servers: [{ id: 'v1', name: `${slug(name).slice(0, 12)}-1`, city, proto: 'udp', port: 1194, address: publicIp(w.seq + 90), max: 100, state: 'up' }] };
  return { ...w, seq: w.seq + 1, tenants: [...w.tenants, note(w, made, 'tenantAdded', { a: name.trim(), b: cidr })] };
}
export const setTenant = (w: World, tid: string, now: boolean) => edit(w, tid, (t) => { const next = note(w, { ...t, on: now, devices: now ? t.devices : t.devices.map((d) => wait(w, d)) }, now ? 'resumed' : 'suspended', { a: t.name }); return now ? again(w, next) : next; });

/** What somebody tries this second: always the same for the same second, so the demo can be tested. */
function attempt(w: World, t: Tenant, second: number, turn: number): Tenant {
  const people = online(t).filter((d) => !d.behind), there = t.machines.filter((m) => ['on', 'banned'].includes(presence(t, m)) && gatewayOf(t, m).session), out = t.bans.filter((b) => b.kind === 'device' && !t.devices.find((d) => d.id === b.ref)?.behind);
  const n = hash(`${t.id}${second}/${turn}`), all = [...people, ...there];
  // Now and then somebody who is kept out knocks again; that is written down too.
  if (out.length && n % 11 === 0) { const b = out[n % out.length]; return seen(w, t, { kind: 'device', ref: b.ref, name: b.name, via: null, to: 'any', dest: t.servers[0]?.name ?? '', service: 'any', allow: false, why: 'ban' }); }
  if (!all.length) return t;
  const who = all[n % all.length], machine = 'gateway' in who, from = machine ? `gateway:${who.gateway}` : sourceOf(t, who), near = targets(t).filter((x) => x !== 'internet' && x !== from), names = Object.keys(SITES);
  // The internet is only reached through here by whoever sends everything into the tunnel, and by machines whose router this is. The others still ask names here.
  const through = machine ? gatewayOf(t, who).behind.mode === 'bridged' : groupOf(t, who).full, asks = through || !machine, site = machine ? 'updates.example' : names[(n >> 4) % names.length];
  const base = { kind: machine ? 'machine' : 'device', ref: who.id, name: who.name, via: machine ? gatewayOf(t, who).name : null } as const;
  if (asks && (n % 5 < 3 || !near.length)) {
    const { allow, rule } = mayReach(t, from, 'internet', 'web'), open = mayOpen(t, from, site), web = { ...base, to: 'internet', dest: site, service: 'web' } as const;
    if (machine && banOf(t, who.id)) return seen(w, t, { ...web, allow: false, why: 'ban' });
    if (!open.allow) return seen(w, t, { ...web, allow: false, why: 'filter', category: open.by ?? undefined });
    if (through) return seen(w, hit(t, rule), { ...web, allow, why: rule ? 'rule' : 'none', rule: rule?.id });
  }
  if (!near.length) return t;
  // Most try what they are there for; now and then somebody tries a door that is shut.
  const open = near.flatMap((x) => reaches(t, from, x).map((s) => [x, s] as const)), odd = n % 9 === 0, pick = open[(n >> 3) % Math.max(1, open.length)];
  if (!odd && !pick) return t;
  const [to, service] = odd ? [near[(n >> 3) % near.length], SERVICES[1 + ((n >> 5) % (SERVICES.length - 1))]] : pick, { allow, rule } = mayReach(t, from, to, service), dest = inner(t, to, n);
  if (!dest) return t;
  return machine && banOf(t, who.id) ? seen(w, t, { ...base, to, dest, service, allow: false, why: 'ban' }) : seen(w, hit(t, rule), { ...base, to, dest, service, allow, why: rule ? 'rule' : 'none', rule: rule?.id });
}
const hit = (t: Tenant, rule: Rule | null): Tenant => (rule ? { ...t, rules: swap(t.rules, rule.id, (r) => ({ ...r, hits: r.hits + 1 })) } : t);
/** What stands behind a routed gateway is only known once it speaks: a new LAN fills up while one looks at it. */
function notice(t: Tenant, second: number): Tenant {
  const g = second % 4 ? undefined : gateways(t).find((x) => x.session && x.behind.mode === 'routed' && t.machines.filter((m) => m.gateway === x.id).length < 3);
  if (!g || g.behind.mode !== 'routed') return t;
  const b = sure(g.behind.lan), have = t.machines.filter((m) => m.gateway === g.id), address = show(b.from + 1 + ((hash(g.id) + have.length * 7) % Math.max(1, usable(b))));
  return have.some((m) => m.ip === address) ? t : { ...t, machines: [...t.machines, { id: `${g.id}/${address}`, gateway: g.id, name: address, ip: address, mac: null, until: null, rate: 0.1, used: 0, back: 0 }] };
}
/** The address of somebody who is there now: a machine behind that gateway, or a device of that group. */
const inner = (t: Tenant, to: Target, n: number): string | undefined => { const one = to.split(':')[1], list = to.startsWith('gateway:') ? present(t).filter((m) => m.gateway === one).map((m) => seenIp(t, m)) : clients(t).filter((d) => d.session && groupOf(t, d).id === one).map((d) => d.ip!); return list[n % Math.max(1, list.length)]; };
const seen = (w: World, t: Tenant, f: Omit<Flow, 'id' | 'at'>): Tenant => ({ ...t, flows: [{ ...f, id: String(Number(t.flows[0]?.id ?? 0) + 1), at: w.now }, ...t.flows].slice(0, 400) });

/** One second. */
export function tick(w: World): World {
  const now = w.now + 1000, second = Math.round((now - w.start) / 1000), wave = (h: number) => 1.2 + Math.sin(second / (5 + (h % 7)) + h) + 0.4 * Math.sin(second / 2 + h);
  let next: World = { ...w, now };
  next = { ...next, tenants: next.tenants.map((t) => {
    let down = 0, up = 0;
    const empty: string[] = [], ended = t.bans.filter((b) => b.until !== null && b.until <= now).map((b) => b.ref);
    let out: Tenant = ended.length ? { ...t, bans: t.bans.filter((b) => !ended.includes(b.ref)), devices: t.devices.map((d) => (ended.includes(d.id) && d.last ? { ...d, back: now } : d)) } : t;
    const machines = out.machines.map((m): Machine => {
      const lease = m.until !== null ? (t.subnets.find((s) => { const b = gatewayOf(t, m).behind; return b.mode === 'bridged' && s.id === b.subnet; })?.dhcp.lease ?? 3600) * 1000 : 0, back = m.back > now ? m.back : 0, there = presence(out, { ...m, back }) === 'on', h = hash(m.id), rate = there ? Math.max(0.1, Math.round(((h % 40) / 10) * wave(h) * 10) / 10) : 0;
      // A machine asks again after half of its time, so a lease only ends when the machine is gone.
      return { ...m, back, rate, used: m.used + rate / 8000, until: m.until === null ? null : there && m.until - now < lease / 2 ? now + lease : m.until };
    });
    const devices = out.devices.map((d) => {
      if (!d.session) return d;
      // Whatever comes from behind a gateway goes through its tunnel.
      const limit = groupOf(t, d).quota, h = hash(d.id + d.name), carried = machines.reduce((n, m) => n + (m.gateway === d.id ? m.rate : 0), 0.1), rate = d.session.slow ? SLOW : d.behind ? Math.round(carried * 10) / 10 : Math.max(0.2, Math.round((((h % 90) / 10) * wave(h) + 0.4) * 10) / 10), used = d.used + rate / 8000, slow = used >= limit;
      down += rate * 0.8; up += rate * 0.2;
      if (slow && !d.session.slow) empty.push(d.name);
      return { ...d, used, session: { ...d.session, rate, slow, rx: d.session.rx + rate / 10, tx: d.session.tx + rate / 40 } };
    });
    out = { ...out, devices, machines, traffic: [...t.traffic, { at: now, down: Math.round(down * 10) / 10, up: Math.round(up * 10) / 10 }].slice(-90) };
    for (const a of empty) out = note(next, out, 'quota', { a, by: 'system', alert: 'warning' });
    return t.on ? attempt(next, attempt(next, notice(out, second), second, 0), second, 1) : out;
  }) };
  // Thrown out, or let in again: the client dials by itself, and is asked everything again.
  for (const t of next.tenants) for (const d of t.devices) if (d.back && d.back <= now && !d.session) next = connect(next, t.id, d.id, d.last?.city ?? 'berlin');
  return next;
}
