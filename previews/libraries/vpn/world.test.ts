import { describe, expect, it } from 'vitest';
import { block, layout, mac, mask, nextFree, sure, write } from './net';
import { archive, check, type Trick } from './record';
import { start, type Names } from './start';
import { addDevice, addGateway, addresses, addRule, addSite, addSubnet, addTenant, checkDhcp, checkReservation, checkSubnet, connect, freeSubnet, kick, mayReach, moveRule, nft, online, on, plug, regroup, removeSubnet, resolve, revoke, routes, saveDhcp, setGateway, setTenant, setUser, tenant, through, tick, usage, type City, type World } from './world';

const names = new Proxy({}, { get: (_, k) => String(k) }) as Names;
const NOW = Date.UTC(2026, 0, 5, 9);
const open = () => start(NOW, names);
const K = 'kestrel', of = (w: World, name: string, t = K) => tenant(w, t).devices.find((d) => d.name === name)!;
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
      const ips = [...t.devices.map((d) => d.ip), ...t.leases.map((l) => l.ip)];
      expect(ips.every(Boolean)).toBe(true); expect(new Set(ips).size).toBe(ips.length);
      for (const s of t.subnets) { expect(checkSubnet({ ...t, subnets: t.subnets.filter((x) => x !== s) }, s.name, s.cidr)).toEqual({}); expect(checkDhcp(s, s.dhcp)).toEqual({}); }
      expect(online(t).every((d) => t.gateways.some((g) => g.id === d.session.gateway))).toBe(true); expect(t.traffic).toHaveLength(90);
    }
    expect(online(tenant(w, K))).toHaveLength(8);
  });
});

describe('subnets and DHCP', () => {
  it('refuses what lies outside, over another or is too small, and offers what is free', () => {
    const t = tenant(open(), K);
    expect(checkSubnet(t, 'x', '100.64.0.64/26').cidr).toBe('overlap'); expect(checkSubnet(t, 'x', '10.9.0.0/24').cidr).toBe('outside'); expect(checkSubnet(t, 'x', '100.64.3.0/30').cidr).toBe('small'); expect(checkSubnet(t, 'x', '100.64.3.1/24').cidr).toBe('block'); expect(checkSubnet(t, 'OFFICE', '100.64.3.0/24').name).toBe('used');
    expect(freeSubnet(t, 25)).toBe('100.64.0.128/25'); expect(freeSubnet(t, 24)).toBe('100.64.3.0/24');
    const w = addSubnet(open(), K, 'New', '100.64.3.0/24'), s = tenant(w, K).subnets.at(-1)!;
    expect(s.dhcp).toMatchObject({ router: '100.64.3.1', from: '100.64.3.10', to: '100.64.3.254', dns: ['100.64.3.1'], domain: 'kestrel.example' });
  });
  it('keeps a subnet a group still uses', () => { const w = open(); expect(tenant(removeSubnet(w, K, 's1'), K).subnets).toHaveLength(4); expect(tenant(removeSubnet(w, K, 's3'), K).subnets).toHaveLength(3); });
  it('gives the reserved address to its machine, the same one to a known machine, and none twice', () => {
    let w = open();
    expect(tenant(w, K).leases.find((l) => l.mac === '02:4b:46:00:20:01')!.ip).toBe('100.64.2.5');
    const a = plug(w, K, 's3', '02:00:00:00:00:01', 'x'); w = a.world;
    expect(a.talk.lines.map((l) => l.type)).toEqual(['DISCOVER', 'OFFER', 'REQUEST', 'ACK']); expect(plug(w, K, 's3', '02:00:00:00:00:01', 'x').talk.ip).toBe(a.talk.ip);
  });
  it('says nothing when it is off, empty, or the machine said the address was in use', () => {
    let w = open();
    const s = () => tenant(w, K).subnets[2];
    const told = plug(w, K, 's3', '02:00:00:00:00:09', 'x', true);
    expect(told.talk.end).toBe('declined'); expect(plug(told.world, K, 's3', '02:00:00:00:00:09', 'x').talk.end).toBe('refused'); expect(plug(run(told.world, 601), K, 's3', '02:00:00:00:00:09', 'x').talk.end).toBe('given');
    for (let i = 0; usage(tenant(w, K), s()).free; i++) w = plug(w, K, 's3', `02:00:00:00:01:${i.toString(16).padStart(2, '0')}`, `m${i}`).world;
    const ips = tenant(w, K).leases.map((l) => l.ip); expect(new Set(ips).size).toBe(ips.length);
    const none = plug(w, K, 's3', '02:00:00:00:02:00', 'late'); expect(none.talk).toMatchObject({ end: 'full', ip: null }); expect(tenant(none.world, K).alerts[0].kind).toBe('full');
    w = saveDhcp(w, K, 's3', { ...s().dhcp, on: false }); expect(plug(w, K, 's3', '02:00:00:00:02:01', 'x').talk.end).toBe('off');
  });
  it('checks options and reservations', () => {
    const t = tenant(open(), K), s = t.subnets[2], d = s.dhcp;
    expect(checkDhcp(s, { ...d, from: '100.64.2.60', to: '100.64.2.20' }).to).toBe('range'); expect(checkDhcp(s, { ...d, router: '100.64.2.30' }).router).toBe('taken'); expect(checkDhcp(s, { ...d, to: '100.64.2.63' }).to).toBe('outside'); expect(checkDhcp(s, { ...d, dns: ['x'] }).dns).toBe('ip'); expect(checkDhcp(s, { ...d, lease: 5 }).lease).toBe('number');
    const r = { name: 'x', mac: '02:00:00:00:00:07', ip: '100.64.2.7' };
    expect(checkReservation(t, s, r)).toEqual({}); expect(checkReservation(t, s, { ...r, ip: '100.64.2.5' }).ip).toBe('taken'); expect(checkReservation(t, s, { ...r, ip: '100.64.2.0' }).ip).toBe('outside'); expect(checkReservation(t, s, { ...r, mac: '02:4b:46:00:20:01' }).mac).toBe('macUsed');
  });
  it('knows every address of a subnet', () => { const t = tenant(open(), K), all = addresses(t, t.subnets[2]); expect(all).toHaveLength(64); expect([all[0].use, all[1].use, all[5].use, all[6].use, all[7].use, all[63].use]).toEqual(['name', 'router', 'lease', 'reserved', 'static', 'end']); });
});

