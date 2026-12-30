// The three made-up companies the demo opens with.
import { addDevice, addGateway, ban, connect, domainOf, GATEWAYS, gateways, options, plug, saveSettings, tenant, tick, type City, type Device, type Dns, type Filter, type Group, type Mode, type Os, type Plan, type Rule, type Server, type Tenant, type User, type World } from './world';

/** Name, group (its place in the list), role, and the devices: name, system, used GB, days left, city when online, city and hours ago when not. */
type Person = [string, number, User['role'], [string, Os, number, number, City | null, City?, number?][]];
/** Its LAN when routed, or the bridged subnet its machines join; `away`: hours since it was last there. Machines: name, address (routed) or MAC (bridged). */
type Router = { name: string; city: City; lan?: string; subnet?: string; used: number; days: number; away?: number; machines: [string, string][] };
type Seed = {
  id: string; name: string; plan: Plan; block: string; subnets: [string, string, string, Mode][]; servers: [string, City, Server['proto'], number, number][]; routers: Router[]; groups: Omit<Group, 'id'>[]; people: Person[];
  /** `gateway:<n>` is the n-th of `routers`, from one. */
  rules: Omit<Rule, 'on' | 'hits'>[]; filter: Filter; records: Dns['records']; zones: Dns['zones']; reservations: [string, string, string, string][]; banned?: string;
};
export type Names = Record<'office' | 'drivers' | 'machines' | 'partners' | 'doctors' | 'desk' | 'everyone' | 'gateways' | 'headOffice' | 'warehouse' | 'depot' | 'yard' | 'clinicNorth' | 'clinicSouth' | 'lab' | 'studio' | 'printer' | 'scanner' | 'gate' | 'camera' | 'files' | 'stock' | 'terminal' | 'images', string>;

