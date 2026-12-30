'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { faCheck, faCircleCheck, faCircleXmark, faLock, faLockOpen, faPlug, faPlus, faTriangleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { AreaChart } from '@/modules/ui/Chart/charts/AreaChart';
import { Input } from '@/modules/ui/Input';
import { SearchBar } from '@/modules/ui/SearchBar';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Choice, Icon, ring } from '../Frame';
import { layout, show, size, sure } from './net';
import { archive, CHANGED, check, type Archive, type Trick } from './record';
import { Blocked, DeviceState, Flows, iconOf, MachineState, stateOf, Subject, useOut, whyOf, type Of } from './subject';
import { cityOptions, Dialog, Meter, Mono, NetMap, Panel, Rows, StateBadge, Sure, told, TONE, Two, useDesk, type Question } from './ui';
import { addTenant, clients, closeAlert, connect, freeTenant, gatewayOf, gateways, groupOf, online, on, PLANS, POOL, presence, present, REGIONS, saveSettings, seenIp, setTenant, STEPS, userOf, type City, type Decision, type Device, type Machine, type Plan, type Severity } from './world';
import type { Page } from './words';

const SIGN: Record<Severity, typeof faCheck> = { info: faCircleCheck, warning: faTriangleExclamation, critical: faCircleXmark };

function Speed({ height = 190 }: { height?: number }) {
  const { w, t, f, lang } = useDesk(), points = t.traffic;
  return <AreaChart ariaLabel={`${w.speed}, ${lang === 'tr' ? 'Mbit/sn' : 'Mbit/s'}`} height={height} xAxis="time" zoom={false} locale={lang} yFormat={(v) => f.n(v, 1)} showLegend legendPosition="top" series={[{ id: 'down', name: w.down, color: 'var(--chart-1)', data: points.map((p) => ({ x: p.at, y: p.down })) }, { id: 'up', name: w.up, color: 'var(--chart-2)', data: points.map((p) => ({ x: p.at, y: p.up })) }]} />;
}
function Figure({ label, value, of, page, tone }: { label: string; value: ReactNode; of?: number; page: Page; tone?: string }) {
  const { go } = useDesk();
  return <button type="button" onClick={() => go(page)} className={`min-w-0 rounded-xl border border-border bg-surface-raised px-4 py-3 text-start hover:border-border-strong ${ring}`}><span className="block truncate text-xs text-text-secondary">{label}</span><span className={cn('mt-1 block truncate text-2xl font-semibold tabular-nums', tone)}>{value}{of !== undefined && <span className="text-base font-normal text-text-secondary"> / {of}</span>}</span></button>;
}
function Log({ n }: { n: number }) {
  const d = useDesk(), { t, f, w } = d;
  return <ol className="divide-y divide-border">{t.log.slice(0, n).map((e) => <li key={e.id} className="flex items-baseline gap-3 py-2 text-sm first:pt-0 last:pb-0"><time className="shrink-0 text-xs text-text-secondary tabular-nums">{f.time(e.at)}</time><span className="min-w-0">{told(d, e)}</span></li>)}{!t.log.length && <li className="text-sm text-text-secondary">{w.nothing}</li>}</ol>;
}

export function Overview() {
  const d = useDesk(), { w, t, f, go } = d, last = t.traffic.at(-1), alerts = t.alerts.filter((a) => a.open), up = t.servers.filter((g) => g.state === 'up').length, people = clients(t), gates = gateways(t), joined = gates.filter((g) => g.session).length;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <Figure page="live" label={w.onlineNow} value={people.filter((x) => x.session).length} of={people.length} />
        <Figure page="gateways" label={w.gatewaysOn} value={joined} of={gates.length} tone={joined < gates.length ? 'text-error-fg' : undefined} />
        <Figure page="live" label={w.behindNow} value={present(t).length} of={t.machines.length} />
        <Figure page="servers" label={w.serversUp} value={up} of={t.servers.length} tone={up < t.servers.length ? 'text-warning-fg' : undefined} />
        <Figure page="traffic" label={w.speed} value={f.mbit((last?.down ?? 0) + (last?.up ?? 0))} />
        <Figure page="alerts" label={w.openAlerts} value={alerts.length} tone={alerts.length ? 'text-warning-fg' : undefined} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[3fr_2fr]">
        <NetMap className="self-start border border-border" />
        <div className="min-w-0 space-y-4"><Panel title={w.speed}><Speed /></Panel><Panel title={w.latest} end={<Button size="xs" variant="ghost" onClick={() => go('record')}>{w.all}</Button>}><Log n={5} /></Panel></div>
      </div>
    </>
  );
}