describe('gateways', () => {
  it('moves everyone to the nearest other one, and cuts off who finds none', () => {
    let w = open(); const before = online(tenant(w, K)).length;
    expect(on(tenant(w, K), 'g3')).toBeGreaterThan(0);
    w = setGateway(w, K, 'g3', 'down'); expect(on(tenant(w, K), 'g3')).toBe(0); expect(online(tenant(w, K))).toHaveLength(before);
    w = setGateway(w, K, 'g2', 'draining'); const stay = on(tenant(w, K), 'g2'); expect(stay).toBeGreaterThan(0);
    w = connect(w, K, of(w, 'truck-21').id, 'vienna'); expect(of(w, 'truck-21').session?.gateway).toBe('g1');
    w = setGateway(setGateway(w, K, 'g2', 'down'), K, 'g1', 'down'); expect(online(tenant(w, K))).toHaveLength(0); expect(tenant(w, K).alerts.some((a) => a.kind === 'dropped')).toBe(true);
    w = connect(w, K, of(w, 'ada-laptop').id, 'vienna'); expect(last(w).steps.at(-1)).toMatchObject({ step: 'gateway', mark: 'no' });
  });
  it('is not used beyond its room', () => { let w = addGateway(open(), K, { name: 'war-1', city: 'warsaw', proto: 'udp', port: 1194, max: 1 }); w = connect(w, K, of(w, 'piotr-laptop').id, 'warsaw'); const g = tenant(w, K).gateways.at(-1)!; expect(on(tenant(w, K), g.id)).toBe(1); w = connect(w, K, of(w, 'truck-21').id, 'warsaw'); expect(on(tenant(w, K), g.id)).toBe(1); });
});

describe('offices', () => {
  it('shows a second office with the same addresses under others, machine by machine', () => {
    const w = addSite(open(), K, { name: 'Third', city: 'oslo', lan: '192.168.1.0/24' }), s = tenant(w, K).sites.at(-1)!;
    expect(s.seen).toBe('10.200.1.0/24'); expect(through(s, '192.168.1.20')).toBe('10.200.1.20'); expect(through(s, '10.200.1.20')).toBe('192.168.1.20'); expect(through(s, '10.1.1.1')).toBeNull();
    expect(tenant(addSite(open(), K, { name: 'Own', city: 'oslo', lan: '192.168.7.0/24' }), K).sites.at(-1)!.seen).toBe('192.168.7.0/24');
  });
});

describe('rules', () => {
  it('goes from the top, and says no when nothing fits', () => {
    let w = open(); const t = tenant(w, K);
    expect(mayReach(t, 'p3', 'site:o2', 'web').allow).toBe(true); expect(mayReach(t, 'p3', 'site:o2', 'ssh')).toMatchObject({ allow: false, rule: { id: 'r2' } }); expect(mayReach(t, 'p2', 'site:o1', 'ssh')).toEqual({ allow: false, rule: null });
    w = moveRule(w, K, 'r2', -1); expect(mayReach(tenant(w, K), 'p3', 'site:o2', 'web').allow).toBe(false);
    w = addRule(w, K, { from: 'group:p2', to: 'site:o1', service: 'ssh', allow: true }); expect(mayReach(tenant(w, K), 'p2', 'site:o1', 'ssh').allow).toBe(true);
    expect(nft(tenant(w, K))).toContain('ip saddr 100.64.1.0/24 ip daddr 10.10.0.0/22 tcp dport { 22 } accept'); expect(nft(tenant(w, K))).toContain('policy drop');
  });
  it('tells a device only of the ranges it may reach', () => { const w = open(), t = tenant(w, K); expect(routes(t, of(w, 'sam-tablet'))).toEqual(['192.168.1.0/24']); expect(routes(t, of(w, 'truck-07'))).toEqual(['10.10.0.0/22', '192.168.1.0/24']); });
});

