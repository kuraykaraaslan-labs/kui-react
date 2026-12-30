'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { faCheck, faCircleCheck, faCircleXmark, faLock, faLockOpen, faPlug, faPlus, faTriangleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { AreaChart } from '@/modules/ui/Chart/charts/AreaChart';
import { Input } from '@/modules/ui/Input';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Choice, Icon, ring } from '../Frame';
import { layout, show, size, sure } from './net';
import { archive, CHANGED, check, type Archive, type Trick } from './record';
import { cityOptions, Dialog, Meter, Mono, NetMap, Panel, Rows, StateBadge, Sure, told, TONE, Two, useDesk, type Question } from './ui';
import { addTenant, closeAlert, connect, freeTenant, groupOf, kick, online, on, PLANS, POOL, REGIONS, saveSettings, setTenant, STEPS, usage, userOf, type City, type Decision, type Plan, type Severity } from './world';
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
  const d = useDesk(), { w, t, f, go } = d, last = t.traffic.at(-1), used = t.subnets.reduce((n, s) => { const u = usage(t, s); return [n[0] + u.taken, n[1] + u.taken + u.free]; }, [0, 0]), alerts = t.alerts.filter((a) => a.open), up = t.gateways.filter((g) => g.state === 'up').length, joined = t.sites.filter((s) => s.up).length;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <Figure page="live" label={w.onlineNow} value={online(t).length} of={t.devices.length} />
        <Figure page="gateways" label={w.gatewaysUp} value={up} of={t.gateways.length} tone={up < t.gateways.length ? 'text-warning-fg' : undefined} />
        <Figure page="sites" label={w.officesUp} value={joined} of={t.sites.length} tone={joined < t.sites.length ? 'text-error-fg' : undefined} />
        <Figure page="subnets" label={w.used} value={used[0]} of={used[1]} />
        <Figure page="traffic" label={w.speed} value={f.mbit((last?.down ?? 0) + (last?.up ?? 0))} />
        <Figure page="alerts" label={w.openAlerts} value={alerts.length} tone={alerts.length ? 'text-warning-fg' : undefined} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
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
export function Live({ far }: { /** Opened to show a trip nobody can make. */ far?: boolean }) {
  const d = useDesk(), { w, t, f, world, act } = d, rows = online(t);
  const [form, setForm] = useState<{ device: string; city: City }>({ device: '', city: far ? 'singapore' : 'porto' }), [open, setOpen] = useState<string | null>(null);
  const device = t.devices.find((x) => x.id === form.device) ?? t.devices.find((x) => (far ? x.session : !x.session && !x.revoked)) ?? t.devices[0], shown = t.decisions.find((x) => x.id === open) ?? t.decisions[0];
  const name = (id: string) => t.devices.find((x) => x.id === id)?.name ?? '–';
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title={w.sessions} text={w.of(f.n(rows.length), f.n(t.devices.length))} flush>
          <Rows caption={w.sessions} rows={rows} getRowKey={(x) => x.id} emptyText={w.nobody} columns={[
            { key: 'device', header: w.device, render: (x) => <Two a={x.name} b={userOf(t, x).name} /> },
            { key: 'from', header: w.from, hideBelow: 'sm', render: (x) => <Two a={w.cities[x.session.city]} b={<Mono>{x.session.from}</Mono>} /> },
            { key: 'gateway', header: w.gateway, hideBelow: 'md', render: (x) => t.gateways.find((g) => g.id === x.session.gateway)?.name },
            { key: 'since', header: w.since, hideBelow: 'lg', render: (x) => <span className="text-xs tabular-nums">{f.ago(world.now - x.session.since)}</span> },
            { key: 'rate', header: w.rate, render: (x) => <span className={cn('text-xs whitespace-nowrap tabular-nums', x.session.slow && 'font-semibold text-warning-fg')}>{f.mbit(x.session.rate)}</span> },
            { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (x) => <Button size="xs" variant="ghost" iconOnly aria-label={`${w.kick}: ${x.name}`} title={w.kick} onClick={() => act((y) => kick(y, t.id, x.id))}><Icon icon={faXmark} className="h-3 w-3" /></Button> },
          ]} />
        </Panel>
        <Panel title={w.knock} text={w.knockText}>
          <div className="grid gap-3 sm:grid-cols-2"><Select id="k-device" label={w.device} options={t.devices.map((x) => ({ value: x.id, label: x.name }))} value={device?.id ?? ''} onChange={(e) => setForm({ ...form, device: e.target.value })} /><Select id="k-city" label={w.from} options={cityOptions(w)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value as City })} /></div>
          <Button className="mt-3" disabled={!device} onClick={() => { act((x) => connect(x, t.id, device.id, form.city)); setForm({ ...form, device: device.id }); setOpen(null); }}><Icon icon={faPlug} /> {w.connect}</Button>
          <div className="mt-5 border-t border-border pt-4" aria-live="polite">
            {shown ? <><p className="mb-3 flex flex-wrap items-center gap-2 text-sm"><strong className="font-semibold">{name(shown.device)}</strong><span className="text-text-secondary">{w.cities[shown.city]}, {f.time(shown.at)}</span><End x={shown} /></p><Steps key={shown.id} x={shown} /></> : <p className="text-sm text-text-secondary">{w.noDecision}</p>}
          </div>
        </Panel>
      </div>
      <Panel title={w.decisions} flush>
        <Rows caption={w.decisions} rows={t.decisions.slice(0, 12)} getRowKey={(x) => x.id} emptyText={w.noDecision} onRowClick={(x) => setOpen(x.id)} rowClassName={(x) => (x.id === shown?.id ? 'bg-surface-overlay' : undefined)} columns={[
          { key: 'at', header: w.time, render: (x) => <span className="text-xs tabular-nums">{f.time(x.at)}</span> }, { key: 'device', header: w.device, render: (x) => name(x.device) }, { key: 'city', header: w.from, hideBelow: 'sm', render: (x) => w.cities[x.city] }, { key: 'end', header: w.answer, render: (x) => <End x={x} /> },
        ]} />
      </Panel>
    </>
  );
}
function End({ x }: { x: Decision }) { const { w } = useDesk(); return <StateBadge tone={x.end === 'in' ? 'success' : x.end === 'slow' ? 'warning' : 'error'}>{w.end[x.end]}</StateBadge>; }