function Steps({ x }: { x: Decision }) {
  const { w, f } = useDesk();
  return (
    <ol className="space-y-2.5">
      {STEPS.map((s, i) => {
        const found = x.steps.find((y) => y.step === s);
        return <li key={s} style={{ animationDelay: `${i * 160}ms` }} className={cn('kui-arrive flex gap-3 text-sm', !found && 'text-text-disabled')}><span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', !found ? 'border border-border' : found.mark === 'ok' ? 'bg-success-subtle text-success-fg' : found.mark === 'warn' ? 'bg-warning-subtle text-warning-fg' : 'bg-error-subtle text-error-fg')}>{found && <Icon icon={found.mark === 'ok' ? faCheck : found.mark === 'warn' ? faTriangleExclamation : faXmark} className="h-2.5 w-2.5" />}</span><span className="min-w-0"><span className="block font-medium">{w.steps[s]}</span>{found && <span className="block text-text-secondary">{w.found[`${s}.${found.why}`]({ a: found.a ?? '', b: found.city ? w.cities[found.city] : '', n: f.n(found.n ?? 0, 1) })}</span>}</span></li>;
      })}
    </ol>
  );
}
type Row = { of: Of; x: Device | Machine; name: string; sub: string; via: string; server?: string; ip: string; seen?: string; since?: number; rate: number; slow: boolean };
const KINDS = ['all', 'client', 'gateway', 'machine'] as const;
export function Live({ find = '' }: { find?: string }) {
  const d = useDesk(), { w, t, f, world, go } = d, out = useOut(), [open, setOpen] = useState<Of | null>(null), [kind, setKind] = useState<(typeof KINDS)[number]>('all'), [text, setText] = useState(find);
  // Whoever was just sent away stays in the list for the few seconds until it is back.
  const servers = (x: Device) => t.servers.find((v) => v.id === x.session?.server)?.name;
  const all: Row[] = [
    ...t.devices.filter((x) => ['online', 'back'].includes(stateOf(t, x))).map((x): Row => ({ of: { kind: 'device', id: x.id }, x, name: x.name, sub: x.behind ? w.machinesN(f.n(t.machines.filter((m) => m.gateway === x.id).length)) : (userOf(t, x)?.name ?? ''), via: w.direct, server: servers(x), ip: x.ip ?? '–', since: x.session?.since, rate: x.session?.rate ?? 0, slow: !!x.session?.slow })),
    ...t.machines.filter((m) => ['on', 'back'].includes(presence(t, m))).map((m): Row => { const g = gatewayOf(t, m), seen = seenIp(t, m); return { of: { kind: 'machine', id: m.id }, x: m, name: m.name, sub: w.behind(g.name), via: g.name, server: servers(g), ip: seen, seen: seen === m.ip ? undefined : m.ip, since: g.session?.since, rate: m.rate, slow: false }; }),
  ];
  const kindOf = (r: Row) => (!('os' in r.x) ? 'machine' : r.x.behind ? 'gateway' : 'client'), q = text.trim().toLocaleLowerCase(d.lang), rows = all.filter((r) => (kind === 'all' || kindOf(r) === kind) && (!q || [r.name, r.sub, r.ip, r.seen, r.via, 'mac' in r.x ? r.x.mac : ''].some((v) => v?.toLocaleLowerCase(d.lang).includes(q))));
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1 sm:max-w-xs"><SearchBar id="find-live" label={w.search} placeholder={w.search} clearLabel={w.clear} value={text} onChange={setText} onClear={() => setText('')} /></div>
        <Choice label={w.kindOf} options={KINDS} value={kind} name={(k) => <>{w.kinds[k]} <span className="tabular-nums opacity-75">{k === 'all' ? all.length : all.filter((r) => kindOf(r) === k).length}</span></>} onChange={setKind} />
      </div>
      <Panel flush>
        <Rows caption={w.pages.live} rows={rows} id={(r) => `${r.of.kind}${r.of.id}`} empty={q ? w.nothing : w.nobody} onOpen={(r) => setOpen(r.of)} columns={[
          { key: 'who', header: w.who, render: (r) => <span className="flex items-center gap-2.5"><Icon icon={iconOf(r.x)} className={cn('h-3.5 w-3.5 shrink-0', kindOf(r) === 'machine' ? 'text-text-secondary' : 'text-primary')} /><Two a={r.name} b={r.sub} /></span> },
          { key: 'state', header: w.state, hideBelow: 'sm', render: (r) => ('os' in r.x ? <DeviceState x={r.x} /> : <MachineState x={r.x} />) },
          { key: 'via', header: w.through, hideBelow: 'md', render: (r) => <Two a={r.via} b={r.server} /> },
          { key: 'ip', header: w.address, hideBelow: 'md', render: (r) => <Two a={<Mono>{r.ip}</Mono>} b={r.seen && <Mono>{r.seen}</Mono>} /> },
          { key: 'since', header: w.since, hideBelow: 'lg', render: (r) => <span className="text-xs tabular-nums">{r.since ? f.ago(world.now - r.since) : '–'}</span> },
          { key: 'rate', header: w.rate, hideBelow: 'sm', render: (r) => <span className={cn('text-xs whitespace-nowrap tabular-nums', r.slow && 'font-semibold text-warning-fg')}>{r.rate ? f.mbit(r.rate) : '–'}</span> },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (r) => <span className="flex justify-end">{out.buttons(r.of, r.name)}</span> },
        ]} />
      </Panel>
      <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title={w.pages.logs} flush end={<Button size="xs" variant="ghost" onClick={() => go('logs')}>{w.wholeLog}</Button>}><Flows rows={t.flows.slice(0, 6)} caption={w.pages.logs} empty={w.noFlows} onOpen={setOpen} /></Panel>
        <Blocked open={setOpen} out={out} />
      </div>
      {out.ui}<Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </>
  );
}

