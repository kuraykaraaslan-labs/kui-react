// The three made-up companies the demo opens with.
import { addDevice, connect, domainOf, options, plug, saveSettings, tick, type City, type Device, type Dns, type Gateway, type Group, type Os, type Plan, type Rule, type Site, type Tenant, type User, type World } from './world';

type Seed = {
  id: string; name: string; plan: Plan; block: string; subnets: [string, string, string][]; gateways: [string, City, Gateway['proto'], number, number][]; sites: Omit<Site, 'id'>[]; groups: Omit<Group, 'id'>[];
  /** Name, group (its place in the list), role, and the devices: name, system, used GB, days left, city when online, hours ago when not. */
  people: [string, number, User['role'], [string, Os, number, number, City | null, City?, number?][]][];
  rules: Omit<Rule, 'on'>[]; records: Dns['records']; zones: Dns['zones']; machines: [number, string, string][]; reservations: [number, string, string, string][];
};
export type Names = Record<'office' | 'drivers' | 'machines' | 'partners' | 'doctors' | 'desk' | 'everyone' | 'headOffice' | 'warehouse' | 'depot' | 'clinicNorth' | 'clinicSouth' | 'studio' | 'printer' | 'scanner' | 'gate' | 'camera' | 'files', string>;

const seeds = (n: Names): Seed[] => [
  {
    id: 'kestrel', name: 'Kestrel Freight', plan: 'enterprise', block: '100.64.0.0/20',
    subnets: [['s1', n.office, '100.64.0.0/25'], ['s2', n.drivers, '100.64.1.0/24'], ['s3', n.machines, '100.64.2.0/26'], ['s4', n.partners, '100.64.2.128/28']],
    gateways: [['ams-1', 'amsterdam', 'udp', 1194, 250], ['vie-1', 'vienna', 'udp', 1194, 250], ['lis-1', 'lisbon', 'tcp', 443, 120]],
    sites: [{ name: n.headOffice, city: 'berlin', lan: '10.10.0.0/22', seen: '10.10.0.0/22', up: true }, { name: n.warehouse, city: 'prague', lan: '192.168.1.0/24', seen: '192.168.1.0/24', up: true }, { name: n.depot, city: 'porto', lan: '192.168.1.0/24', seen: '10.200.0.0/24', up: true }],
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
    rules: [{ id: 'r1', from: 'group:p3', to: 'site:o2', service: 'web', allow: true }, { id: 'r2', from: 'group:p3', to: 'any', service: 'any', allow: false }, { id: 'r3', from: 'group:p1', to: 'any', service: 'any', allow: true }, { id: 'r4', from: 'group:p2', to: 'site:o1', service: 'web', allow: true }, { id: 'r5', from: 'group:p2', to: 'site:o2', service: 'print', allow: true }, { id: 'r6', from: 'group:p2', to: 'internet', service: 'web', allow: true }],
    records: [{ name: 'files', ip: '10.10.0.20' }, { name: 'stock', ip: '192.168.1.15' }], zones: [{ domain: 'corp.kestrel.example', server: '10.10.0.2' }],
    machines: [[2, '02:4b:46:00:10:01', `${n.scanner} 1`], [2, '02:4b:46:00:10:02', `${n.scanner} 2`], [2, '02:4b:46:00:10:07', n.gate], [2, '02:4b:46:00:10:21', `${n.camera} 1`], [2, '02:4b:46:00:10:22', `${n.camera} 2`], [2, '02:4b:46:00:20:01', n.printer]],
    reservations: [[2, '02:4b:46:00:20:01', '100.64.2.5', n.printer], [2, '02:4b:46:00:20:02', '100.64.2.6', `${n.printer} 2`]],
  },
  {
    id: 'alder', name: 'Alder Clinics', plan: 'business', block: '100.64.16.0/21',
    subnets: [['s1', n.doctors, '100.64.16.0/25'], ['s2', n.desk, '100.64.16.128/26'], ['s3', n.machines, '100.64.17.0/27']],
    gateways: [['mil-1', 'milan', 'udp', 1194, 100], ['vie-2', 'vienna', 'tcp', 443, 100]],
    // The same addresses as an office of the first company: they never meet, so that is fine.
    sites: [{ name: n.clinicNorth, city: 'milan', lan: '192.168.1.0/24', seen: '192.168.1.0/24', up: true }, { name: n.clinicSouth, city: 'vienna', lan: '192.168.10.0/24', seen: '192.168.10.0/24', up: false }],
    groups: [{ name: n.doctors, subnet: 's1', quota: 80, full: true }, { name: n.desk, subnet: 's2', quota: 30, full: false }],
    people: [['Clara Rossi', 0, 'owner', [['clara-laptop', 'macos', 40.2, 88, 'milan']]], ['Felix Huber', 0, 'member', [['felix-tablet', 'ios', 11.6, 41, 'vienna']]], ['Nina Berg', 1, 'admin', [['desk-north', 'windows', 6.3, 190, 'milan'], ['desk-south', 'windows', 4.8, 190, null, 'vienna', 3]]]],
    rules: [{ id: 'r1', from: 'group:p1', to: 'any', service: 'any', allow: true }, { id: 'r2', from: 'group:p2', to: 'site:o1', service: 'web', allow: true }, { id: 'r3', from: 'group:p2', to: 'site:o1', service: 'print', allow: true }],
    records: [{ name: 'images', ip: '192.168.1.40' }], zones: [], machines: [[2, '02:41:43:00:00:31', n.scanner], [2, '02:41:43:00:00:32', n.printer]], reservations: [],
  },
  {
    id: 'marlow', name: 'Marlow Studio', plan: 'team', block: '100.64.24.0/23',
    subnets: [['s1', n.everyone, '100.64.24.0/26']], gateways: [['ber-1', 'berlin', 'udp', 443, 50]], sites: [{ name: n.studio, city: 'berlin', lan: '10.0.0.0/24', seen: '10.0.0.0/24', up: true }], groups: [{ name: n.everyone, subnet: 's1', quota: 200, full: false }],
    people: [['Ines Marlow', 0, 'owner', [['ines-studio', 'macos', 122.5, 300, 'berlin']]], ['Oskar Lind', 0, 'member', [['oskar-laptop', 'linux', 64, 300, 'oslo']]]],
    rules: [{ id: 'r1', from: 'any', to: 'any', service: 'any', allow: true }], records: [{ name: 'files', ip: '10.0.0.10' }], zones: [], machines: [], reservations: [],
  },
];