export function Traffic() {
  const { w, t, f } = useDesk(), rows = t.devices.filter((x) => !x.revoked).sort((a, b) => b.used / groupOf(t, b).quota - a.used / groupOf(t, a).quota);
  return (
    <>
      <Panel title={w.speed}><Speed height={260} /></Panel>
      <Panel title={w.perDevice} flush><Rows caption={w.perDevice} rows={rows} getRowKey={(x) => x.id} emptyText={w.nothing} columns={[
        { key: 'name', header: w.device, render: (x) => <Two a={x.name} b={groupOf(t, x).name} /> }, { key: 'used', header: w.data, className: 'w-1/2', render: (x) => { const g = groupOf(t, x); return <Meter value={x.used} of={g.quota} label={`${w.data}: ${x.name}`} text={w.of(f.gb(x.used), f.gb(g.quota))} />; } }, { key: 'rate', header: w.rate, align: 'right', render: (x) => <span className="text-xs whitespace-nowrap tabular-nums">{x.session ? f.mbit(x.session.rate) : '–'}</span> },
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
      {found && <><ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">{found.a.days.map((day, i) => <li key={i} className={cn('min-w-0 rounded-lg border p-3', found.r.days[i] ? 'border-border' : 'border-error')}><p className="flex items-center justify-between text-sm font-semibold">{w.day(i + 1)}<span className={cn('flex items-center gap-1.5 text-xs font-medium', found.r.days[i] ? 'text-success-fg' : 'text-error-fg')}><Icon icon={found.r.days[i] ? faLock : faLockOpen} className="h-3 w-3" />{found.r.days[i] ? w.fits : w.broken}</span></p><ul className="mt-2 space-y-1 text-xs">{day.map((e, j) => <li key={j} className={cn(trick !== 'none' && i === CHANGED.day && j === CHANGED.line && 'rounded bg-warning-subtle px-1 text-warning-fg')}><span className="tabular-nums">{e.time}</span> {e.who} {w.acts[e.what]}</li>)}</ul><Mono className="mt-2 block truncate text-text-secondary">{found.a.seals[i]}</Mono></li>)}</ol>
        <p role="status" className={cn('text-sm font-medium', found.r.elsewhere ? 'text-success-fg' : 'text-error-fg')}>{found.r.elsewhere ? w.elsewhereOk : w.elsewhereNo}</p></>}
    </div>
  );
}
export function RecordPage() {
  const d = useDesk(), { w, t, f } = d, [tab, setTab] = useState<'log' | 'sealed'>('log');
  return (
    <>
      <Choice label={w.pages.record} options={['log', 'sealed'] as const} value={tab} name={(x) => w[x]} onChange={setTab} className="w-fit" />
      {tab === 'sealed' ? <Panel><Sealed /></Panel> : <Panel flush><Rows caption={w.log} rows={t.log.slice(0, 60)} getRowKey={(e) => e.id} emptyText={w.nothing} columns={[{ key: 'at', header: w.time, render: (e) => <span className="text-xs whitespace-nowrap tabular-nums">{f.time(e.at)}</span> }, { key: 'what', header: w.what, render: (e) => told(d, e) }, { key: 'by', header: w.person, hideBelow: 'sm', render: (e) => <span className="text-text-secondary">{w.by[e.by]}</span> }]} /></Panel>}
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{([[w.pages.tenants, world.tenants.length], [w.gatewaysAll, world.tenants.reduce((n, t) => n + t.gateways.length, 0)], [w.onlineNow, total], [w.speed, `${f.mbit(world.tenants.reduce((n, t) => n + (t.traffic.at(-1)?.down ?? 0) + (t.traffic.at(-1)?.up ?? 0), 0))}`]] as const).map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-surface-raised px-4 py-3"><p className="text-xs text-text-secondary">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p></div>)}</div>
      <Panel title={<>{w.pool} <Mono className="font-normal text-text-secondary">{POOL}</Mono></>} text={w.poolText}>
        <div className="flex h-10 gap-px overflow-hidden rounded-md bg-border">{stretches.map((x) => <span key={x.from} title={x.of ? `${x.of.name}, ${x.of.block}` : show(x.from)} style={{ flexGrow: (x.to - x.from + 1) / 256, flexBasis: 0 }} className={cn('flex min-w-0 items-center justify-center overflow-hidden px-1 text-xs', x.of ? 'bg-primary font-medium text-primary-fg' : 'bg-surface-sunken text-text-secondary')}><span className="truncate">{x.of ? x.of.name : w.free}</span></span>)}</div>
        <p className="mt-1.5 flex justify-between text-text-secondary"><Mono>{show(window.from)}</Mono><Mono>{show(window.to)}</Mono></p>
      </Panel>
      <Panel title={w.pages.tenants} flush end={<Button size="sm" onClick={() => { setForm({ name: '', plan: 'team', city: 'warsaw' }); setTried(false); setAdding(true); }}><Icon icon={faPlus} /> {w.addTenant}</Button>}>
        <Rows caption={w.pages.tenants} rows={world.tenants} getRowKey={(t) => t.id} emptyText={w.nothing} columns={[
          { key: 'name', header: w.name, render: (t) => <Two a={t.name} b={w.plans[t.plan]} /> }, { key: 'state', header: w.state, hideBelow: 'sm', render: (t) => <StateBadge tone={t.on ? 'success' : 'error'}>{t.on ? w.active : w.suspended}</StateBadge> },
          { key: 'block', header: w.grid, hideBelow: 'md', render: (t) => <Two a={<Mono>{t.block}</Mono>} b={f.n(size(sure(t.block).prefix))} /> },
          { key: 'devices', header: w.devices, hideBelow: 'sm', render: (t) => <span className="tabular-nums">{w.of(f.n(online(t).length), f.n(t.devices.length))}</span> },
          { key: 'gateways', header: w.gatewaysAll, hideBelow: 'lg', render: (t) => <span className="text-sm">{t.gateways.map((g) => `${g.name} (${on(t, g.id)})`).join(', ')}</span> },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (t) => <span className="flex justify-end gap-1"><Button size="xs" variant="outline" onClick={() => go('overview', t.id)}>{w.openIt}</Button><Button size="xs" variant="ghost" onClick={() => (t.on ? setAsk({ title: `${w.suspend}: ${t.name}`, text: w.suspendText(t.name), label: w.suspend, yes: () => act((x) => setTenant(x, t.id, false)) }) : act((x) => setTenant(x, t.id, true)))}>{t.on ? w.suspend : w.resume}</Button></span> },
        ]} />
      </Panel>
      <Dialog title={w.addTenant} open={adding} close={() => setAdding(false)} send={() => { if (wrong || !next) return setTried(true); act((x) => addTenant(x, form.name, form.plan, form.city, { subnet: w.mainSubnet, group: w.names.everyone, owner: w.ownerName }), w.saved); setAdding(false); }}>
        <Input id="c-name" label={w.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried ? wrong : undefined} />
        <Select id="c-plan" label={w.plan} options={(Object.keys(PLANS) as Plan[]).map((p) => ({ value: p, label: w.plans[p] }))} value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as Plan })} hint={w.planHint(f.n(PLANS[form.plan].devices), String(PLANS[form.plan].prefix))} />
        <Select id="c-city" label={w.gateway} options={cityOptions(w, REGIONS)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value as City })} />
        <p className="text-sm">{next ? <>{w.block}: <Mono>{next}</Mono></> : w.noRoomPool}</p>
      </Dialog>
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}