export function Logs({ find = '' }: { find?: string }) {
  const d = useDesk(), { w, t, f } = d, [text, setText] = useState(find), [only, setOnly] = useState(false), [open, setOpen] = useState<Of | null>(null), q = text.trim().toLocaleLowerCase(d.lang);
  const rows = t.flows.filter((x) => (!only || !x.allow) && (!q || [x.name, x.via, x.dest, whyOf(d, x), w.services[x.service]].some((v) => v?.toLocaleLowerCase(d.lang).includes(q))));
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-48 flex-1 sm:max-w-xs"><SearchBar id="find-log" label={w.search} placeholder={w.search} clearLabel={w.clear} value={text} onChange={setText} onClear={() => setText('')} /></div>
        <Toggle id="only" size="sm" label={w.onlyDenied} checked={only} onChange={setOnly} /><span className="ms-auto text-xs text-text-secondary tabular-nums">{w.of(f.n(rows.length), f.n(t.flows.length))}</span>
      </div>
      <Panel flush><Flows rows={rows.slice(0, 80)} caption={w.pages.logs} empty={q ? w.nothing : w.noFlows} onOpen={setOpen} /></Panel>
      <Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </>
  );
}

export function Door({ far }: { /** Opened to show a trip nobody can make. */ far?: boolean }) {
  const d = useDesk(), { w, t, f, act } = d;
  const [form, setForm] = useState<{ device: string; city: City }>({ device: '', city: far ? 'singapore' : 'porto' }), [open, setOpen] = useState<string | null>(null);
  const device = t.devices.find((x) => x.id === form.device) ?? clients(t).find((x) => (far ? x.session : !x.session && !x.revoked)) ?? t.devices[0], shown = t.decisions.find((x) => x.id === open) ?? t.decisions[0];
  const name = (id: string) => t.devices.find((x) => x.id === id)?.name ?? '–';
  return (
    <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-[2fr_3fr]">
      <Panel title={w.knock} text={w.knockText}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Select id="k-device" label={w.client} options={t.devices.map((x) => ({ value: x.id, label: x.behind ? `${x.name} (${w.gateway})` : x.name }))} value={device?.id ?? ''} onChange={(e) => setForm({ ...form, device: e.target.value })} /><Select id="k-city" label={w.from} options={cityOptions(w)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value as City })} /></div>
        <Button className="mt-3" disabled={!device} onClick={() => { act((x) => connect(x, t.id, device.id, form.city)); setForm({ ...form, device: device.id }); setOpen(null); }}><Icon icon={faPlug} /> {w.connect}</Button>
        <div className="mt-5 border-t border-border pt-4" aria-live="polite">
          {shown ? <><p className="mb-3 flex flex-wrap items-center gap-2 text-sm"><strong className="font-semibold">{name(shown.device)}</strong><span className="text-text-secondary">{w.cities[shown.city]}, {f.time(shown.at)}</span><End x={shown} /></p><Steps key={shown.id} x={shown} /></> : <p className="text-sm text-text-secondary">{w.noDecision}</p>}
        </div>
      </Panel>
      <Panel title={w.decisions} flush>
        <Rows caption={w.decisions} rows={t.decisions.slice(0, 14)} id={(x) => x.id} empty={w.noDecision} onOpen={(x) => setOpen(x.id)} tone={(x) => (x.id === shown?.id ? 'bg-surface-overlay' : undefined)} columns={[
          { key: 'at', header: w.time, render: (x) => <span className="text-xs tabular-nums">{f.time(x.at)}</span> }, { key: 'device', header: w.client, render: (x) => name(x.device) }, { key: 'city', header: w.from, hideBelow: 'sm', render: (x) => w.cities[x.city] }, { key: 'end', header: w.answer, render: (x) => <End x={x} /> },
        ]} />
      </Panel>
    </div>
  );
}
function End({ x }: { x: Decision }) { const { w } = useDesk(); return <StateBadge tone={x.end === 'in' ? 'success' : x.end === 'slow' ? 'warning' : 'error'}>{w.end[x.end]}</StateBadge>; }

