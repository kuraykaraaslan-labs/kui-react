import { describe, expect, it } from 'vitest';
import { block, layout, mac, mask, nextFree, sure, write } from './net';
import { archive, check, type Trick } from './record';
import { start, type Names } from './start';
import { addDevice, addGateway, addGroup, addresses, addRule, addServer, addSubnet, addTenant, addUser, ban, banOf, checkDhcp, checkGateway, checkReservation, checkServer, checkSite, checkSubnet, clients, connect, freeSubnet, gateways, homeOf, kick, leasesOf, mayOpen, mayReach, moveRule, nft, online, on, plug, presence, present, profile, pushed, regroup, removeGateway, removeSubnet, resolve, revoke, routes, saveDhcp, saveFilter, seenIp, serverConf, setServer, setTenant, setUser, tenant, through, tick, translation, unban, usage, type City, type World } from './world';

const names = new Proxy({}, { get: (_, k) => String(k) }) as Names;
const NOW = Date.UTC(2026, 0, 5, 9);
const open = () => start(NOW, names);
const K = 'kestrel', of = (w: World, name: string, t = K) => tenant(w, t).devices.find((d) => d.name === name)!;
const gate = (w: World, name: string, t = K) => gateways(tenant(w, t)).find((g) => g.name === name)!, machine = (w: World, name: string, t = K) => tenant(w, t).machines.find((m) => m.name === name)!;
const last = (w: World, t = K) => tenant(w, t).decisions[0];
const run = (w: World, n: number) => { for (let i = 0; i < n; i++) w = tick(w); return w; };

describe('addresses', () => {
  it('reads blocks strictly', () => {
    expect(block('10.0.0.0/24')).toMatchObject({ prefix: 24 }); expect(write(sure('255.255.255.0/24'))).toBe('255.255.255.0/24');
    for (const bad of ['10.0.0.1/24', '10.0.0/24', '10.0.0.256/32', '10.0.0.0', '10.0.0.0/33', '010.0.0.0/8', '10.0.0.0/8/8', '']) expect(block(bad)).toBeNull();
    expect(mask(26)).toBe('255.255.255.192'); expect(mac('02-AA-bb-00-11-22')).toBe('02:aa:bb:00:11:22'); expect(mac('02:aa:bb')).toBeNull();
  });
  it('finds the first gap that is big enough, on its own boundary', () => {
    const within = sure('10.0.0.0/24'), taken = [sure('10.0.0.0/27'), sure('10.0.0.64/26')];
    expect(write(nextFree(within, 27, taken)!)).toBe('10.0.0.32/27'); expect(write(nextFree(within, 26, taken)!)).toBe('10.0.0.128/26'); expect(write(nextFree(within, 25, taken)!)).toBe('10.0.0.128/25');
    expect(nextFree(within, 24, taken)).toBeNull(); expect(nextFree(within, 23, [])).toBeNull();
  });
  it('lays a range out without holes or doubles', () => {
    const all = layout(sure('10.0.0.0/24'), [{ block: sure('10.0.0.64/26'), of: 'b' }, { block: sure('10.0.0.0/27'), of: 'a' }]);
    expect(all.map((s) => s.of)).toEqual(['a', null, 'b', null]); expect(all.reduce((n, s) => n + s.to - s.from + 1, 0)).toBe(256);
  });
});

describe('the start', () => {
  it('is the same every time, consistent, and no two addresses are given twice', () => {
    expect(open()).toEqual(open());
    const w = open(), blocks = w.tenants.map((t) => sure(t.block));
    expect(nextFree(sure('100.64.0.0/20'), 20, blocks)).toBeNull();
    for (const t of w.tenants) {
      const ips = [...t.devices.map((d) => d.ip), ...t.machines.map((m) => seenIp(t, m))];
      expect(ips.every(Boolean)).toBe(true); expect(new Set(ips).size).toBe(ips.length);
      for (const s of t.subnets) { expect(checkSubnet({ ...t, subnets: t.subnets.filter((x) => x !== s) }, s.name, s.cidr)).toEqual({}); expect(checkDhcp(s, s.dhcp)).toEqual({}); }
      expect(online(t).every((d) => t.servers.some((g) => g.id === d.session.server))).toBe(true); expect(t.traffic).toHaveLength(90);
    }
    expect(online(tenant(w, K))).toHaveLength(12); expect(clients(tenant(w, K)).filter((d) => d.session)).toHaveLength(8); expect(tenant(w, 'alder').alerts[0]).toMatchObject({ kind: 'gatewayAway', a: 'clinicSouth' });
  });
});