const seeds = (n: Names): Seed[] => [
  {
    id: 'kestrel', name: 'Kestrel Freight', plan: 'enterprise', block: '100.64.0.0/20',
    subnets: [['s1', n.office, '100.64.0.0/25', 'routed'], ['s2', n.drivers, '100.64.1.0/24', 'routed'], ['s3', n.machines, '100.64.2.0/26', 'bridged'], ['s4', n.partners, '100.64.2.128/28', 'routed'], ['s5', n.gateways, '100.64.2.64/28', 'routed']],
    servers: [['ams-1', 'amsterdam', 'udp', 1194, 250], ['vie-1', 'vienna', 'udp', 1194, 250], ['lis-1', 'lisbon', 'tcp', 443, 120]],
    routers: [
      { name: n.headOffice, city: 'berlin', lan: '10.10.0.0/22', used: 214, days: 240, machines: [[n.files, '10.10.0.20'], [n.printer, '10.10.0.31'], [`${n.camera} 1`, '10.10.1.12']] },
      { name: n.warehouse, city: 'prague', lan: '192.168.1.0/24', used: 96, days: 240, machines: [[n.stock, '192.168.1.15'], [`${n.printer} 2`, '192.168.1.31'], [`${n.terminal} 1`, '192.168.1.40']] },
      // The same addresses as the warehouse: the others reach it under a range that stands in for them.
      { name: n.depot, city: 'porto', lan: '192.168.1.0/24', used: 41, days: 240, machines: [[`${n.terminal} 2`, '192.168.1.15'], [`${n.terminal} 3`, '192.168.1.40'], [`${n.camera} 2`, '192.168.1.60']] },
      { name: n.yard, city: 'vienna', subnet: 's3', used: 58, days: 240, machines: [[`${n.scanner} 1`, '02:4b:46:00:10:01'], [`${n.scanner} 2`, '02:4b:46:00:10:02'], [n.gate, '02:4b:46:00:10:07'], [`${n.camera} 3`, '02:4b:46:00:10:21'], [`${n.camera} 4`, '02:4b:46:00:10:22'], [`${n.printer} 3`, '02:4b:46:00:20:01']] },
    ],
    groups: [{ name: n.office, subnet: 's1', quota: 60, full: false }, { name: n.drivers, subnet: 's2', quota: 20, full: true }, { name: n.partners, subnet: 's4', quota: 5, full: false }],
    people: [
      ['Mira Sousa', 0, 'owner', [['mira-laptop', 'macos', 12.4, 212, null, 'porto', 15], ['mira-phone', 'ios', 3.1, 212, 'porto']]],
      ['Jonas Weber', 0, 'admin', [['jonas-desktop', 'linux', 21.7, 9, 'berlin']]],
      ['Ada Gruber', 0, 'member', [['ada-laptop', 'windows', 8.9, 148, 'vienna']]],
      ['Piotr Nowak', 0, 'member', [['piotr-laptop', 'windows', 31.2, 301, 'warsaw']]],
      ['Lena Dahl', 1, 'member', [['truck-07', 'android', 18.9, 90, 'oslo']]],
      ['Tomas Novak', 1, 'member', [['truck-12', 'android', 9.4, 90, 'prague']]],
      ['Ruben Alves', 1, 'member', [['truck-15', 'android', 19.998, 90, 'madrid']]],
      ['Elif Kaya', 1, 'member', [['truck-21', 'android', 2.2, 90, null, 'milan', 7]]],
      ['Sam Reed', 2, 'member', [['sam-tablet', 'ios', 1.1, 26, 'lisbon']]],
    ],
    rules: [{ id: 'r1', from: 'group:p3', to: 'gateway:2', service: 'web', allow: true }, { id: 'r2', from: 'group:p3', to: 'any', service: 'any', allow: false }, { id: 'r3', from: 'group:p1', to: 'any', service: 'any', allow: true }, { id: 'r4', from: 'group:p2', to: 'gateway:1', service: 'web', allow: true }, { id: 'r5', from: 'group:p2', to: 'gateway:2', service: 'print', allow: true }, { id: 'r6', from: 'group:p2', to: 'internet', service: 'web', allow: true }, { id: 'r7', from: 'gateway:2', to: 'gateway:1', service: 'db', allow: true }, { id: 'r8', from: 'gateway:4', to: 'gateway:2', service: 'any', allow: true }, { id: 'r9', from: 'gateway:4', to: 'internet', service: 'web', allow: true }],
    filter: { categories: ['malware', 'phishing', 'adult', 'gambling'], allow: ['maps.example'], deny: ['free-films.example'], own: { 'group:p2': { mode: 'own', categories: ['malware', 'phishing', 'adult', 'gambling', 'social', 'streaming'] } } },
    records: [{ name: 'files', ip: '10.10.0.20' }, { name: 'stock', ip: '192.168.1.15' }], zones: [{ domain: 'corp.kestrel.example', server: '10.10.0.2' }],
    reservations: [['s3', '02:4b:46:00:20:01', '100.64.2.5', `${n.printer} 3`], ['s3', '02:4b:46:00:20:02', '100.64.2.6', `${n.printer} 4`]], banned: `${n.camera} 4`,
  },
  {
    id: 'alder', name: 'Alder Clinics', plan: 'business', block: '100.64.16.0/21',
    subnets: [['s1', n.doctors, '100.64.16.0/25', 'routed'], ['s2', n.desk, '100.64.16.128/26', 'routed'], ['s3', n.machines, '100.64.17.0/27', 'bridged'], ['s4', n.gateways, '100.64.17.32/28', 'routed']],
    servers: [['mil-1', 'milan', 'udp', 1194, 100], ['vie-2', 'vienna', 'tcp', 443, 100]],
    routers: [
      // The same addresses as a LAN of the first company: the two never meet, so nothing has to stand in.
      { name: n.clinicNorth, city: 'milan', lan: '192.168.1.0/24', used: 130, days: 71, machines: [[n.images, '192.168.1.40'], [n.printer, '192.168.1.41'], [`${n.terminal} 1`, '192.168.1.50']] },
      { name: n.clinicSouth, city: 'vienna', lan: '192.168.10.0/24', used: 88, days: 71, away: 0.8, machines: [[n.printer, '192.168.10.41'], [`${n.terminal} 2`, '192.168.10.50'], [`${n.terminal} 3`, '192.168.10.51']] },
      { name: n.lab, city: 'milan', subnet: 's3', used: 22, days: 71, machines: [[`${n.scanner} 1`, '02:41:43:00:00:31'], [`${n.scanner} 2`, '02:41:43:00:00:32']] },
    ],
    groups: [{ name: n.doctors, subnet: 's1', quota: 80, full: true }, { name: n.desk, subnet: 's2', quota: 30, full: false }],
    people: [['Clara Rossi', 0, 'owner', [['clara-laptop', 'macos', 40.2, 88, 'milan']]], ['Felix Huber', 0, 'member', [['felix-tablet', 'ios', 11.6, 41, 'vienna']]], ['Nina Berg', 1, 'admin', [['desk-north', 'windows', 6.3, 190, 'milan'], ['desk-south', 'windows', 4.8, 190, null, 'vienna', 3]]]],
    rules: [{ id: 'r1', from: 'group:p1', to: 'any', service: 'any', allow: true }, { id: 'r2', from: 'group:p2', to: 'gateway:1', service: 'web', allow: true }, { id: 'r3', from: 'group:p2', to: 'gateway:1', service: 'print', allow: true }, { id: 'r4', from: 'gateway:3', to: 'gateway:1', service: 'any', allow: true }],
    filter: { categories: ['malware', 'phishing', 'ads'], allow: [], deny: [], own: { 'gateway:3': { mode: 'own', categories: ['malware', 'phishing', 'ads', 'adult', 'gambling', 'social', 'streaming'] } } }, records: [{ name: 'images', ip: '192.168.1.40' }], zones: [], reservations: [],
  },
  {
    id: 'marlow', name: 'Marlow Studio', plan: 'team', block: '100.64.24.0/23',
    subnets: [['s1', n.everyone, '100.64.24.0/26', 'routed'], ['s2', n.gateways, '100.64.24.64/28', 'routed']], servers: [['ber-1', 'berlin', 'udp', 443, 50]],
    routers: [{ name: n.studio, city: 'berlin', lan: '10.0.0.0/24', used: 310, days: 300, machines: [[n.files, '10.0.0.10'], [n.printer, '10.0.0.21'], [n.camera, '10.0.0.30']] }], groups: [{ name: n.everyone, subnet: 's1', quota: 200, full: false }],
    people: [['Ines Marlow', 0, 'owner', [['ines-studio', 'macos', 122.5, 300, 'berlin']]], ['Oskar Lind', 0, 'member', [['oskar-laptop', 'linux', 64, 300, 'oslo']]]],
    rules: [{ id: 'r1', from: 'any', to: 'any', service: 'any', allow: true }], filter: { categories: ['malware', 'phishing'], allow: [], deny: [], own: {} }, records: [{ name: 'files', ip: '10.0.0.10' }], zones: [], reservations: [],
  },
];