export function Traffic() {
  const { w, t, f } = useDesk(), rows = t.devices.filter((x) => !x.revoked).sort((a, b) => b.used / groupOf(t, b).quota - a.used / groupOf(t, a).quota);
  return (
    <>
      <Panel title={w.speed}><Speed height={260} /></Panel>
      <Panel title={w.perDevice} flush><Rows caption={w.perDevice} rows={rows} id={(x) => x.id} empty={w.nothing} columns={[
        { key: 'name', header: w.client, render: (x) => <Two a={x.name} b={groupOf(t, x).name} /> }, { key: 'used', header: w.data, className: 'w-1/2', render: (x) => { const g = groupOf(t, x); return <Meter value={x.used} of={g.quota} label={`${w.data}: ${x.name}`} text={w.of(f.gb(x.used), f.gb(g.quota))} />; } }, { key: 'rate', header: w.rate, hideBelow: 'sm', align: 'right', render: (x) => <span className="text-xs whitespace-nowrap tabular-nums">{x.session ? f.mbit(x.session.rate) : '–'}</span> },
      ]} /></Panel>
    </>
  );
}

export function Alerts() {
  const d = useDesk(), { w, t, f, act } = d, open = t.alerts.filter((a) => a.open).length;
  return (
    <Panel title={w.pages.alerts} end={open > 0 && <Button size="sm" variant="outline" onClick={() => act((x) => closeAlert(x, t.id))}><Icon icon={faCheck} /> {w.allDone}</Button>}>
      {!t.alerts.length && <p className="text-sm text-text-secondary">{w.noAlerts}</p>}
      <ul className="divide-y divide-border">{t.alerts.map((a) => <li key={a.id} className={cn('flex items-center gap-3 py-3 first:pt-0 last:pb-0', !a.open && 'opacity-60')}><StateBadge tone={TONE[a.severity]}><Icon icon={SIGN[a.severity]} className="me-1 h-3 w-3" />{w.severity[a.severity]}</StateBadge><span className="min-w-0 flex-1 text-sm">{told(d, a)}<span className="block text-xs text-text-secondary tabular-nums">{f.time(a.at)}</span></span>{a.open ? <Button size="xs" variant="outline" onClick={() => act((x) => closeAlert(x, t.id, a.id))}>{w.done}</Button> : <span className="text-xs text-text-secondary">{w.closed}</span>}</li>)}</ul>
    </Panel>
  );
}