describe('subnets and DHCP', () => {
  it('refuses what lies outside, over another or is too small, and offers what is free', () => {
    const t = tenant(open(), K);
    expect(checkSubnet(t, 'x', '100.64.0.64/26').cidr).toBe('overlap'); expect(checkSubnet(t, 'x', '10.9.0.0/24').cidr).toBe('outside'); expect(checkSubnet(t, 'x', '100.64.3.0/30').cidr).toBe('small'); expect(checkSubnet(t, 'x', '100.64.3.1/24').cidr).toBe('block'); expect(checkSubnet(t, 'OFFICE', '100.64.3.0/24').name).toBe('used');
    expect(freeSubnet(t, 25)).toBe('100.64.0.128/25'); expect(freeSubnet(t, 24)).toBe('100.64.3.0/24');
    const w = addSubnet(open(), K, 'New', '100.64.3.0/24'), s = tenant(w, K).subnets.at(-1)!;
    expect(s.dhcp).toMatchObject({ router: '100.64.0.1', from: '100.64.3.10', to: '100.64.3.254', dns: ['100.64.0.1'], domain: 'kestrel.example' });
    expect(tenant(addSubnet(open(), K, 'Wire', '100.64.4.0/26', 'bridged'), K).subnets.at(-1)!.dhcp).toMatchObject({ router: '100.64.4.1', dns: ['100.64.4.1'] });
  });
  it('keeps a subnet a group or a gateway still uses', () => { let w = open(); for (const s of ['s1', 's3', 's5']) expect(tenant(removeSubnet(w, K, s), K).subnets).toHaveLength(5); w = removeGateway(w, K, gate(w, 'yard').id); expect(tenant(removeSubnet(w, K, 's3'), K).subnets).toHaveLength(4); });
  it('gives the reserved address to its machine, the same one to a known machine, and none twice', () => {
    let w = open();
    const yard = gate(w, 'yard').id;
    expect(machine(w, 'printer 3').ip).toBe('100.64.2.5');
    const a = plug(w, K, yard, '02:00:00:00:00:01', 'x'); w = a.world;
    expect(a.talk.lines.map((l) => l.type)).toEqual(['DISCOVER', 'OFFER', 'REQUEST', 'ACK']); expect(plug(w, K, yard, '02:00:00:00:00:01', 'x').talk.ip).toBe(a.talk.ip);
  });
  it('says nothing when it is off, empty, or the machine said the address was in use', () => {
    let w = open();
    const s = () => tenant(w, K).subnets[2], yard = gate(w, 'yard').id;
    const told = plug(w, K, yard, '02:00:00:00:00:09', 'x', true);
    expect(told.talk.end).toBe('declined'); expect(plug(told.world, K, yard, '02:00:00:00:00:09', 'x').talk.end).toBe('refused'); expect(plug(run(told.world, 601), K, yard, '02:00:00:00:00:09', 'x').talk.end).toBe('given');
    for (let i = 0; usage(tenant(w, K), s()).free; i++) w = plug(w, K, yard, `02:00:00:00:01:${i.toString(16).padStart(2, '0')}`, `m${i}`).world;
    const ips = leasesOf(tenant(w, K), 's3').map((l) => l.ip); expect(new Set(ips).size).toBe(ips.length);
    const none = plug(w, K, yard, '02:00:00:00:02:00', 'late'); expect(none.talk).toMatchObject({ end: 'full', ip: null }); expect(tenant(none.world, K).alerts[0].kind).toBe('full');
    w = saveDhcp(w, K, 's3', { ...s().dhcp, on: false }); expect(plug(w, K, yard, '02:00:00:00:02:01', 'x').talk.end).toBe('off');
  });
  it('checks options and reservations', () => {
    const t = tenant(open(), K), s = t.subnets[2], d = s.dhcp;
    expect(checkDhcp(s, { ...d, from: '100.64.2.60', to: '100.64.2.20' }).to).toBe('range'); expect(checkDhcp(s, { ...d, router: '100.64.2.30' }).router).toBe('taken'); expect(checkDhcp(s, { ...d, to: '100.64.2.63' }).to).toBe('outside'); expect(checkDhcp(s, { ...d, dns: ['x'] }).dns).toBe('ip'); expect(checkDhcp(s, { ...d, lease: 5 }).lease).toBe('number');
    const r = { name: 'x', mac: '02:00:00:00:00:07', ip: '100.64.2.7' };
    expect(checkReservation(t, s, r)).toEqual({}); expect(checkReservation(t, s, { ...r, ip: '100.64.2.5' }).ip).toBe('taken'); expect(checkReservation(t, s, { ...r, ip: '100.64.2.0' }).ip).toBe('outside'); expect(checkReservation(t, s, { ...r, mac: '02:4b:46:00:20:01' }).mac).toBe('macUsed');
  });
  it('knows every address of a subnet', () => { const t = tenant(open(), K), all = addresses(t, t.subnets[2]); expect(all).toHaveLength(64); expect([all[0].use, all[1].use, all[5].use, all[6].use, all[7].use, all[63].use]).toEqual(['name', 'router', 'lease', 'reserved', 'static', 'end']); });
});

