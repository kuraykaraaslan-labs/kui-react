'use client';
import { useState } from 'react';
import { faFileLines, faPlay, faPlug, faPlus, faStop, faTrash } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { Checkbox } from '@/modules/ui/Checkbox';
import { Drawer } from '@/modules/ui/Drawer';
import { Input } from '@/modules/ui/Input';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Choice, Icon, ring } from '../Frame';
import { block, layout, mask, show, size, sure, write } from './net';
import { DeviceState, Lan, MachineRows, MachineState, Subject, useOut, type Of } from './subject';
import { cityOptions, Code, Dialog, Meter, Mono, Panel, Rows, StateBadge, Sure, targetName, Two, useDesk, type Desk, type Question } from './ui';
import { addGateway, addresses, addServer, addSubnet, checkDhcp, checkDns, checkGateway, checkReservation, checkServer, checkSubnet, connect, domainOf, freeSubnet, gatewayOf, gateways, groupsOf, homeOf, leasesOf, on, plug, presence, pushed, REGIONS, removeGateway, removeServer, removeSubnet, reserve, resolve, roomForDevices, saveDhcp, saveDns, seenAs, sent, serverConf, setServer, tenant, through, unreserve, usage, usersOfSubnet, type City, type Edit, type Mode, type Server, type Subnet, type Talk, type Use } from './world';

const said = (d: Desk, code?: keyof Desk['w']['wrong']) => (code ? d.w.wrong[code] : undefined);

export function Servers() {
  const d = useDesk(), { w, t, f, act } = d;
  const [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [open, setOpen] = useState<string | null>(null), [ask, setAsk] = useState<Question | null>(null);
  const [form, setForm] = useState({ name: '', city: 'madrid' as City, proto: 'udp' as Server['proto'], port: '1194', max: '100' });
  const wrong = checkServer(t, form.name, Number(form.port)), shown = t.servers.find((g) => g.id === open);
  const begin = () => { setForm((x) => ({ ...x, name: '' })); setTried(false); setAdding(true); };
  const send = () => { if (Object.keys(wrong).length) return setTried(true); act((x) => addServer(x, t.id, { ...form, port: Number(form.port), max: Math.max(1, Number(form.max) || 1) }), w.saved); setAdding(false); };
  return (
    <>
      <div className="flex justify-end"><Button size="sm" onClick={begin}><Icon icon={faPlus} /> {w.addServer}</Button></div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {t.servers.map((g) => {
          const n = on(t, g.id);
          return (
            <Panel key={g.id} title={<span className="flex items-center gap-2">{g.name}<StateBadge tone={g.state === 'up' ? 'success' : g.state === 'draining' ? 'warning' : 'error'}>{w.states[g.state]}</StateBadge></span>} text={w.cities[g.city]}>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div><dt className="text-xs text-text-secondary">{w.publicIp}</dt><dd><Mono>{g.address}</Mono></dd></div>
                <div><dt className="text-xs text-text-secondary">{w.port}</dt><dd><Mono>{g.proto.toUpperCase()} {g.port}</Mono></dd></div>
              </dl>
              <div className="mt-3"><Meter value={n} of={g.max} label={`${w.load}: ${g.name}`} text={`${w.clients}: ${w.of(f.n(n), f.n(g.max))}`} /></div>
              <div className="mt-4 flex flex-wrap gap-2">
                {g.state !== 'up' && <Button size="xs" variant="outline" onClick={() => act((x) => setServer(x, t.id, g.id, 'up'))}><Icon icon={faPlay} className="h-3 w-3" /> {w.turn.up}</Button>}
                {g.state === 'up' && <Button size="xs" variant="outline" onClick={() => act((x) => setServer(x, t.id, g.id, 'draining'))}>{w.turn.draining}</Button>}
                {g.state !== 'down' && <Button size="xs" variant="outline" onClick={() => act((x) => setServer(x, t.id, g.id, 'down'))}><Icon icon={faStop} className="h-3 w-3" /> {w.turn.down}</Button>}
                <Button size="xs" variant="ghost" onClick={() => setOpen(g.id)}><Icon icon={faFileLines} className="h-3 w-3" /> {w.conf}</Button>
                <Button size="xs" variant="ghost" iconOnly aria-label={`${w.removeServer}: ${g.name}`} onClick={() => setAsk({ title: w.removeServer, text: w.removeServerText(g.name, n), label: w.remove, yes: () => act((x) => removeServer(x, t.id, g.id)) })}><Icon icon={faTrash} className="h-3 w-3" /></Button>
              </div>
            </Panel>
          );
        })}
      </div>
      <Dialog title={w.addServer} open={adding} close={() => setAdding(false)} send={send}>
        <Input id="g-name" label={w.name} value={form.name} placeholder="mad-1" onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? said(d, wrong.name) : undefined} />
        <Select id="g-city" label={w.region} options={cityOptions(w, REGIONS)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value as City })} />
        <div className="grid grid-cols-2 gap-4">
          <Select id="g-proto" label={w.protocol} options={[{ value: 'udp', label: 'UDP' }, { value: 'tcp', label: 'TCP' }]} value={form.proto} onChange={(e) => { const proto = e.target.value as Server['proto']; setForm({ ...form, proto, port: proto === 'tcp' ? '443' : '1194' }); }} hint={form.proto === 'tcp' ? w.tcpHint : undefined} />
          <Input id="g-port" label={w.port} inputMode="numeric" value={form.port} onChange={(e) => setForm({ ...form, port: e.target.value })} error={said(d, wrong.port)} />
        </div>
        <Input id="g-max" label={w.room} inputMode="numeric" value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value.replace(/\D/g, '') })} />
      </Dialog>
      <Drawer open={!!shown} onClose={() => setOpen(null)} title={shown?.name ?? ''} closeLabel={w.close} className="w-full max-w-lg">{shown && <div className="space-y-3"><p className="text-sm text-text-secondary">{w.confText}</p><Code label={w.conf}>{serverConf(t, shown)}</Code></div>}</Drawer>
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}