const TRICKS = ['none', 'line', 'seal', 'all'] as const;
function Sealed() {
  const { w } = useDesk(), [trick, setTrick] = useState<Trick>('none'), [found, setFound] = useState<{ a: Archive; r: Awaited<ReturnType<typeof check>> } | null>(null);
  useEffect(() => { let gone = false; void archive(trick).then(async (a) => { const r = await check(a); if (!gone) setFound({ a, r }); }); return () => { gone = true; }; }, [trick]);
  return (
    <div className="space-y-4">
      <p className="max-w-3xl text-sm text-text-secondary">{w.sealText}</p>
      <Choice label={w.sealed} options={TRICKS} value={trick} name={(x) => w.tricks[x]} onChange={setTrick} className="w-fit" />
      {found && <><ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">{found.a.days.map((day, i) => <li key={i} className={cn('min-w-0 rounded-lg border p-3', found.r.days[i] ? 'border-border' : 'border-error')}><p className="flex items-center justify-between text-sm font-semibold">{w.day(i + 1)}<span className={cn('flex items-center gap-1.5 text-xs font-medium', found.r.days[i] ? 'text-success-fg' : 'text-error-fg')}><Icon icon={found.r.days[i] ? faLock : faLockOpen} className="h-3 w-3" />{found.r.days[i] ? w.fits : w.broken}</span></p><ul className="mt-2 space-y-1 text-xs">{day.map((e, j) => <li key={j} className={cn(trick !== 'none' && i === CHANGED.day && j === CHANGED.line && 'rounded bg-warning-subtle px-1 text-warning-fg')}><span className="tabular-nums">{e.time}</span> {e.who} {w.acts[e.what]}</li>)}</ul><Mono className="mt-2 block truncate text-text-secondary">{found.a.seals[i]}</Mono></li>)}</ol>
        <p role="status" className={cn('text-sm font-medium', found.r.elsewhere ? 'text-success-fg' : 'text-error-fg')}>{found.r.elsewhere ? w.elsewhereOk : w.elsewhereNo}</p></>}
    </div>
  );
}
export function RecordPage() {
  const d = useDesk(), { w, t, f } = d, [tab, setTab] = useState<'log' | 'sealed'>('log');
  return (
    <>
      <Choice label={w.pages.record} options={['log', 'sealed'] as const} value={tab} name={(x) => w[x]} onChange={setTab} className="w-fit" />
      {tab === 'sealed' ? <Panel><Sealed /></Panel> : <Panel flush><Rows caption={w.log} rows={t.log.slice(0, 60)} id={(e) => e.id} empty={w.nothing} columns={[{ key: 'at', header: w.time, render: (e) => <span className="text-xs whitespace-nowrap tabular-nums">{f.time(e.at)}</span> }, { key: 'what', header: w.what, render: (e) => told(d, e) }, { key: 'by', header: w.person, hideBelow: 'sm', render: (e) => <span className="text-text-secondary">{w.by[e.by]}</span> }]} /></Panel>}
    </>
  );
}

export function SettingsPage() {
  const { w, t, f, act } = useDesk(), s = t.settings, pick = (id: 'rekey' | 'mtu' | 'keep', label: string, list: number[], name: (v: number) => string) => <Select id={`set-${id}`} label={label} value={String(s[id])} options={list.map((v) => ({ value: String(v), label: name(v) }))} onChange={(e) => act((x) => saveSettings(x, t.id, { [id]: Number(e.target.value) }))} />;
  return (
    <Panel className="max-w-3xl">
      <div className="space-y-6">
        <Toggle id="mfa" label={w.mfa} description={w.mfaText} checked={s.mfa} onChange={(v) => act((x) => saveSettings(x, t.id, { mfa: v }))} />
        <Toggle id="far" label={w.travel} description={w.travelText} checked={s.travel} onChange={(v) => act((x) => saveSettings(x, t.id, { travel: v }))} />
        <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-3">{pick('rekey', w.rekey, [15, 30, 60, 120], (v) => w.minutes(f.n(v)))}{pick('mtu', w.mtu, [1280, 1380, 1420, 1500], String)}{pick('keep', w.keep, [90, 180, 365, 730], (v) => w.days(f.n(v)))}</div>
      </div>
    </Panel>
  );
}