const HOUR = 3600e3, DAY = 24 * HOUR;
export function start(now: number, names: Names): World {
  const from = now - 90_000;
  let w: World = { now: from, start: from, seq: 100, tenants: [] };
  for (const s of seeds(names)) {
    const change = (how: (t: Tenant) => Tenant) => { w = { ...w, tenants: w.tenants.map((t) => (t.id === s.id ? how(t) : t)) }; }, change1 = (name: string, how: (d: Device) => Device) => change((t) => ({ ...t, devices: t.devices.map((d) => (d.name === name ? how(d) : d)) }));
    const own = s.subnets.find((x) => x[1] === names.gateways)![0];
    w = { ...w, tenants: [...w.tenants, {
      id: s.id, name: s.name, plan: s.plan, on: true, block: s.block, refused: {}, decisions: [], flows: [], alerts: [], log: [], traffic: [], devices: [], machines: [], bans: [], rules: [],
      subnets: s.subnets.map(([id, name, cidr, mode]) => ({ id, name, cidr, mode, dhcp: { ...options(cidr, domainOf(s), s.block, mode), reservations: s.reservations.filter((r) => r[0] === id).map(([, mac, ip, n]) => ({ mac, ip, name: n })) } })),
      servers: s.servers.map(([name, city, proto, port, max], i) => ({ id: `v${i + 1}`, name, city, proto, port, max, state: 'up', address: `${['192.0.2', '198.51.100', '203.0.113'][i % 3]}.${10 + s.block.length * 3 + s.name.length + i}` })),
      groups: [...s.groups.map((g, i) => ({ ...g, id: `p${i + 1}` })), { id: GATEWAYS, name: names.gateways, subnet: own, quota: 2000, full: false }],
      users: s.people.map(([name, g, role], i) => ({ id: `u${i + 1}`, name, group: `p${g + 1}`, role, on: true })),
      dns: { servers: ['192.0.2.53', '198.51.100.53'], zones: s.zones, records: s.records }, filter: s.filter, settings: { mfa: true, travel: true, rekey: 60, mtu: 1420, keep: 365 },
    }] };
    s.people.forEach(([, , , devices], i) => { for (const [name, os] of devices) w = addDevice(w, s.id, { name, os, user: `u${i + 1}` }); });
    for (const x of s.routers) w = addGateway(w, s.id, { name: x.name, mode: x.lan ? 'routed' : 'bridged', lan: x.lan ?? '', subnet: x.subnet ?? '' });
    const all = gateways(tenant(w, s.id)), real = (x: string) => x.replace(/^gateway:(\d+)$/, (_, n: string) => `gateway:${all[Number(n) - 1].id}`);
    change((t) => ({ ...t, rules: s.rules.map((x) => ({ ...x, from: real(x.from), to: real(x.to), on: true, hits: 0 })), filter: { ...s.filter, own: Object.fromEntries(Object.entries(s.filter.own).map(([k, v]) => [real(k), v])) } }));
    // Everyone connects once. The ones online have been so for a while; the others left some hours ago.
    const facts = [...s.people.flatMap((p) => p[3]).map(([name, , used, days, city, was, ago]) => ({ name, used, days, city: city ?? was!, ago })), ...s.routers.map((x) => ({ name: x.name, used: x.used, days: x.days, city: x.city, ago: x.away }))];
    for (const f of facts) { change1(f.name, (d) => ({ ...d, used: f.used, until: now + f.days * DAY })); w = connect(w, s.id, tenant(w, s.id).devices.find((d) => d.name === f.name)!.id, f.city); }
    facts.forEach((f, i) => change1(f.name, (d) => (f.ago ? { ...d, session: null, last: { city: f.city, at: now - f.ago * HOUR } } : { ...d, session: d.session && { ...d.session, since: now - (17 + i * 23) * 60e3, rx: 40 + i * 57, tx: 9 + i * 11 } })));
    s.routers.forEach((x, i) => { for (const [name, where] of x.machines) if (x.subnet) w = plug(w, s.id, all[i].id, where, name).world; else change((t) => ({ ...t, machines: [...t.machines, { id: `${all[i].id}/${where}`, gateway: all[i].id, name, ip: where, mac: null, until: null, rate: 0.1, used: 0, back: 0 }] })); });
    change((t) => ({ ...t, machines: t.machines.map((m, i) => ({ ...m, used: 0.4 + ((i * 37) % 90) / 10 })) }));
    if (s.banned) w = ban(w, s.id, 'machine', tenant(w, s.id).machines.find((m) => m.name === s.banned)!.id, null);
    w = saveSettings(w, s.id, {});
  }
  for (let i = 0; i < 90; i++) w = tick(w);
  // What the morning left behind.
  return { ...w, start: now, tenants: w.tenants.map((t) => {
    const soon = t.devices.filter((d) => d.until - now < 14 * DAY), dead = gateways(t).filter((g) => !g.session);
    const alerts = [...dead.map((g, i) => ({ id: `away${i}`, at: g.last!.at, by: 'system' as const, kind: 'gatewayAway' as const, a: g.name, severity: 'critical' as const, open: true })), ...soon.map((d, i) => ({ id: `cert${i}`, at: now - 3 * HOUR, by: 'system' as const, kind: 'certSoon' as const, a: d.name, n: Math.round((d.until - now) / DAY), severity: 'warning' as const, open: true }))];
    return { ...t, alerts: [...t.alerts, ...alerts], log: t.log.filter((e) => !['deviceAdded', 'gatewayAdded', 'settingsSaved'].includes(e.kind)) };
  }) };
}