describe('servers', () => {
  it('closes the tunnels of one that goes down, has the clients dial the nearest other one, cuts off who finds none, and has them back when one is up', () => {
    let w = open(); const before = online(tenant(w, K)).length;
    expect(on(tenant(w, K), 'v3')).toBeGreaterThan(0);
    w = setServer(w, K, 'v3', 'down'); expect(on(tenant(w, K), 'v3')).toBe(0); expect(online(tenant(w, K)).length).toBeLessThan(before); w = run(w, 8); expect(online(tenant(w, K))).toHaveLength(before);
    w = setServer(w, K, 'v2', 'draining'); expect(on(tenant(w, K), 'v2')).toBeGreaterThan(0);
    w = connect(w, K, of(w, 'truck-21').id, 'vienna'); expect(of(w, 'truck-21').session?.server).toBe('v1');
    w = setServer(run(setServer(w, K, 'v2', 'down'), 8), K, 'v1', 'down'); expect(online(tenant(w, K))).toHaveLength(0); expect(present(tenant(w, K))).toHaveLength(0); expect(tenant(w, K).alerts.some((a) => a.kind === 'dropped')).toBe(true);
    w = connect(w, K, of(w, 'ada-laptop').id, 'vienna'); expect(last(w).steps.at(-1)).toMatchObject({ step: 'server', mark: 'no' });
    w = run(w, 20); expect(online(tenant(w, K))).toHaveLength(0);
    w = run(setServer(w, K, 'v1', 'up'), 8); expect(online(tenant(w, K))).toHaveLength(before + 1);
  });
  it('is not used beyond its room', () => { let w = addServer(open(), K, { name: 'war-1', city: 'warsaw', proto: 'udp', port: 1194, max: 1 }); w = connect(w, K, of(w, 'piotr-laptop').id, 'warsaw'); const g = tenant(w, K).servers.at(-1)!; expect(on(tenant(w, K), g.id)).toBe(1); w = connect(w, K, of(w, 'truck-21').id, 'warsaw'); expect(on(tenant(w, K), g.id)).toBe(1); });
});

