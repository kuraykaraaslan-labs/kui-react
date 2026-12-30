'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { faCheck, faCopy } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import { DataTable } from '@/modules/ui/DataTable';
import { Modal } from '@/modules/ui/Modal';
import { Progress } from '@/modules/ui/Progress';
import geometry from '@/modules/ui/WorldMap/world-map.json';
import { Icon, ring } from '../Frame';
import type { Lang } from '../words';
import type { Page, Words } from './words';
import { CITIES, CITY_LIST, gateways, nameOf, online, type City, type Entry, type Severity, type Target, type Tenant, type World } from './world';

export type Format = { n: (v: number, digits?: number) => string; day: (at: number) => string; time: (at: number) => string; ago: (ms: number) => string; gb: (v: number) => string; mbit: (v: number) => string };
export type Desk = { w: Words; lang: Lang; world: World; t: Tenant; f: Format; /** Does something to the world; with words, says so. */ act: (change: (w: World) => World, said?: string) => void; go: (page: Page, to?: { tenant?: string; /** What to show there: a subnet, or a name to search. */ find?: string }) => void };
export const DeskContext = createContext<Desk | null>(null);
export function useDesk(): Desk { const d = useContext(DeskContext); if (!d) throw new Error('no desk'); return d; }

export function format(lang: Lang): Format {
  const cache = new Map<number, Intl.NumberFormat>();
  const n = (v: number, digits = 0) => { let f = cache.get(digits); if (!f) { f = new Intl.NumberFormat(lang, { maximumFractionDigits: digits }); cache.set(digits, f); } return f.format(v); };
  const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }), clock = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const unit = lang === 'tr' ? { h: 'sa', m: 'dk', s: 'sn' } : { h: 'h', m: 'min', s: 's' };
  return {
    n, day: (at) => date.format(at), time: (at) => clock.format(at), gb: (v) => `${n(v, v < 10 ? 1 : 0)} GB`, mbit: (v) => `${n(v, v < 10 ? 1 : 0)} ${lang === 'tr' ? 'Mbit/sn' : 'Mbit/s'}`,
    ago: (ms) => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} ${unit.h} ${m} ${unit.m}` : m ? `${m} ${unit.m}` : `${s} ${unit.s}`; },
  };
}

export function Panel({ title, text, end, children, flush, className }: { title?: ReactNode; text?: ReactNode; end?: ReactNode; children?: ReactNode; /** For a table, which brings its own edges. */ flush?: boolean; className?: string }) {
  return (
    <section className={cn('min-w-0 overflow-hidden rounded-xl border border-border bg-surface-raised', className)}>
      {(title || end) && <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3"><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold">{title}</h2>{text && <p className="mt-0.5 text-xs text-text-secondary">{text}</p>}</div>{end}</div>}
      <div className={flush ? '[&_table]:w-full' : 'p-4'}>{children}</div>
    </section>
  );
}
type Column<T> = { key: string; header: ReactNode; render: (row: T) => ReactNode; align?: 'right'; hideBelow?: 'sm' | 'md' | 'lg'; className?: string };
type Any = Record<string, unknown>;
export function Rows<T>({ columns, rows, id, caption, empty, onOpen, tone }: { columns: Column<T>[]; rows: readonly T[]; id: (row: T) => string; caption: string; empty: ReactNode; onOpen?: (row: T) => void; tone?: (row: T) => string | undefined }) {
  // DataTable's rows are records; here any shape will do.
  const own = (row: Any) => row as unknown as T;
  return (
    <DataTable<Any> mode="manual" density="compact" bordered={false} searchable={false} pageSizeOptions={[]} keyboardNavigation caption={caption} rows={rows as unknown as Any[]} rowId={(x) => id(own(x))}
      columns={columns.map((c) => ({ key: c.key, header: c.header, align: c.align, hideBelow: c.hideBelow, tdClass: c.className, render: (x: Any) => c.render(own(x)) }))}
      onRowClick={onOpen && ((x) => onOpen(own(x)))} rowClassName={tone && ((x) => tone(own(x)))} emptyMessage={<span className="block py-4 text-center text-sm text-text-secondary">{empty}</span>} />
  );
}
export const Mono = ({ children, className }: { children: ReactNode; className?: string }) => <span dir="ltr" className={cn('font-mono text-xs tabular-nums', className)}>{children}</span>;
/** A name with a second, quieter line. */
export const Two = ({ a, b }: { a: ReactNode; b?: ReactNode }) => <span className="block min-w-0"><span className="block truncate font-medium">{a}</span>{b && <span className="block truncate text-xs text-text-secondary">{b}</span>}</span>;
export function Meter({ value, of, label, text }: { value: number; of: number; label: string; text?: ReactNode }) {
  const part = Math.min(100, (100 * value) / Math.max(of, 1));
  return <div className="min-w-24"><Progress value={Math.round(part)} size="sm" aria-label={label} variant={part >= 100 ? 'error' : part >= 80 ? 'warning' : 'primary'} />{text && <p className="mt-1 text-xs whitespace-nowrap text-text-secondary tabular-nums">{text}</p>}</div>;
}
export const TONE: Record<Severity, 'info' | 'warning' | 'error'> = { info: 'info', warning: 'warning', critical: 'error' };

export function Code({ children, label }: { children: string; label: string }) {
  const { w } = useDesk(), [done, setDone] = useState(false);
  const copy = () => void navigator.clipboard?.writeText(children).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => { /* not allowed here: the text can still be selected */ });
  return (
    <div className="relative rounded-lg border border-border bg-surface-sunken">
      <pre tabIndex={0} aria-label={label} dir="ltr" className={`max-h-96 overflow-auto p-3 pe-24 font-mono text-xs leading-relaxed ${ring}`}>{children}</pre>
      <Button size="xs" variant="outline" className="absolute end-2 top-2 bg-surface-raised" onClick={copy}><Icon icon={done ? faCheck : faCopy} className="h-3 w-3" /> {done ? w.copied : w.copy}</Button>
    </div>
  );
}
/** A form in a window. The button stays pressable: pressing it shows what is missing. */
export function Dialog({ title, open, close, send, label, children, wide }: { title: string; open: boolean; close: () => void; send?: () => void; label?: string; children: ReactNode; wide?: boolean }) {
  const { w } = useDesk();
  return (
    <Modal open={open} onClose={close} title={title} closeLabel={w.close} size={wide ? 'xl' : 'md'} scrollable footer={send && <><Button variant="secondary" onClick={close}>{w.cancel}</Button><Button onClick={send}>{label ?? w.add}</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send?.(); }}>{children}<button type="submit" hidden /></form>
    </Modal>
  );
}
export type Question = { title: string; text?: string; label: string; yes: () => void };
export function Sure({ ask, close }: { ask: Question | null; close: () => void }) {
  const { w } = useDesk();
  return <ConfirmDialog open={!!ask} title={ask?.title ?? ''} message={ask?.text} tone="danger" confirmLabel={ask?.label} cancelLabel={w.cancel} closeLabel={w.close} onConfirm={() => { ask?.yes(); close(); }} onCancel={close} />;
}

/** `any` is everyone as a source and everywhere as a target; a gateway stands for what is behind it. */
export function targetName(d: Desk, target: Target, from = false): string { const name = nameOf(d.t, target) ?? '?'; return target === 'any' ? (from ? d.w.anyone : d.w.anywhere) : target === 'internet' ? d.w.internet : target.startsWith('gateway:') ? d.w.behind(name) : name; }
export function told(d: Desk, e: Entry): string { return d.w.events[e.kind]({ a: e.a ?? '', b: e.b ?? '', n: d.f.n(e.n ?? 0) }); }
export const cityOptions = (w: Words, list: readonly City[] = CITY_LIST) => list.map((c) => ({ value: c, label: w.cities[c] }));

/* The map: KUIreact's world (Natural Earth), cut to where these companies are, with its own Equal Earth projection. */
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
function project([lat, lon]: readonly [number, number]): [number, number] {
  const flat = (l: number, p: number) => { const t = Math.asin(M * Math.sin(p)), t2 = t * t, t6 = t2 ** 3; return [(l * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))]; };
  const [x, y] = flat((lon * Math.PI) / 180, (lat * Math.PI) / 180), wide = flat(Math.PI, 0)[0], top = flat(0, Math.PI / 2)[1], s = 1000 / (2 * wide);
  return [(x + wide) * s, (top - y) * s];
}
const AT = Object.fromEntries(CITY_LIST.map((c) => [c, project(CITIES[c])])) as Record<City, [number, number]>;
const near = CITY_LIST.filter((c) => c !== 'singapore').map((c) => AT[c]);
const EUROPE = { x: Math.min(...near.map((p) => p[0])) - 14, y: Math.min(...near.map((p) => p[1])) - 7, w: 0, h: 0 };
EUROPE.w = Math.max(...near.map((p) => p[0])) + 14 - EUROPE.x; EUROPE.h = Math.max(...near.map((p) => p[1])) + 7 - EUROPE.y;
const LAND = (geometry as unknown as { shapes: [string, string][] }).shapes.map((s) => s[1]).join('');

export function NetMap({ className }: { className?: string }) {
  const d = useDesk(), { t, w } = d, all = online(t).filter((x) => !x.behind), gates = gateways(t).flatMap((g) => { const city = g.session?.city ?? g.last?.city; return city ? [{ g, city }] : []; });
  const far = [...all.map((x) => x.session.city), ...t.servers.map((g) => g.city), ...gates.map((g) => g.city)].includes('singapore');
  const box = far ? { x: EUROPE.x - 8, y: EUROPE.y - 14, w: AT.singapore[0] - EUROPE.x + 30, h: AT.singapore[1] - EUROPE.y + 26 } : EUROPE;
  const u = box.w / 100; // one hundredth of the picture's width
  // Several things in one city stand around it, so none hides another.
  const spots = new Map<City, number>(), put = (c: City): [number, number] => { const i = spots.get(c) ?? 0; spots.set(c, i + 1); const a = i * 2.4 - 0.6, r = i ? 1.7 * u + 0.35 * u * i : 0; return [AT[c][0] + Math.cos(a) * r, AT[c][1] + Math.sin(a) * r]; };
  const servers = t.servers.map((g) => ({ g, at: put(g.city) })), sites = gates.map(({ g, city }) => ({ g, city, at: put(city), n: t.machines.filter((m) => m.gateway === g.id).length })), people = all.map((x) => ({ x, at: put(x.session.city) }));
  const way = (a: [number, number], b: [number, number]) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.18; return `M${a[0]} ${a[1]}Q${mx} ${my} ${b[0]} ${b[1]}`; };
  const tunnel = (id: string, server: string, at: [number, number], tone: string, wide: number) => { const to = servers.find((g) => g.g.id === server); return to && <g key={id} fill="none" className={tone} strokeWidth={u * wide}><path d={way(at, to.at)} opacity={0.35} /><path d={way(at, to.at)} className="kui-flow-map" pathLength={100} strokeDasharray="4 21" strokeWidth={u * (wide + 0.14)} /></g>; };
  return (
    <figure className={cn('overflow-hidden rounded-lg bg-surface-sunken', className)}>
      <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label={`${w.map}: ${t.servers.map((g) => `${g.name} (${w.states[g.state]})`).join(', ')}; ${sites.map((s) => `${s.g.name} (${s.g.session ? w.online : w.offline})`).join(', ')}`} className="block max-h-[28rem] w-full">
        <path d={LAND} className="fill-surface-raised stroke-border-strong" strokeWidth={u * 0.12} fillRule="evenodd" />
        {sites.map(({ g, at }) => g.session && tunnel(g.id, g.session.server, at, 'stroke-success', 0.34))}
        {people.map(({ x, at }) => tunnel(x.id, x.session.server, at, 'stroke-primary', 0.22))}
        {sites.map(({ g, city, at, n }) => <g key={g.id}>{Array.from({ length: Math.min(n, 8) }, (_, i) => { const a = (i / Math.min(n, 8)) * 2 * Math.PI, end = [at[0] + Math.cos(a) * u * 1.75, at[1] + Math.sin(a) * u * 1.75]; return <g key={i} className={g.session ? 'stroke-success' : 'stroke-error'}><path d={`M${at[0]} ${at[1]}L${end[0]} ${end[1]}`} strokeWidth={u * 0.14} /><circle cx={end[0]} cy={end[1]} r={u * 0.28} className={g.session ? 'fill-success' : 'fill-error'} stroke="none" /></g>; })}<rect x={at[0] - u * 0.8} y={at[1] - u * 0.8} width={u * 1.6} height={u * 1.6} rx={u * 0.3} className={cn('stroke-surface-raised', g.session ? 'fill-success' : 'fill-error')} strokeWidth={u * 0.25}><title>{`${g.name}, ${w.cities[city]}: ${g.session ? w.online : w.offline}, ${w.machinesN(String(n))}`}</title></rect></g>)}
        {people.map(({ x, at }) => <circle key={x.id} cx={at[0]} cy={at[1]} r={u * 0.65} className="fill-primary stroke-surface-raised" strokeWidth={u * 0.22}><title>{`${x.name}, ${w.cities[x.session.city]}`}</title></circle>)}
        {servers.map(({ g, at }) => <g key={g.id}><path d={`M${at[0]} ${at[1] - u * 1.5}l${u * 1.5} ${u * 1.5}l${-u * 1.5} ${u * 1.5}l${-u * 1.5} ${-u * 1.5}z`} className={cn('stroke-surface-raised', g.state === 'up' ? 'fill-text-primary' : g.state === 'draining' ? 'fill-warning' : 'fill-error')} strokeWidth={u * 0.25}><title>{`${g.name}, ${w.cities[g.city]}: ${w.states[g.state]}`}</title></path><text x={at[0] + u * 2.1} y={at[1] + u * 0.7} className="fill-text-primary stroke-surface-sunken font-semibold" strokeWidth={u * 0.5} paintOrder="stroke" fontSize={u * 1.9}>{g.name}</text></g>)}
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-3 py-2 text-xs text-text-secondary">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rotate-45 bg-text-primary" />{w.legend.server}</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px] bg-success" />{w.legend.gateway}</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" />{w.legend.device}</span>
      </figcaption>
    </figure>
  );
}
export const StateBadge = ({ tone, children }: { tone: 'success' | 'warning' | 'error' | 'neutral' | 'info' | 'primary'; children: ReactNode }) => <Badge variant={tone} size="sm" className="whitespace-nowrap">{children}</Badge>;