describe('the door', () => {
  it('lets a device in with the address of last time', () => { let w = open(); const before = of(w, 'mira-laptop').ip; w = connect(w, K, of(w, 'mira-laptop').id, 'porto'); expect(last(w)).toMatchObject({ end: 'in' }); expect(last(w).steps).toHaveLength(6); expect(of(w, 'mira-laptop').ip).toBe(before); });
  it('turns away a trip nobody can make, closes the other tunnel too, and opens again later', () => {
    let w = open(); const d = of(w, 'ada-laptop').id;
    w = connect(w, K, d, 'singapore'); expect(last(w).steps.at(-1)).toMatchObject({ why: 'twice', mark: 'no', city: 'vienna' }); expect(of(w, 'ada-laptop').session).toBeNull();
    w = connect(w, K, d, 'vienna'); expect(last(w).steps).toMatchObject([{ why: 'out' }]);
    w = connect(run(w, 301), K, d, 'vienna'); expect(last(w).end).toBe('in');
  });
  it('knows the speed of the way since last time', () => { const w = open(), go = (city: City) => last(connect(w, K, of(w, 'mira-laptop').id, city)).steps.at(-1); expect(go('singapore')).toMatchObject({ mark: 'ok', why: 'possible' }); const t = kick(w, K, of(w, 'ada-laptop').id); expect(last(connect(t, K, of(t, 'ada-laptop').id, 'lisbon')).steps.at(-1)).toMatchObject({ why: 'travel', mark: 'no' }); });
  it('is shut for a revoked device, a person switched off and a suspended company', () => {
    const w = open(), d = of(w, 'ada-laptop'), why = (x: World) => last(connect(x, K, d.id, 'vienna')).steps[0].why;
    expect(why(revoke(w, K, d.id))).toBe('revoked'); expect(why(setUser(w, K, d.user, false))).toBe('off');
    const shut = setTenant(w, K, false); expect(why(shut)).toBe('suspended'); expect(online(tenant(shut, K))).toHaveLength(0); expect(online(tenant(shut, 'alder'))).toHaveLength(3);
  });
  it('slows down who has used up the data', () => { const w = run(open(), 60); expect(of(w, 'truck-15').session).toMatchObject({ slow: true, rate: 1 }); expect(tenant(w, K).alerts.some((a) => a.kind === 'quota')).toBe(true); });
  it('gives an address of the new group after a move', () => { let w = open(); const d = of(w, 'ada-laptop'); w = connect(regroup(w, K, d.user, 'p2'), K, d.id, 'vienna'); expect(of(w, 'ada-laptop').ip).toMatch(/^100\.64\.1\./); });
});

describe('companies', () => {
  it('starts a new one ready for its first device, on addresses nobody has, and leaves the others alone', () => {
    const before = open();
    let w = addTenant(before, 'Birch & Co', 'team', 'warsaw', { subnet: 'Main', group: 'All', owner: 'Owner' });
    const t = w.tenants.at(-1)!; expect(t.block).toBe('100.64.26.0/23'); expect(w.tenants.slice(0, 3)).toEqual(before.tenants);
    w = addDevice(w, t.id, { name: 'first', user: 'u1', os: 'linux' }); w = connect(w, t.id, tenant(w, t.id).devices[0].id, 'warsaw'); expect(tenant(w, t.id).decisions[0].end).toBe('in');
  });
  it('answers names by record, zone, block list, then in general', () => { const t = tenant(open(), K); expect(resolve(t, 'files')).toEqual({ by: 'record', a: '10.10.0.20' }); expect(resolve(t, 'a.corp.kestrel.example').by).toBe('zone'); expect(resolve(t, 'ads.shop.example').by).toBe('blocked'); expect(resolve(t, 'kuray.dev').by).toBe('public'); });
});

describe('the record', () => {
  it('shows any later change', async () => {
    const found = async (trick: Trick) => { const r = await check(await archive(trick)); return [r.days.filter((d) => !d).length, r.elsewhere]; };
    expect(await found('none')).toEqual([0, true]); expect(await found('line')).toEqual([1, true]); expect((await found('seal'))[0]).toBeGreaterThan(0); expect(await found('all')).toEqual([0, false]);
  });
});