describe('gateways', () => {
  const lan = (name: string, l: string) => ({ name, mode: 'routed' as const, lan: l, subnet: '' });
  it('is a client like any other: certificate, tunnel address, server, and a place at the door', () => {
    let w = open(); const g = gate(w, 'warehouse');
    expect(g.ip).toMatch(/^100\.64\.2\.(6|7)\d$/); expect(g.serial).toMatch(/^([0-9A-F]{2}:){3}/); expect(g.session?.server).toBe('v2');
    w = connect(revoke(w, K, g.id), K, g.id, 'prague'); expect(last(w)).toMatchObject({ end: 'out', steps: [{ step: 'server' }, { why: 'revoked' }] });
  });
  it('brings what stands behind it, and takes it away when its tunnel closes', () => {
    let w = open(); const g = gate(w, 'yard'), there = (x: World) => tenant(x, K).machines.filter((m) => m.gateway === g.id).map((m) => presence(tenant(x, K), m));
    expect(there(w).filter((x) => x === 'on')).toHaveLength(5);
    w = kick(w, K, 'device', g.id); expect(there(w)).not.toContain('on'); expect(plug(w, K, g.id, '02:00:00:00:00:01', 'x').talk.end).toBe('cut');
    w = run(w, 8); expect(there(w).filter((x) => x === 'on')).toHaveLength(5);
    expect(tenant(removeGateway(w, K, g.id), K).machines.some((m) => m.gateway === g.id)).toBe(false);
  });
  it('shows a LAN with taken addresses under others, machine by machine; the first one keeps its own', () => {
    let w = open(); expect(gate(w, 'warehouse').behind).toMatchObject({ seen: '192.168.1.0/24' }); expect(gate(w, 'depot').behind).toMatchObject({ lan: '192.168.1.0/24', seen: '100.127.0.0/24' });
    w = addGateway(w, K, lan('Third', '192.168.1.0/24')); const b = gate(w, 'Third').behind;
    expect(b).toMatchObject({ seen: '100.127.1.0/24' }); expect(through(b, '192.168.1.20')).toBe('100.127.1.20'); expect(through(b, '100.127.1.20')).toBe('192.168.1.20'); expect(through(b, '10.1.1.1')).toBeNull(); expect(translation(b)).toContain('dnat ip prefix'); expect(translation(gate(w, 'warehouse').behind)).toBeNull();
    // Nor may a LAN lie over the company's own block.
    w = addGateway(w, K, lan('Inside', '100.64.0.0/24')); expect(gate(w, 'Inside').behind).toMatchObject({ seen: '100.127.2.0/24' });
    w = removeGateway(w, K, gate(w, 'warehouse').id); expect(gate(w, 'depot').behind).toMatchObject({ seen: '100.127.0.0/24' });
    expect(gate(addGateway(open(), K, lan('Own', '192.168.7.0/24')), 'Own').behind).toMatchObject({ seen: '192.168.7.0/24' });
  });
  it('checks a new one', () => { const t = tenant(open(), K); expect(checkGateway(t, lan('Depot', '192.168.1.5/24'))).toEqual({ name: 'used', lan: 'block' }); expect(checkGateway(t, { ...lan('New', ''), mode: 'bridged', subnet: 's1' })).toEqual({ subnet: 'none' }); expect(checkGateway(t, { ...lan('New', ''), mode: 'bridged', subnet: 's3' })).toEqual({}); });
  it('fills a new LAN with what it hears', () => { let w = addGateway(open(), K, lan('Own', '192.168.7.0/29')); const g = gate(w, 'Own'); w = run(connect(w, K, g.id, 'oslo'), 60); const got = tenant(w, K).machines.filter((m) => m.gateway === g.id); expect(got).toHaveLength(3); expect(got.every((m) => /^192\.168\.7\.[1-6]$/.test(m.ip))).toBe(true); });
  it('tells a client its address with the tunnel, not by DHCP', () => { const t = tenant(open(), K); const of1 = (name: string) => { const d = t.devices.find((x) => x.name === name)!; return pushed(t, homeOf(t, d), d).filter((l) => /route|gateway/.test(l)); };
    expect(of1('ada-laptop')).toEqual(['push "route 10.10.0.0 255.255.252.0"', 'push "route 192.168.1.0 255.255.255.0"', 'push "route 100.127.0.0 255.255.255.0"']); expect(of1('sam-tablet')).toEqual(['push "route 192.168.1.0 255.255.255.0"']); expect(of1('truck-07')[0]).toBe('push "redirect-gateway def1"');
    expect(of1('depot')).toContain('iroute 100.127.0.0 255.255.255.0'); expect(pushed(t, t.subnets[2], gate(open(), 'yard'))).toEqual([expect.stringMatching(/^ifconfig-push 100\.64\.2\.\d+ 255\.255\.255\.192$/)]); });
  it('has the gateways of one bridged subnet meet on one server', () => {
    let w = addGateway(open(), K, { name: 'Far yard', mode: 'bridged', lan: '', subnet: 's3' }); const far = gate(w, 'Far yard').id;
    w = connect(w, K, far, 'lisbon'); expect(gate(w, 'Far yard').session?.server).toBe(gate(w, 'yard').session!.server); expect(gate(w, 'Far yard').ip).toMatch(/^100\.64\.2\.([1-5]?\d|6[0-2])$/);
    w = run(setServer(w, K, 'v2', 'down'), 9); expect(gate(w, 'Far yard').session!.server).toBe(gate(w, 'yard').session!.server);
  });
  it('runs a process for the tunnels and another for each bridge, and asks for the code again only after hours', () => {
    const t = tenant(open(), K), conf = serverConf(t, t.servers[0]); expect(conf.match(/^dev .*/gm)).toEqual(['dev tun0', 'dev tap0']); expect(conf).toContain('auth-gen-token 43200 3600 external-auth'); expect(checkServer(t, 'x', 1195).port).toBe('portUsed');
    expect(profile(t, gate(open(), 'yard'))).toContain('dev tap\nremote machines.vpn.kestrel.example 1195 udp'); expect(profile(t, of(open(), 'ada-laptop'))).toContain('remote vpn.kestrel.example 1194 udp\nremote vpn.kestrel.example 443 tcp\n'); expect(profile(t, gate(open(), 'depot'))).not.toContain('auth-user-pass');
  });
});