/** The chart colours, thinned with the surface so the names on them stay readable in light and dark. */
const hue = (i: number) => `color-mix(in srgb, var(--chart-${(i % 6) + 1}) 32%, var(--surface-raised))`;
/** The block in rows of up to 1,024 addresses; the free stretches are buttons. */
function BlockMap({ onFree }: { onFree: (cidr: string) => void }) {
  const { t, w } = useDesk(), b = sure(t.block), row = Math.min(1024, size(b.prefix));
  const taken = t.subnets.map((s, i) => ({ block: sure(s.cidr), of: { s, hue: hue(i) } }));
  return (
    <div className="space-y-1.5">
      {Array.from({ length: size(b.prefix) / row }, (_, i) => {
        const range = { from: b.from + i * row, to: b.from + (i + 1) * row - 1 };
        return (
          <div key={i} className="flex items-center gap-2">
            <Mono className="w-24 shrink-0 text-text-secondary">{show(range.from)}</Mono>
            <div className="flex h-9 min-w-0 flex-1 gap-px overflow-hidden rounded-md bg-border">
              {layout(range, taken).map((x) => {
                const part = (x.to - x.from + 1) / row, style = { flexGrow: part, flexBasis: 0 };
                if (x.of) return <span key={x.from} style={{ ...style, background: x.of.hue }} title={`${x.of.s.name}, ${x.of.s.cidr}`} className="flex min-w-0 items-center justify-center overflow-hidden px-1 text-xs font-medium"><span className="truncate">{part > 0.09 ? x.of.s.name : ''}</span></span>;
                return <button key={x.from} type="button" style={style} aria-label={`${w.addSubnet}: ${show(x.from)}`} title={`${show(x.from)} – ${show(x.to)}`} onClick={() => { let prefix = 24; while (prefix < 29 && (size(prefix) > x.to - x.from + 1 || x.from % size(prefix))) prefix++; onFree(write({ from: x.from, prefix })); }} className={`min-w-0 bg-surface-sunken text-xs text-text-secondary hover:bg-primary-subtle hover:text-primary focus-visible:ring-inset ${ring}`}>{part > 0.12 && w.free}</button>;
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
export function Subnets() {
  const d = useDesk(), { w, t, f, act, go } = d;
  const [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [name, setName] = useState(''), [cidr, setCidr] = useState(''), [mode, setMode] = useState<Mode>('routed'), [ask, setAsk] = useState<Question | null>(null);
  const wrong = checkSubnet(t, name, cidr), b = block(cidr), prefix = b?.prefix ?? 24;
  const begin = (at: string | null) => { setCidr(at ?? ''); setName(''); setTried(false); setAdding(true); };
  const send = () => { if (Object.keys(wrong).length) return setTried(true); act((x) => addSubnet(x, t.id, name, cidr, mode), w.saved); setAdding(false); };
  return (
    <>
      <Panel title={<>{w.block} <Mono className="font-normal text-text-secondary">{t.block}</Mono></>} text={w.blockText} end={<Button size="sm" onClick={() => begin(freeSubnet(t, 24) ?? freeSubnet(t, 26) ?? freeSubnet(t, 28))}><Icon icon={faPlus} /> {w.addSubnet}</Button>}><BlockMap onFree={begin} /></Panel>
      <Panel flush>
        <Rows caption={w.pages.subnets} rows={t.subnets} id={(s) => s.id} empty={w.nothing} columns={[
          { key: 'name', header: w.name, render: (s) => <span className="flex items-center gap-2.5"><span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={{ background: `var(--chart-${(t.subnets.indexOf(s) % 6) + 1})` }} /><Two a={s.name} b={<Mono>{s.cidr}</Mono>} /></span> },
          { key: 'mask', header: w.option[1], hideBelow: 'lg', render: (s) => <Mono>{mask(sure(s.cidr).prefix)}</Mono> },
          { key: 'mode', header: w.mode, hideBelow: 'md', render: (s) => w.modes[s.mode] },
          { key: 'given', header: w.given, hideBelow: 'sm', render: (s) => { const u = usage(t, s); return <Meter value={u.taken} of={u.taken + u.free} label={`${w.given}: ${s.name}`} text={w.of(f.n(u.taken), f.n(u.taken + u.free))} />; } },
          { key: 'by', header: w.usedBy, hideBelow: 'md', render: (s) => usersOfSubnet(t, s.id).map((g) => g.name).join(', ') || '–' },
          { key: 'dhcp', header: w.dhcpOn, hideBelow: 'lg', render: (s) => (s.mode === 'routed' ? <span className="text-xs text-text-secondary">{w.withTunnel}</span> : <StateBadge tone={s.dhcp.on ? 'success' : 'neutral'}>{s.dhcp.on ? w.on : w.off}</StateBadge>) },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (s) => { const busy = usersOfSubnet(t, s.id).length > 0; return <span className="flex justify-end gap-1"><Button size="xs" variant="ghost" onClick={() => go('dhcp', { find: s.id })}>{w.optionsTitle}</Button><Button size="xs" variant="ghost" iconOnly disabled={busy} title={busy ? w.stillUsed : w.removeSubnet} aria-label={`${w.removeSubnet}: ${s.name}`} onClick={() => setAsk({ title: w.removeSubnet, text: w.removeSubnetText(s.name), label: w.remove, yes: () => act((x) => removeSubnet(x, t.id, s.id)) })}><Icon icon={faTrash} className="h-3 w-3" /></Button></span>; } },
        ]} />
      </Panel>
      <Dialog title={w.addSubnet} open={adding} close={() => setAdding(false)} send={send}>
        <Input id="s-name" label={w.name} value={name} onChange={(e) => setName(e.target.value)} error={tried ? said(d, wrong.name) : undefined} />
        <Choice label={w.mode} options={MODES} value={mode} name={(m) => w.modes[m]} onChange={setMode} className="w-fit" /><p className="text-xs text-text-secondary">{w.subnetMode[mode]}</p>
        <Select id="s-size" label={w.howBig} value={String(prefix)} hint={w.nextFree} options={[22, 23, 24, 25, 26, 27, 28, 29].map((p) => ({ value: String(p), label: `/${p}, ${w.addresses(f.n(size(p) - 2))}`, disabled: !freeSubnet(t, p) && p !== prefix }))} onChange={(e) => setCidr(freeSubnet(t, Number(e.target.value)) ?? cidr)} />
        <Input id="s-cidr" label={w.cidr} dir="ltr" value={cidr} onChange={(e) => setCidr(e.target.value)} error={cidr || tried ? said(d, wrong.cidr) : undefined} success={!wrong.cidr && b ? `${show(b.from + 1)} – ${show(b.to - 1)}` : undefined} />
      </Dialog>
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}

const CELL: Record<Use, string> = { name: 'bg-border-strong', end: 'bg-border-strong', router: 'bg-text-primary', device: 'bg-primary', kept: 'bg-primary/40', lease: 'bg-success', reserved: 'bg-warning', free: 'bg-surface-sunken border border-border', static: 'border border-dashed border-border-strong' };
const LEASES = [600, 3600, 28800, 86400, 604800];
export function Dhcp({ find }: { /** The subnet to open. */ find?: string }) {
  const d = useDesk(), { w, t, act } = d, [sid, setSid] = useState(find ?? ''), wire = t.subnets.find((x) => x.mode === 'bridged'), s = t.subnets.find((x) => x.id === sid) ?? wire ?? t.subnets[0];
  if (!s) return <p className="text-sm text-text-secondary">{w.nothing}</p>;
  const one = t.devices.find((x) => x.ip && homeOf(t, x).id === s.id);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Choice label={w.subnet} options={t.subnets.map((x) => x.id)} value={s.id} name={(x) => t.subnets.find((y) => y.id === x)!.name} onChange={setSid} />
        <Mono className="text-text-secondary">{s.cidr}</Mono><StateBadge tone={s.mode === 'bridged' ? 'info' : 'neutral'}>{w.modes[s.mode]}</StateBadge>
        {s.mode === 'bridged' && <div className="ms-auto"><Toggle id="dhcp-on" size="sm" label={w.dhcpHere} checked={s.dhcp.on} onChange={(now) => act((x) => saveDhcp(x, t.id, s.id, { ...s.dhcp, on: now }))} /></div>}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title={w.grid} text={w.addresses(String(size(sure(s.cidr).prefix)))}><Grid s={s} /></Panel>
        {s.mode === 'bridged' ? <PlugIn key={`${t.id}${s.id}`} s={s} /> : <Panel title={w.pushedTitle} text={w.pushedText} end={wire && <Button size="xs" variant="ghost" onClick={() => setSid(wire.id)}>{w.toBridged}</Button>}><Code label={w.pushedTitle}>{[...(one ? [`# ${one.name}`] : []), ...pushed(t, s, one)].join('\n')}</Code></Panel>}
        <Options key={`o${t.id}${s.id}${JSON.stringify({ ...s.dhcp, reservations: 0 })}`} s={s} />
        {s.mode === 'bridged' && <Machines s={s} />}
      </div>
    </>
  );
}
function Grid({ s }: { s: Subnet }) {
  const { w, t } = useDesk(), all = addresses(t, s), uses = [...new Set(all.map((c) => c.use))];
  return (
    <>
      <div role="img" aria-label={`${w.grid}: ${uses.map((u) => `${w.use[u]} ${all.filter((c) => c.use === u).length}`).join(', ')}`} dir="ltr" className={cn('grid gap-1', all.length > 128 ? 'grid-cols-[repeat(auto-fill,minmax(0.8rem,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(1.5rem,1fr))]')}>
        {all.slice(0, 1024).map((c) => <span key={c.ip} title={[c.ip, w.use[c.use], c.name, c.mac].filter(Boolean).join(', ')} className={cn('aspect-square rounded-sm transition-colors', CELL[c.use])} />)}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-text-secondary">{uses.map((u) => <li key={u} className="flex items-center gap-1.5"><span className={cn('h-3 w-3 rounded-sm', CELL[u])} />{w.use[u]} <span className="tabular-nums">{all.filter((c) => c.use === u).length}</span></li>)}</ul>
    </>
  );
}
function Options({ s }: { s: Subnet }) {
  const d = useDesk(), { w, t, act } = d, [form, setForm] = useState<Edit & { dnsText: string }>({ ...s.dhcp, dnsText: s.dhcp.dns.join(', ') });
  const next: Edit = { on: s.dhcp.on, from: form.from.trim(), to: form.to.trim(), lease: form.lease, router: form.router.trim(), dns: form.dnsText.split(/[\s,]+/).filter(Boolean), domain: form.domain.trim(), ntp: form.ntp.trim() }, wrong = checkDhcp(s, next), changed = JSON.stringify(next) !== JSON.stringify({ ...next, ...Object.fromEntries(Object.keys(next).map((k) => [k, s.dhcp[k as keyof Edit]])) });
  const text = (key: 'from' | 'to' | 'router' | 'domain' | 'ntp', label: string) => <Input id={`o-${key}`} label={label} dir="ltr" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} error={said(d, wrong[key])} />;
  // The numbers are DHCP's; with a tunnel the same things are told by OpenVPN.
  const plain = (label: string) => (s.mode === 'bridged' ? label : label.replace(/ \(\d+\)$/, ''));
  return (
    <Panel title={w.optionsTitle} end={<Button size="sm" disabled={!changed || Object.keys(wrong).length > 0} onClick={() => act((x) => saveDhcp(x, t.id, s.id, next), w.saved)}>{w.save}</Button>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {text('from', w.first)}{text('to', w.last)}{s.mode === 'bridged' && text('router', w.router)}
        {s.mode === 'bridged' && <Select id="o-lease" label={w.lease} value={String(form.lease)} options={LEASES.map((v) => ({ value: String(v), label: w.leases[v] }))} onChange={(e) => setForm({ ...form, lease: Number(e.target.value) })} />}
        <Input id="o-dns" label={plain(w.dnsServers)} dir="ltr" value={form.dnsText} onChange={(e) => setForm({ ...form, dnsText: e.target.value })} error={said(d, wrong.dns)} />
        {text('domain', plain(w.domain))}{s.mode === 'bridged' && text('ntp', w.ntp)}
      </div>
    </Panel>
  );
}
function Machines({ s }: { s: Subnet }) {
  const d = useDesk(), { w, t, f, world, act } = d, leases = leasesOf(t, s.id), out = useOut(), [open, setOpen] = useState<Of | null>(null);
  const [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', mac: '', ip: '' }), wrong = checkReservation(t, s, form);
  const begin = (r = { name: '', mac: '', ip: '' }) => { setForm(r); setTried(false); setAdding(true); };
  return (
    <div className="space-y-4">
      <Panel title={w.leasesTitle} flush>
        <Rows caption={w.leasesTitle} rows={leases} id={(l) => l.id} empty={w.noLeases} onOpen={(l) => setOpen({ kind: 'machine', id: l.id })} columns={[
          { key: 'name', header: w.name, render: (l) => <><Two a={l.name} b={<Mono>{l.mac}</Mono>} /><Mono className="text-text-secondary sm:hidden">{l.ip}</Mono></> }, { key: 'ip', header: w.address, hideBelow: 'sm', render: (l) => <Two a={<Mono>{l.ip}</Mono>} b={gatewayOf(t, l).name} /> },
          { key: 'until', header: w.ends, hideBelow: 'sm', render: (l) => (presence(t, l) === 'on' ? <span className="text-xs tabular-nums">{f.ago((l.until ?? 0) - world.now - (s.dhcp.lease * 1000) / 2)}</span> : <MachineState x={l} />) },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (l) => <span className="flex justify-end">{!s.dhcp.reservations.some((r) => r.mac === l.mac) && <Button size="xs" variant="ghost" onClick={(e) => { e.stopPropagation(); begin({ name: l.name, mac: l.mac ?? '', ip: l.ip }); }}>{w.reserveThis}</Button>}{out.buttons({ kind: 'machine', id: l.id }, l.name)}</span> },
        ]} />
      </Panel>
      <Panel title={w.reservations} flush end={<Button size="xs" variant="outline" onClick={() => begin()}><Icon icon={faPlus} className="h-3 w-3" /> {w.reserve}</Button>}>
        <Rows caption={w.reservations} rows={s.dhcp.reservations} id={(r) => r.mac} empty={w.noReservations} columns={[
          { key: 'name', header: w.name, render: (r) => <Two a={r.name} b={<Mono>{r.mac}</Mono>} /> }, { key: 'ip', header: w.address, render: (r) => <Mono>{r.ip}</Mono> },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (r) => <Button size="xs" variant="ghost" iconOnly aria-label={`${w.remove}: ${r.name}`} onClick={() => act((x) => unreserve(x, t.id, s.id, r.mac))}><Icon icon={faTrash} className="h-3 w-3" /></Button> },
        ]} />
      </Panel>
      <Dialog title={w.reserve} open={adding} close={() => setAdding(false)} send={() => { if (Object.keys(wrong).length) return setTried(true); act((x) => reserve(x, t.id, s.id, form), w.saved); setAdding(false); }}>
        <Input id="r-name" label={w.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? said(d, wrong.name) : undefined} />
        <Input id="r-mac" label={w.mac} dir="ltr" value={form.mac} placeholder="02:4b:46:00:10:01" onChange={(e) => setForm({ ...form, mac: e.target.value })} error={tried ? said(d, wrong.mac) : undefined} />
        <Input id="r-ip" label={w.address} dir="ltr" value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} error={tried ? said(d, wrong.ip) : undefined} />
      </Dialog>
      {out.ui}<Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </div>
  );
}
function PlugIn({ s }: { s: Subnet }) {
  const { w, t, world, act } = useDesk(), [talk, setTalk] = useState<Talk | null>(null), [twice, setTwice] = useState(false), all = gateways(t).filter((g) => g.behind.mode === 'bridged' && g.behind.subnet === s.id), [at, setAt] = useState(''), gate = all.find((g) => g.id === at) ?? all[0];
  const go = () => {
    // Every press is another machine; its MAC says it was made up (the 02 at the start).
    const n = world.seq, r = plug(world, t.id, gate.id, `02:00:00:${[n >> 16, n >> 8, n].map((v) => (v & 255).toString(16).padStart(2, '0')).join(':')}`, `${w.machine} ${n % 1000}`, twice);
    setTalk(r.talk); act((x) => plug(x, t.id, gate.id, r.talk.mac, r.talk.name, twice).world);
  };
  return (
    <Panel title={w.plugTitle} text={w.plugText} end={<Button size="sm" disabled={!gate} onClick={go}><Icon icon={faPlug} /> {w.plug}</Button>}>
      {gate ? <div className="grid items-end grid-cols-1 gap-4 sm:grid-cols-2"><Select id="plug-at" label={w.plugAt} options={all.map((g) => ({ value: g.id, label: g.name }))} value={gate.id} onChange={(e) => setAt(e.target.value)} /><Checkbox id="twice" label={w.twice} checked={twice} onChange={(e) => setTwice(e.target.checked)} /></div> : <p className="text-sm text-text-secondary">{w.noBridge}</p>}
      {talk && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <ol dir="ltr" className="space-y-1.5">{talk.lines.map((l, i) => <li key={`${talk.mac}${i}`} style={{ animationDelay: `${i * 220}ms` }} className={cn('kui-arrive flex', l.from === 'server' && 'justify-end')}><span className={cn('rounded-lg px-3 py-1.5 font-mono text-xs', l.from === 'server' ? 'bg-primary text-primary-fg' : l.type === 'DECLINE' ? 'bg-error-subtle text-error-fg' : 'bg-surface-overlay')}><strong>{l.type}</strong> {l.text}</span></li>)}</ol>
          <p className={cn('text-sm font-medium', talk.end === 'given' ? 'text-success-fg' : 'text-error-fg')}>{w.plugged[talk.end](talk.ip ?? '')}</p>
          {talk.end === 'given' && <div><p className="mb-1.5 text-xs text-text-secondary">{w.sentAlong}</p><dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">{sent(s).map(([n, v]) => <div key={n} className="contents"><dt className="text-text-secondary">{w.option[n]} <span className="tabular-nums">({n})</span></dt><dd><Mono className="break-words">{v}</Mono></dd></div>)}</dl></div>}
        </div>
      )}
    </Panel>
  );
}

const MODES = ['routed', 'bridged'] as const;
export function Gateways() {
  const d = useDesk(), { w, t, f, act } = d, all = gateways(t), wires = t.subnets.filter((s) => s.mode === 'bridged'), out = useOut(), empty = { name: '', mode: 'routed' as Mode, lan: '', subnet: '', city: 'warsaw' as City };
  const [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [ask, setAsk] = useState<Question | null>(null), [form, setForm] = useState(empty), [open, setOpen] = useState<Of | null>(null);
  const wrong = checkGateway(t, form), seen = form.mode === 'routed' && !wrong.lan && seenAs(t, form.lan), moved = seen && seen !== form.lan.trim(), room = roomForDevices(t) > 0;
  // Its router gets the profile and dials; here that takes no time.
  const send = () => { if (Object.keys(wrong).length) return setTried(true); act((x) => { const y = addGateway(x, t.id, form); return connect(y, t.id, tenant(y, t.id).devices.at(-1)!.id, form.city); }, w.saved); setAdding(false); };
  return (
    <>
      <div className="flex items-center justify-end gap-3">{!room && <span className="text-xs text-text-secondary">{w.fullPlan}</span>}<Button size="sm" disabled={!room} onClick={() => { setForm({ ...empty, subnet: wires[0]?.id ?? '' }); setTried(false); setAdding(true); }}><Icon icon={faPlus} /> {w.addGateway}</Button></div>
      {!all.length && <p className="text-sm text-text-secondary">{w.noGateways}</p>}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {all.map((g) => {
          const b = g.behind, machines = t.machines.filter((m) => m.gateway === g.id), city = g.session?.city ?? g.last?.city, wire = b.mode === 'bridged' ? t.subnets.find((s) => s.id === b.subnet) : null;
          return (
            <Panel key={g.id} title={<span className="flex flex-wrap items-center gap-2">{g.name}<DeviceState x={g} /></span>} text={[city && w.cities[city], w.gwModes[b.mode]].filter(Boolean).join(', ')}
              end={<span className="flex items-center gap-1"><Button size="xs" variant="outline" onClick={() => setOpen({ kind: 'device', id: g.id })}>{w.details}</Button>{!g.revoked && out.buttons({ kind: 'device', id: g.id }, g.name)}<Button size="xs" variant="ghost" iconOnly aria-label={`${w.removeGateway}: ${g.name}`} title={w.removeGateway} onClick={() => setAsk({ title: w.removeGateway, text: w.removeGatewayText(g.name, machines.length), label: w.remove, yes: () => act((x) => removeGateway(x, t.id, g.id)) })}><Icon icon={faTrash} className="h-3 w-3" /></Button></span>}>
              <dl className="mb-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div><dt className="text-xs text-text-secondary">{w.tunnelIp}</dt><dd><Mono>{g.ip ?? '–'}</Mono></dd></div><div><dt className="text-xs text-text-secondary">{w.server}</dt><dd>{t.servers.find((v) => v.id === g.session?.server)?.name ?? '–'}</dd></div><div><dt className="text-xs text-text-secondary">{w.rate}</dt><dd className="tabular-nums">{g.session ? f.mbit(g.session.rate) : '–'}</dd></div>
              </dl>
              {b.mode === 'routed' ? <Lan lan={b.lan} seen={b.seen} /> : <div className="text-sm"><p className="text-xs text-text-secondary">{w.joins}</p>{wire?.name} <Mono>{wire?.cidr}</Mono></div>}
              {b.mode === 'routed' && b.lan !== b.seen && <p className="mt-3 text-xs text-text-secondary">{w.standInText}</p>}
              <div className="-mx-4 mt-4 -mb-4 border-t border-border [&_table]:w-full"><MachineRows rows={machines} open={setOpen} out={out} /></div>
            </Panel>
          );
        })}
      </div>
      {t.machines.some((m) => gatewayOf(t, m).behind.mode === 'routed') && <LookUp key={t.id} />}
      <Dialog title={w.addGateway} open={adding} close={() => setAdding(false)} send={send}>
        <Input id="o-name" label={w.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? said(d, wrong.name) : undefined} />
        <Select id="o-city" label={w.stands} options={cityOptions(w)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value as City })} />
        <div className="space-y-2"><Choice label={w.mode} options={MODES} value={form.mode} name={(m) => w.gwModes[m]} onChange={(mode) => setForm({ ...form, mode })} className="w-fit" /><p className="text-xs text-text-secondary">{w.gwModeText[form.mode]}</p></div>
        {form.mode === 'routed'
          ? <><Input id="o-lan" label={w.lan} dir="ltr" value={form.lan} placeholder="192.168.1.0/24" hint={w.lanHint} onChange={(e) => setForm({ ...form, lan: e.target.value })} error={tried ? said(d, wrong.lan) : undefined} />{moved && <Callout variant="info" title={`${w.seen} ${seen}`}>{w.standInText}</Callout>}</>
          : wires.length ? <Select id="o-wire" label={w.joins} options={wires.map((s) => ({ value: s.id, label: `${s.name}, ${s.cidr}` }))} value={form.subnet} onChange={(e) => setForm({ ...form, subnet: e.target.value })} /> : <Callout variant="warning" title={null}>{w.needBridged}</Callout>}
      </Dialog>
      <Sure ask={ask} close={() => setAsk(null)} />{out.ui}<Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </>
  );
}
function LookUp() {
  const { w, t } = useDesk(), all = gateways(t).flatMap((g) => (g.behind.mode === 'routed' ? [{ g, b: g.behind }] : [])), one = all.find((x) => x.b.lan !== x.b.seen) ?? all[0], [text, setText] = useState(show(sure(one.b.seen).from + 15));
  // The same number may be a machine at one site and, as the others see it, one at another.
  const n = block(`${text.trim()}/32`)?.from, found = n === undefined ? [] : all.flatMap(({ g, b }) => { const other = through(b, text), own = sure(b.lan); return other ? [n >= own.from && n <= own.to ? { g, lan: text.trim(), seen: other } : { g, lan: other, seen: text.trim() }] : []; });
  return (
    <Panel title={w.translate} text={w.translateText}>
      <div className="max-w-xs"><Input id="look-up" label={w.address} hideLabel dir="ltr" value={text} onChange={(e) => setText(e.target.value)} /></div>
      <ul className="mt-3 space-y-2 text-sm" aria-live="polite">{found.length ? found.map((x) => <li key={x.g.id} className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="font-medium">{x.g.name}</strong>{t.machines.find((m) => m.gateway === x.g.id && m.ip === x.lan)?.name}<span className="text-text-secondary">{w.atSite}</span><Mono>{x.lan}</Mono><span className="text-text-secondary">{w.forOthers}</span><Mono>{x.seen}</Mono></li>) : <li className="text-text-secondary">{w.nothing}</li>}</ul>
    </Panel>
  );
}

export function DnsPage() {
  const d = useDesk(), { w, t, act, go } = d, [adding, setAdding] = useState<'record' | 'zone' | null>(null), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', ip: '' }), [name, setName] = useState(`${t.dns.records[0]?.name ?? 'files'}.${domainOf(t)}`);
  const wrong = checkDns(adding === 'zone' ? { ...t, dns: { ...t.dns, records: [] } } : t, form), asks = [...groupsOf(t).map((g) => `group:${g.id}`), ...gateways(t).filter((g) => g.behind.mode === 'bridged').map((g) => `gateway:${g.id}`)], [as, setAs] = useState(''), who = asks.includes(as) ? as : asks[0], answer = name.trim() ? resolve(t, name, who) : null;
  const begin = (what: 'record' | 'zone') => { setForm({ name: '', ip: '' }); setTried(false); setAdding(what); };
  const send = () => { if (Object.keys(wrong).length) return setTried(true); const n = form.name.trim().toLowerCase(), a = form.ip.trim(); act((x) => saveDns(x, t.id, adding === 'zone' ? { zones: [...t.dns.zones.filter((z) => z.domain !== n), { domain: n, server: a }] } : { records: [...t.dns.records, { name: n, ip: a }] }), w.saved); setAdding(null); };
  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title={w.records} flush end={<Button size="xs" variant="outline" onClick={() => begin('record')}><Icon icon={faPlus} className="h-3 w-3" /> {w.addRecord}</Button>}>
          <Rows caption={w.records} rows={t.dns.records} id={(r) => r.name} empty={w.noRecords} columns={[{ key: 'name', header: w.name, render: (r) => <Two a={r.name} b={<Mono>{`${r.name}.${domainOf(t)}`}</Mono>} /> }, { key: 'ip', header: w.address, render: (r) => <Mono>{r.ip}</Mono> }, { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (r) => <Button size="xs" variant="ghost" iconOnly aria-label={`${w.remove}: ${r.name}`} onClick={() => act((x) => saveDns(x, t.id, { records: t.dns.records.filter((y) => y.name !== r.name) }))}><Icon icon={faTrash} className="h-3 w-3" /></Button> }]} />
        </Panel>
        <Panel title={w.zones} flush end={<Button size="xs" variant="outline" onClick={() => begin('zone')}><Icon icon={faPlus} className="h-3 w-3" /> {w.addZone}</Button>}>
          <Rows caption={w.zones} rows={t.dns.zones} id={(z) => z.domain} empty={w.noZones} columns={[{ key: 'zone', header: w.zone, render: (z) => <Mono>{z.domain}</Mono> }, { key: 'server', header: w.server, render: (z) => <Mono>{z.server}</Mono> }, { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (z) => <Button size="xs" variant="ghost" iconOnly aria-label={`${w.remove}: ${z.domain}`} onClick={() => act((x) => saveDns(x, t.id, { zones: t.dns.zones.filter((y) => y.domain !== z.domain) }))}><Icon icon={faTrash} className="h-3 w-3" /></Button> }]} />
        </Panel>
        <Panel title={w.lookup}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input id="dns-name" label={w.name} dir="ltr" value={name} onChange={(e) => setName(e.target.value)} /><Select id="dns-as" label={w.askAs} options={asks.map((x) => ({ value: x, label: targetName(d, x) }))} value={who} onChange={(e) => setAs(e.target.value)} /></div>
          {answer && <p className="mt-3 flex flex-wrap items-center gap-2 text-sm" aria-live="polite"><StateBadge tone={answer.by === 'closed' ? 'error' : answer.by === 'public' ? 'neutral' : 'success'}>{w.answers[answer.by]}</StateBadge><Mono>{answer.a}</Mono></p>}
          <div className="mt-3 flex flex-wrap gap-2">{[`${t.dns.records[0]?.name ?? 'files'}.${domainOf(t)}`, ...(t.dns.zones[0] ? [`mail.${t.dns.zones[0].domain}`] : []), 'your-bank-login.example', 'www.example.org'].map((x) => <Button key={x} size="xs" variant="outline" onClick={() => setName(x)}><Mono>{x}</Mono></Button>)}</div>
        </Panel>
        <Panel title={w.resolvers}><p className="flex flex-wrap gap-2">{t.dns.servers.map((x) => <Badge key={x} variant="neutral"><Mono>{x}</Mono></Badge>)}</p><p className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm"><span>{w.pages.filter}: {t.filter.categories.map((c) => w.categories[c][0]).join(', ') || w.none}</span><Button size="xs" variant="outline" onClick={() => go('filter')}>{w.details}</Button></p></Panel>
      </div>
      <Dialog title={adding === 'zone' ? w.addZone : w.addRecord} open={!!adding} close={() => setAdding(null)} send={send}>
        <Input id="n-name" label={adding === 'zone' ? w.zone : w.name} dir="ltr" value={form.name} placeholder={adding === 'zone' ? `lab.${domainOf(t)}` : 'wiki'} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? said(d, wrong.name) : undefined} />
        <Input id="n-ip" label={adding === 'zone' ? w.server : w.address} dir="ltr" value={form.ip} placeholder="10.10.0.30" onChange={(e) => setForm({ ...form, ip: e.target.value })} error={tried ? said(d, wrong.ip) : undefined} />
      </Dialog>
    </>
  );
}