export function start(now: number, names: Names): World {
  const from = now - 90_000;
  let w: World = { now: from, start: from, seq: 100, tenants: [] };
  const wanted = seeds(names);
  for (const s of wanted) {
    const t: Tenant = {
      id: s.id, name: s.name, plan: s.plan, on: true, block: s.block, leases: [], refused: {}, decisions: [], alerts: [], log: [], traffic: [],
      subnets: s.subnets.map(([id, name, cidr], i) => ({ id, name, cidr, dhcp: { ...options(cidr, domainOf(s)), reservations: s.reservations.filter((r) => r[0] === i).map(([, mac, ip, n]) => ({ mac, ip, name: n })) } })),
      gateways: s.gateways.map(([name, city, proto, port, max], i) => ({ id: `g${i + 1}`, name, city, proto, port, max, state: 'up', address: `${['192.0.2', '198.51.100', '203.0.113'][i % 3]}.${10 + s.block.length * 3 + s.name.length + i}` })),
      sites: s.sites.map((x, i) => ({ ...x, id: `o${i + 1}` })), groups: s.groups.map((g, i) => ({ ...g, id: `p${i + 1}` })),
      users: s.people.map(([name, g, role], i) => ({ id: `u${i + 1}`, name, group: `p${g + 1}`, role, on: true })), devices: [], rules: s.rules.map((r) => ({ ...r, on: true })),
      dns: { servers: ['192.0.2.53', '198.51.100.53'], zones: s.zones, records: s.records, block: true }, settings: { mfa: true, travel: true, rekey: 60, mtu: 1420, keep: 365 },
    };
    w = { ...w, tenants: [...w.tenants, t] };
    s.people.forEach(([, , , devices], i) => { for (const [name, os] of devices) w = addDevice(w, s.id, { name, os, user: `u${i + 1}` }); });
    const facts = s.people.flatMap((p) => p[3]);
    const set = (change: (d: Device, f: (typeof facts)[number], i: number) => Device) => { w = { ...w, tenants: w.tenants.map((x) => (x.id === s.id ? { ...x, devices: x.devices.map((d, i) => change(d, facts[i], i)) } : x)) }; };
    set((d, f) => ({ ...d, used: f[2], until: now + f[3] * 86400e3 }));
    for (const d of w.tenants.at(-1)!.devices) { const f = facts.find((x) => x[0] === d.name)!; w = connect(w, s.id, d.id, f[4] ?? f[5]!); }
    // The ones online have been so for a while; the others have left some hours ago.
    set((d, f, i) => (f[4] ? { ...d, session: d.session && { ...d.session, since: now - (17 + i * 23) * 60e3, rx: 40 + i * 57, tx: 9 + i * 11 } } : { ...d, session: null, last: { city: f[5]!, at: now - f[6]! * 3600e3 } }));
    for (const [i, mac, name] of s.machines) w = plug(w, s.id, `s${i + 1}`, mac, name).world;
    w = saveSettings(w, s.id, {});
  }
  for (let i = 0; i < 90; i++) w = tick(w);
  // What the morning left behind.
  return { ...w, start: now, tenants: w.tenants.map((t) => {
    const soon = t.devices.filter((d) => d.until - now < 14 * 86400e3), dead = t.sites.filter((s) => !s.up);
    const alerts = [...dead.map((s, i) => ({ id: `site${i}`, at: now - 47 * 60e3, by: 'system' as const, kind: 'siteDown' as const, a: s.name, severity: 'critical' as const, open: true })), ...soon.map((d, i) => ({ id: `cert${i}`, at: now - 3 * 3600e3, by: 'system' as const, kind: 'certSoon' as const, a: d.name, n: Math.round((d.until - now) / 86400e3), severity: 'warning' as const, open: true }))];
    return { ...t, alerts: [...t.alerts, ...alerts], log: t.log.filter((e) => e.kind !== 'deviceAdded' && e.kind !== 'settingsSaved') };
  }) };
}