describe('out and kept out', () => {
  it('lets a kicked client dial again by itself, on the same address', () => { let w = open(); const d = of(w, 'ada-laptop'); w = kick(w, K, 'device', d.id); expect(of(w, 'ada-laptop').session).toBeNull(); w = run(w, 8); expect(of(w, 'ada-laptop')).toMatchObject({ ip: d.ip, back: 0 }); expect(of(w, 'ada-laptop').session).not.toBeNull(); });
  it('keeps a blocked client out until the time is over or somebody lets it in', () => {
    let w = open(); const d = of(w, 'ada-laptop').id;
    w = run(ban(w, K, 'device', d, 1), 50); expect(of(w, 'ada-laptop').session).toBeNull(); w = connect(w, K, d, 'vienna'); expect(last(w).steps.at(-1)).toMatchObject({ why: 'out', mark: 'no' }); w = run(w, 12); expect(of(w, 'ada-laptop').session).not.toBeNull();
    w = run(ban(w, K, 'device', d, null), 300); expect(of(w, 'ada-laptop').session).toBeNull(); expect(last(connect(w, K, d, 'vienna')).steps.at(-1)).toMatchObject({ why: 'banned' });
    w = run(unban(w, K, d), 8); expect(of(w, 'ada-laptop').session).not.toBeNull();
  });
  it('kicks and blocks one machine behind a gateway and leaves the others', () => {
    let w = open(); const m = machine(w, 'scanner 1').id, state = () => presence(tenant(w, K), tenant(w, K).machines.find((x) => x.id === m)!), others = present(tenant(w, K)).length - 1;
    w = kick(w, K, 'machine', m); expect(state()).toBe('back'); expect(nft(tenant(w, K))).toContain(`${tenant(w, K).machines.find((x) => x.id === m)!.ip} timeout 6s`); w = run(w, 7); expect(state()).toBe('on');
    w = ban(w, K, 'machine', m, null); const from = Number(tenant(w, K).flows[0].id); w = run(w, 200); expect(state()).toBe('banned'); expect(present(tenant(w, K))).toHaveLength(others);
    const mine = tenant(w, K).flows.filter((f) => f.ref === m && Number(f.id) > from); expect(mine.length).toBeGreaterThan(0); expect(mine.every((f) => !f.allow && f.why === 'ban')).toBe(true);
    expect(nft(tenant(w, K))).toContain(tenant(w, K).machines.find((x) => x.id === m)!.ip); expect(plug(w, K, gate(w, 'yard').id, m, 'x').talk.end).toBe('banned');
    w = unban(w, K, m); expect(state()).toBe('on'); expect(banOf(tenant(w, K), m)).toBeUndefined();
  });
});

describe('the log', () => {
  it('writes what the firewall and the filter decide, never anything else', () => {
    const w = run(open(), 200);
    for (const t of w.tenants) {
      expect(t.flows.length).toBeGreaterThan(100); expect(new Set(t.flows.map((f) => f.id)).size).toBe(t.flows.length);
      for (const f of t.flows) {
        if (f.why === 'ban') { expect(f.allow).toBe(false); continue; }
        const m = t.machines.find((x) => x.id === f.ref), d = t.devices.find((x) => x.id === f.ref), from = m ? `gateway:${m.gateway}` : `group:${t.users.find((u) => u.id === d!.user)!.group}`;
        if (f.why === 'filter') expect(mayOpen(t, from, f.dest)).toMatchObject({ allow: false, by: f.category }); else expect(mayReach(t, from, f.to, f.service)).toMatchObject({ allow: f.allow, ...(f.rule ? { rule: { id: f.rule } } : { rule: null }) });
      }
    }
    for (const t of w.tenants) expect(t.flows.filter((f) => f.allow).length).toBeGreaterThan(t.flows.length / 2);
    expect(tenant(w, K).rules.reduce((n, r) => n + r.hits, 0)).toBeGreaterThan(0); expect(new Set(tenant(w, K).flows.map((f) => f.why))).toEqual(new Set(['rule', 'none', 'filter', 'ban']));
  });
});