export function Tenants() {
  const { w, f, world, act, go } = useDesk(), [ask, setAsk] = useState<Question | null>(null), [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', plan: 'team' as Plan, city: 'warsaw' as City });
  const used = world.tenants.some((t) => t.name.toLowerCase() === form.name.trim().toLowerCase()), wrong = !form.name.trim() ? w.wrong.name : used ? w.wrong.used : undefined, next = freeTenant(world, PLANS[form.plan].prefix);
  const pool = sure(POOL), window = { from: pool.from, to: pool.from + 16383 }, stretches = layout(window, world.tenants.map((t) => ({ block: sure(t.block), of: t })));
  const total = world.tenants.reduce((n, t) => n + online(t).length, 0);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{([[w.pages.tenants, world.tenants.length], [w.serversAll, world.tenants.reduce((n, t) => n + t.servers.length, 0)], [w.clients, total], [w.speed, `${f.mbit(world.tenants.reduce((n, t) => n + (t.traffic.at(-1)?.down ?? 0) + (t.traffic.at(-1)?.up ?? 0), 0))}`]] as const).map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-surface-raised px-4 py-3"><p className="text-xs text-text-secondary">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></div>)}</div>
      <Panel title={<>{w.pool} <Mono className="font-normal text-text-secondary">{POOL}</Mono></>} text={w.poolText}>
        <div className="flex h-10 gap-px overflow-hidden rounded-md bg-border">{stretches.map((x) => <span key={x.from} title={x.of ? `${x.of.name}, ${x.of.block}` : show(x.from)} style={{ flexGrow: (x.to - x.from + 1) / 256, flexBasis: 0 }} className={cn('flex min-w-0 items-center justify-center overflow-hidden px-1 text-xs', x.of ? 'bg-primary font-medium text-primary-fg' : 'bg-surface-sunken text-text-secondary')}><span className="truncate">{x.of ? x.of.name : w.free}</span></span>)}</div>
        <p className="mt-1.5 flex justify-between text-text-secondary"><Mono>{show(window.from)}</Mono><Mono>{show(window.to)}</Mono></p>
      </Panel>
      <Panel title={w.pages.tenants} flush end={<Button size="sm" onClick={() => { setForm({ name: '', plan: 'team', city: 'warsaw' }); setTried(false); setAdding(true); }}><Icon icon={faPlus} /> {w.addTenant}</Button>}>
        <Rows caption={w.pages.tenants} rows={world.tenants} id={(t) => t.id} empty={w.nothing} columns={[
          { key: 'name', header: w.name, render: (t) => <Two a={t.name} b={w.plans[t.plan]} /> }, { key: 'state', header: w.state, hideBelow: 'sm', render: (t) => <StateBadge tone={t.on ? 'success' : 'error'}>{t.on ? w.active : w.suspended}</StateBadge> },
          { key: 'block', header: w.grid, hideBelow: 'md', render: (t) => <Two a={<Mono>{t.block}</Mono>} b={f.n(size(sure(t.block).prefix))} /> },
          { key: 'devices', header: w.clients, hideBelow: 'sm', render: (t) => <span className="tabular-nums">{w.of(f.n(online(t).length), f.n(t.devices.length))}</span> },
          { key: 'servers', header: w.serversAll, hideBelow: 'lg', render: (t) => <span className="text-sm">{t.servers.map((g) => `${g.name} (${on(t, g.id)})`).join(', ')}</span> },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (t) => <span className="flex justify-end gap-1"><Button size="xs" variant="outline" onClick={() => go('overview', { tenant: t.id })}>{w.openIt}</Button><Button size="xs" variant="ghost" onClick={() => (t.on ? setAsk({ title: `${w.suspend}: ${t.name}`, text: w.suspendText(t.name), label: w.suspend, yes: () => act((x) => setTenant(x, t.id, false)) }) : act((x) => setTenant(x, t.id, true)))}>{t.on ? w.suspend : w.resume}</Button></span> },
        ]} />
      </Panel>
      <Dialog title={w.addTenant} open={adding} close={() => setAdding(false)} send={() => { if (wrong || !next) return setTried(true); act((x) => addTenant(x, form.name, form.plan, form.city, { subnet: w.mainSubnet, group: w.names.everyone, owner: w.ownerName, gateways: w.names.gateways }), w.saved); setAdding(false); }}>
        <Input id="c-name" label={w.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? wrong : undefined} />
        <Select id="c-plan" label={w.plan} options={(Object.keys(PLANS) as Plan[]).map((p) => ({ value: p, label: w.plans[p] }))} value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as Plan })} hint={w.planHint(f.n(PLANS[form.plan].devices), String(PLANS[form.plan].prefix))} />
        <Select id="c-city" label={w.server} options={cityOptions(w, REGIONS)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value as City })} />
        <p className="text-sm">{next ? <>{w.block}: <Mono>{next}</Mono></> : w.noRoomPool}</p>
      </Dialog>
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}
