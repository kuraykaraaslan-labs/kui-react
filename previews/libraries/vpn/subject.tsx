'use client';
// One client or one machine: what it is, what it tried, and how to send it away. The same everywhere it is named.
import { useState, type ReactNode } from 'react';
import { faBan, faCircleCheck, faDoorOpen, faLaptop, faMicrochip, faMobileScreen, faNetworkWired, faPlug, faRotate, faServer, faTrash, faXmark, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { Drawer } from '@/modules/ui/Drawer';
import { Select } from '@/modules/ui/Select';
import { Icon } from '../Frame';
import { Code, Dialog, Meter, Mono, Panel, Rows, StateBadge, Sure, targetName, Two, useDesk, type Desk, type Question } from './ui';
import { ban, banOf, connect, gatewayOf, groupOf, kick, presence, profile, renew, revoke, seenIp, topUp, translation, unban, userOf, WAITS, type Ban, type Device, type Flow, type Machine, type Os, type Tenant } from './world';

export type Kind = Ban['kind'];
export type Of = { kind: Kind; id: string };
const OS_ICON: Record<Os, IconDefinition> = { windows: faLaptop, macos: faLaptop, linux: faServer, ios: faMobileScreen, android: faMobileScreen, router: faNetworkWired };
export const iconOf = (x: Device | Machine): IconDefinition => ('os' in x ? OS_ICON[x.os] : faMicrochip);

export type State = 'online' | 'offline' | 'banned' | 'revoked' | 'back';
export const stateOf = (t: Tenant, x: Device): State => (x.revoked ? 'revoked' : banOf(t, x.id) ? 'banned' : x.session ? 'online' : x.back ? 'back' : 'offline');
export function DeviceState({ x }: { x: Device }) {
  const { w, t } = useDesk(), s = stateOf(t, x), slow = !!x.session?.slow;
  return <StateBadge tone={s === 'online' ? (slow ? 'warning' : 'success') : s === 'revoked' || s === 'banned' ? 'error' : s === 'back' ? 'warning' : 'neutral'}>{{ online: slow ? w.slowed : w.online, offline: w.offline, banned: w.presence.banned, revoked: w.revokedState, back: x.back === WAITS ? w.waits : w.backSoon }[s]}</StateBadge>;
}
export function MachineState({ x }: { x: Machine }) { const { w, t } = useDesk(), s = presence(t, x); return <StateBadge tone={{ on: 'success', away: 'neutral', back: 'warning', banned: 'error' }[s] as 'success'}>{w.presence[s]}</StateBadge>; }

const find = (t: Tenant, { kind, id }: Of) => (kind === 'device' ? t.devices : t.machines).find((x) => x.id === id);
const SPANS = [15, 60, 1440, 0];
/** Send away, keep out, let in: for a client and for a machine behind a gateway alike. `ui` belongs on the page once. */
export function useOut() {
  const d = useDesk(), { w, t, act } = d, [of, setOf] = useState<Of | null>(null), [span, setSpan] = useState(60), it = of && find(t, of);
  const text = !it ? '' : 'os' in it ? (it.behind ? w.banText.gateway : w.banText.device) : w.banText.machine;
  const buttons = (x: Of, name: string, wide = false): ReactNode => {
    const out = banOf(t, x.id), it = find(t, x), here = it && ('os' in it ? !!it.session : presence(t, it) === 'on'), size = wide ? 'sm' : 'xs', look = wide ? 'outline' : 'ghost';
    const press = (label: string, icon: IconDefinition, go: () => void) => <Button key={label} size={size} variant={look} iconOnly={!wide} aria-label={wide ? undefined : `${label}: ${name}`} title={wide ? undefined : label} onClick={(e) => { e.stopPropagation(); go(); }}><Icon icon={icon} className={wide ? undefined : 'h-3 w-3'} />{wide && <> {label}</>}</Button>;
    return <>{here && press(w.kick, faXmark, () => act((v) => kick(v, t.id, x.kind, x.id), x.kind === 'machine' ? w.kickedMachine : w.kicked))}{out ? press(w.unblock, faDoorOpen, () => act((v) => unban(v, t.id, x.id))) : press(w.block1, faBan, () => { setSpan(60); setOf(x); })}</>;
  };
  const ui = (
    <Dialog title={it ? w.blockTitle(it.name) : ''} open={!!it} close={() => setOf(null)} label={w.block1} send={() => { if (of) act((v) => ban(v, t.id, of.kind, of.id, span || null)); setOf(null); }}>
      <p className="text-sm text-text-secondary">{text}</p>
      <Select id="ban-span" label={w.howLong} value={String(span)} options={SPANS.map((v) => ({ value: String(v), label: w.spans[v] }))} onChange={(e) => setSpan(Number(e.target.value))} />
    </Dialog>
  );
  return { buttons, ui };
}

/* The access log */
export function whyOf(d: Desk, f: Flow): string {
  const { w, t } = d;
  if (f.why === 'filter') return `${w.why.filter}: ${f.category === 'list' || !f.category ? w.closedBy.list : w.categories[f.category][0]}`;
  if (f.why !== 'rule') return w.why[f.why];
  const i = t.rules.findIndex((r) => r.id === f.rule);
  return i < 0 ? w.ruleGone : w.ruleN(String(i + 1));
}
export function Flows({ rows, caption, empty, who = true, onOpen }: { rows: readonly Flow[]; caption: string; empty: string; /** Name whose attempt it was. */ who?: boolean; onOpen?: (of: Of) => void }) {
  const d = useDesk(), { w, f } = d;
  return (
    <Rows caption={caption} rows={rows} id={(x) => x.id} empty={empty} onOpen={onOpen && ((x) => onOpen({ kind: x.kind, id: x.ref }))} columns={[
      { key: 'at', header: w.time, hideBelow: who ? 'sm' : undefined, render: (x) => <span className="text-xs whitespace-nowrap tabular-nums">{f.time(x.at)}</span> },
      ...(who ? [{ key: 'who', header: w.who, render: (x: Flow) => <><span className="block font-medium">{x.name}</span>{x.via && <span className="block text-xs text-text-secondary">{w.behind(x.via)}</span>}<span className="block text-xs break-all text-text-secondary sm:hidden">→ <Mono>{x.dest}</Mono></span></> }] : []),
      { key: 'to', header: w.to, hideBelow: who ? 'sm' : undefined, render: (x) => <Two a={<Mono>{x.dest}</Mono>} b={x.to === 'any' ? undefined : targetName(d, x.to)} /> },
      { key: 'service', header: w.service, hideBelow: 'md', render: (x) => (x.service === 'any' ? '–' : w.services[x.service]) },
      { key: 'why', header: w.answer, render: (x) => <span className="flex flex-col items-start gap-1"><StateBadge tone={x.allow ? 'success' : 'error'}>{x.allow ? w.verdict.yes : w.verdict.no}</StateBadge><span className="text-xs text-text-secondary">{whyOf(d, x)}</span></span> },
    ]} />
  );
}

const Head = ({ children }: { children: ReactNode }) => <h3 className="text-sm font-semibold">{children}</h3>;
export function Subject({ of, close, open }: { of: Of | null; close: () => void; /** Turn to another one from here. */ open: (of: Of) => void }) {
  const { w, t } = useDesk(), it = of && find(t, of), out = useOut();
  return (
    <>
      <Drawer open={!!it} onClose={close} title={it?.name ?? ''} closeLabel={w.close} className="w-full max-w-xl">{it && <div key={it.id} className="space-y-6">{'os' in it ? <OfDevice x={it} out={out} open={open} /> : <OfMachine x={it} out={out} open={open} />}<Tried of={it} /></div>}</Drawer>
      {out.ui}
    </>
  );
}
type Part<T> = { x: T; out: ReturnType<typeof useOut>; open: (of: Of) => void };

function OfDevice({ x, out, open }: Part<Device>) {
  const d = useDesk(), { w, t, f, world, act } = d, [ask, setAsk] = useState<Question | null>(null), g = groupOf(t, x), u = userOf(t, x), s = x.session, stopped = banOf(t, x.id);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2"><DeviceState x={x} /><span className="text-sm text-text-secondary">{u ? `${u.name}, ${g.name}` : w.gateway}</span>{stopped && <span className="text-xs text-text-secondary">{w.untilWhen}: {stopped.until ? f.time(stopped.until) : w.forever}</span>}</div>
      <div className="flex flex-wrap gap-2">
        {!s && !x.revoked && !stopped && <Button size="sm" onClick={() => act((v) => connect(v, t.id, x.id, x.last?.city ?? t.servers[0]?.city ?? 'berlin'))}><Icon icon={faPlug} /> {w.connect}</Button>}
        {!x.revoked && out.buttons({ kind: 'device', id: x.id }, x.name, true)}
        <Button size="sm" variant="outline" onClick={() => act((v) => renew(v, t.id, x.id), w.renewed)}><Icon icon={faRotate} /> {w.renew}</Button>
        {!x.revoked && <Button size="sm" variant="outline" onClick={() => setAsk({ title: `${w.revoke}: ${x.name}`, text: w.revokeText(x.name), label: w.revoke, yes: () => act((v) => revoke(v, t.id, x.id)) })}><Icon icon={faTrash} /> {w.revoke}</Button>}
      </div>
      <DescriptionList dense messages={{ copy: w.copy, copied: w.copied }} items={[
        { label: w.tunnelIp, value: x.ip ?? w.noIp, mono: !!x.ip }, { label: w.system, value: w.os[x.os] },
        { label: w.server, value: t.servers.find((v) => v.id === s?.server)?.name, hidden: !s }, { label: w.publicIp, value: s && `${s.from}, ${w.cities[s.city]}`, hidden: !s }, { label: w.since, value: s && f.ago(world.now - s.since), hidden: !s },
        { label: w.received, value: s && `${f.n(s.rx)} MB`, hidden: !s }, { label: w.sentData, value: s && `${f.n(s.tx)} MB`, hidden: !s },
        { label: w.serial, value: x.serial, mono: true }, { label: w.until, value: x.revoked ? w.revokedState : f.day(x.until) },
      ]} />
      {x.behind && <Behind x={x} open={open} out={out} />}
      <div className="space-y-2"><div className="flex items-center justify-between"><Head>{w.data}</Head><Button size="xs" variant="ghost" onClick={() => act((v) => topUp(v, t.id, x.id))}>{w.topUp}</Button></div><Meter value={x.used} of={g.quota} label={w.data} text={w.of(f.gb(x.used), f.gb(g.quota))} /></div>
      {!x.revoked && <div className="space-y-2"><Head>{w.profile}</Head><p className="text-xs text-text-secondary">{w.profileText}</p><Code label={w.profile}>{profile(t, x)}</Code></div>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}
function Behind({ x, open, out }: Part<Device>) {
  const { w, t } = useDesk(), b = x.behind!, all = t.machines.filter((m) => m.gateway === x.id), rules = translation(b), s = b.mode === 'bridged' ? t.subnets.find((y) => y.id === b.subnet) : null;
  return (
    <>
      <div className="space-y-2"><Head>{w.gwModes[b.mode]}</Head><p className="text-xs text-text-secondary">{w.gwModeText[b.mode]}</p>{b.mode === 'routed' ? <Lan lan={b.lan} seen={b.seen} /> : <p className="text-sm">{s?.name} <Mono>{s?.cidr}</Mono></p>}</div>
      {rules && <div className="space-y-2"><Head>{w.translation}</Head><p className="text-xs text-text-secondary">{w.standInText} {w.translationText}</p><Code label={w.translation}>{rules}</Code></div>}
      <Panel title={w.machinesBehind} flush><MachineRows rows={all} open={open} out={out} /></Panel>
    </>
  );
}
export function Lan({ lan, seen }: { lan: string; seen: string }) {
  const { w } = useDesk();
  return <dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-xs text-text-secondary">{w.lan}</dt><dd><Mono>{lan}</Mono></dd></div><div><dt className="text-xs text-text-secondary">{w.seen}</dt><dd className="flex flex-wrap items-center gap-2"><Mono>{seen}</Mono>{lan !== seen && <StateBadge tone="info">{w.standIn}</StateBadge>}</dd></div></dl>;
}
export function MachineRows({ rows, open, out }: { rows: readonly Machine[]; open: (of: Of) => void; out: ReturnType<typeof useOut> }) {
  const { w, t, f } = useDesk();
  return (
    <Rows caption={w.machinesBehind} rows={rows} id={(m) => m.id} empty={w.heard} onOpen={(m) => open({ kind: 'machine', id: m.id })} columns={[
      { key: 'name', header: w.name, render: (m) => { const seen = seenIp(t, m); return <><span className="block font-medium">{m.name}</span><span className="block text-text-secondary"><Mono>{m.mac ?? m.ip}</Mono>{seen !== m.ip && <Mono className="inline-block">&nbsp;→ {seen}</Mono>}</span></>; } },
      { key: 'state', header: w.state, render: (m) => <MachineState x={m} /> },
      { key: 'rate', header: w.rate, hideBelow: 'sm', render: (m) => <span className="text-xs whitespace-nowrap tabular-nums">{m.rate ? f.mbit(m.rate) : '–'}</span> },
      { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (m) => <span className="flex justify-end">{out.buttons({ kind: 'machine', id: m.id }, m.name)}</span> },
    ]} />
  );
}
function OfMachine({ x, out, open }: Part<Machine>) {
  const { w, t, f, world } = useDesk(), g = gatewayOf(t, x), stopped = banOf(t, x.id), seen = seenIp(t, x);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2"><MachineState x={x} /><button type="button" className="text-sm text-primary hover:underline" onClick={() => open({ kind: 'device', id: g.id })}>{w.behind(g.name)}</button>{stopped && <span className="text-xs text-text-secondary">{w.untilWhen}: {stopped.until ? f.time(stopped.until) : w.forever}</span>}</div>
      <div className="flex flex-wrap gap-2">{out.buttons({ kind: 'machine', id: x.id }, x.name, true)}</div>
      <DescriptionList dense messages={{ copy: w.copy, copied: w.copied }} items={[
        { label: w.address, value: x.ip, mono: true }, { label: w.seen, value: seen, mono: true, hidden: seen === x.ip }, { label: w.mac, value: x.mac, mono: true, hidden: !x.mac }, { label: w.kindOf, value: w.gwModes[g.behind.mode] },
        { label: w.ends, value: x.until && f.ago(x.until - world.now), hidden: !x.until }, { label: w.rate, value: x.rate ? f.mbit(x.rate) : '–' }, { label: w.data, value: f.gb(x.used) },
      ]} />
    </>
  );
}
function Tried({ of }: { of: Device | Machine }) {
  const { w, t, go } = useDesk(), gate = 'os' in of && !!of.behind, rows = t.flows.filter((f) => (gate ? f.via === of.name : f.ref === of.id));
  return <Panel title={w.tried} flush end={<Button size="xs" variant="ghost" onClick={() => go('logs', { find: of.name })}>{w.wholeLog}</Button>}><Flows rows={rows.slice(0, 8)} caption={w.tried} empty={w.noFlows} who={gate} /></Panel>;
}

/** Everyone kept out now. */
export function Blocked({ open, out }: { open: (of: Of) => void; out: ReturnType<typeof useOut> }) {
  const { w, t, f } = useDesk();
  return (
    <Panel title={<span className="flex items-center gap-2">{w.blockedList}<StateBadge tone={t.bans.length ? 'error' : 'neutral'}>{t.bans.length}</StateBadge></span>} flush>
      {t.bans.length ? <Rows caption={w.blockedList} rows={t.bans} id={(b) => b.id} empty="" onOpen={(b) => open({ kind: b.kind, id: b.ref })} columns={[
        { key: 'name', header: w.who, render: (b) => <Two a={b.name} b={(() => { const m = t.machines.find((x) => x.id === b.ref); return m ? w.behind(gatewayOf(t, m).name) : w.direct; })()} /> },
        { key: 'until', header: w.untilWhen, render: (b) => <span className="text-xs tabular-nums">{b.until ? f.time(b.until) : w.forever}</span> }, { key: 'by', header: w.blockedBy, hideBelow: 'sm', render: (b) => <span className="text-xs">{w.by[b.by]}</span> },
        { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (b) => <span className="flex justify-end">{out.buttons({ kind: b.kind, id: b.ref }, b.name)}</span> },
      ]} /> : <p className={cn('flex items-center gap-2 px-4 py-3 text-sm text-text-secondary')}><Icon icon={faCircleCheck} className="h-3.5 w-3.5 text-success" />{w.nobodyBlocked}</p>}
    </Panel>
  );
}