describe('websites', () => {
  it('asks the lists first, then the categories of the group or of the company', () => {
    let w = open(); const t = tenant(w, K);
    expect(mayOpen(t, 'any', 'lucky-casino.example')).toEqual({ allow: false, by: 'gambling' }); expect(mayOpen(t, 'any', 'www.friends.example').allow).toBe(true); expect(mayOpen(t, 'group:p2', 'www.friends.example')).toEqual({ allow: false, by: 'social' }); expect(mayOpen(t, 'any', 'hd.free-films.example')).toEqual({ allow: false, by: 'list' }); expect(mayOpen(t, 'any', 'notfree-films.example').allow).toBe(true);
    w = saveFilter(w, K, { allow: ['lucky-casino.example'], own: { 'group:p3': { mode: 'off', categories: [] } } }); expect(mayOpen(tenant(w, K), 'any', 'lucky-casino.example')).toEqual({ allow: true, by: 'list' }); expect(mayOpen(tenant(w, K), 'group:p3', 'free-codec.example').allow).toBe(true); expect(mayOpen(tenant(w, K), 'group:p2', 'friends.example').allow).toBe(true);
    expect(checkSite(t, 'deny', 'free-films.example')).toBe('used'); expect(checkSite(t, 'deny', 'x')).toBe('domain'); expect(checkSite(t, 'deny', 'x.example')).toBeUndefined();
  });
});

describe('rules', () => {
  it('goes from the top, and says no when nothing fits', () => {
    let w = open(); const t = tenant(w, K), hq = `gateway:${gate(w, 'headOffice').id}`, store = `gateway:${gate(w, 'warehouse').id}`;
    expect(mayReach(t, 'group:p3', store, 'web').allow).toBe(true); expect(mayReach(t, 'group:p3', store, 'ssh')).toMatchObject({ allow: false, rule: { id: 'r2' } }); expect(mayReach(t, 'group:p2', hq, 'ssh')).toEqual({ allow: false, rule: null });
    w = moveRule(w, K, 'r2', -1); expect(mayReach(tenant(w, K), 'group:p3', store, 'web').allow).toBe(false);
    w = addRule(w, K, { from: 'group:p2', to: hq, service: 'ssh', allow: true }); expect(mayReach(tenant(w, K), 'group:p2', hq, 'ssh').allow).toBe(true);
    expect(nft(tenant(w, K))).toContain('ip saddr 100.64.1.0/24 ip daddr 10.10.0.0/22 tcp dport { 22 } counter packets 0 accept'); expect(nft(tenant(w, K))).toContain('policy drop');
  });
  it('tells machines behind a bridged gateway, and groups in one subnet, apart by sets', () => {
    let w = open(); expect(nft(tenant(w, K))).toContain('ip saddr @behind_yard ip daddr 192.168.1.0/24');
    w = addGroup(w, K, { name: 'Night', subnet: 's2', quota: 5, full: false }); const g = tenant(w, K).groups.at(-1)!.id; w = addUser(w, K, { name: 'New', group: g, role: 'member' }); w = addRule(w, K, { from: `group:${g}`, to: 'internet', service: 'any', allow: false }); expect(nft(tenant(w, K))).toContain('ip saddr @group_night ip daddr !='); expect(nft(tenant(w, K))).toContain('ip saddr @group_drivers');
  });
  it('tells a device only of the ranges it may reach', () => { const w = open(), t = tenant(w, K); expect(routes(t, of(w, 'sam-tablet'))).toEqual(['192.168.1.0/24']); expect(routes(t, of(w, 'truck-07'))).toEqual(['10.10.0.0/22', '192.168.1.0/24']); });
});

describe('the door', () => {
  it('lets a device in with the address of last time', () => { let w = open(); const before = of(w, 'mira-laptop').ip; w = connect(w, K, of(w, 'mira-laptop').id, 'porto'); expect(last(w)).toMatchObject({ end: 'in' }); expect(last(w).steps).toHaveLength(6); expect(of(w, 'mira-laptop').ip).toBe(before); });
  it('turns away a trip nobody can make, closes the other tunnel too, and opens again later', () => {
    let w = open(); const d = of(w, 'ada-laptop').id;
    w = connect(w, K, d, 'singapore'); expect(last(w).steps.at(-1)).toMatchObject({ why: 'twice', mark: 'no', city: 'vienna' }); expect(of(w, 'ada-laptop').session).toBeNull();
    w = connect(w, K, d, 'vienna'); expect(last(w).steps.at(-1)).toMatchObject({ why: 'out', mark: 'no' });
    w = run(w, 301); expect(last(w)).toMatchObject({ end: 'in', city: 'vienna' }); expect(of(w, 'ada-laptop').session).not.toBeNull();
  });
  it('knows the speed of the way since last time', () => { const w = open(), go = (city: City) => last(connect(w, K, of(w, 'mira-laptop').id, city)).steps.find((s) => s.step === 'place'); expect(go('singapore')).toMatchObject({ mark: 'ok', why: 'possible' }); const t = kick(w, K, 'device', of(w, 'ada-laptop').id); expect(last(connect(t, K, of(t, 'ada-laptop').id, 'lisbon')).steps.at(-1)).toMatchObject({ why: 'travel', mark: 'no' }); });
  it('is shut for a revoked device, a person switched off and a suspended company', () => {
    const w = open(), d = of(w, 'ada-laptop'), why = (x: World) => last(connect(x, K, d.id, 'vienna')).steps.at(-1)!.why;
    expect(why(revoke(w, K, d.id))).toBe('revoked'); expect(why(setUser(w, K, d.user!, false))).toBe('off');
    const shut = setTenant(w, K, false); expect(why(shut)).toBe('suspended'); expect(online(tenant(shut, K))).toHaveLength(0); expect(online(tenant(shut, 'alder'))).toHaveLength(5); expect(online(tenant(run(setTenant(shut, K, true), 8), K))).toHaveLength(12);
  });
  it('slows down who has used up the data', () => { const w = run(open(), 60); expect(of(w, 'truck-15').session).toMatchObject({ slow: true, rate: 1 }); expect(tenant(w, K).alerts.some((a) => a.kind === 'quota')).toBe(true); });
  it('gives an address of the new group after a move', () => { let w = open(); const d = of(w, 'ada-laptop'); w = connect(regroup(w, K, d.user!, 'p2'), K, d.id, 'vienna'); expect(of(w, 'ada-laptop').ip).toMatch(/^100\.64\.1\./); });
});

describe('companies', () => {
  it('starts a new one ready for its first device, on addresses nobody has, and leaves the others alone', () => {
    const before = open();
    let w = addTenant(before, 'Birch & Co', 'team', 'warsaw', { subnet: 'Main', group: 'All', owner: 'Owner', gateways: 'Gateways' });
    const t = w.tenants.at(-1)!; expect(t.block).toBe('100.64.26.0/23'); expect(w.tenants.slice(0, 3)).toEqual(before.tenants);
    w = addDevice(w, t.id, { name: 'first', user: 'u1', os: 'linux' }); w = addGateway(w, t.id, { name: 'Office', mode: 'routed', lan: '10.0.0.0/24', subnet: '' }); w = connect(w, t.id, gateways(tenant(w, t.id))[0].id, 'warsaw'); expect(tenant(w, t.id).decisions[0]).toMatchObject({ end: 'in' }); w = connect(w, t.id, tenant(w, t.id).devices[0].id, 'warsaw'); expect(tenant(w, t.id).decisions[0].end).toBe('in');
  });
  it('answers names by record, zone, block list, then in general', () => { const t = tenant(open(), K); expect(resolve(t, 'files')).toEqual({ by: 'record', a: '10.10.0.20' }); expect(resolve(t, 'a.corp.kestrel.example').by).toBe('zone'); expect(resolve(t, 'www.free-codec.example')).toEqual({ by: 'closed', a: '0.0.0.0' }); expect(resolve(t, 'kuray.dev').by).toBe('public'); });
});

describe('the record', () => {
  it('shows any later change', async () => {
    const found = async (trick: Trick) => { const r = await check(await archive(trick)); return [r.days.filter((d) => !d).length, r.elsewhere]; };
    expect(await found('none')).toEqual([0, true]); expect(await found('line')).toEqual([1, true]); expect((await found('seal'))[0]).toBeGreaterThan(0); expect(await found('all')).toEqual([0, false]);
  });
});
