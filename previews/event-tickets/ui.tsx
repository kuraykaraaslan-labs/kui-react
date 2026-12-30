'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFaceSmile, faLaptop, faMasksTheater, faMinus, faMusic, faPlus, faStar, faTrophy, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import { DataTable, type DataTableProps, type TableColumn } from '@/modules/ui/DataTable';
import { Modal } from '@/modules/ui/Modal';
import type { Category, Lang } from './data';
import type { Words } from './words';
import { codeOf, event, order, placeOf, saleOf, section, session, total, venue, zoneOf, type Order, type Sale, type Session, type Status, type World } from './world';

export type AdminView = 'overview' | 'events' | 'sessions' | 'venues' | 'artists' | 'orders' | 'users' | 'places' | 'check' | 'settings';
export type OwnerView = 'schedule' | 'orders' | 'team' | 'door';
export type MarketView = 'posts' | 'categories' | 'letters';
export type Route =
  | { page: 'home' | 'artists' | 'venues' | 'blog' | 'orders' | 'tickets' } | { page: 'events'; category?: Category; find?: string }
  | { page: 'event' | 'artist' | 'venue' | 'post'; id: string } | { page: 'order' | 'gateway' | 'details' | 'checkout'; id: number }
  | { page: 'admin'; view: AdminView; id?: string } | { page: 'owner'; kind: 'venue' | 'artist'; of: string; view: OwnerView; night?: number } | { page: 'market'; view: MarketView };
export type Desk = { w: Words; lang: Lang; world: World; f: Format; go: (to: Route) => void; act: (change: (w: World) => World) => World; /** The city the visitor chose; none is every city. */ town?: string; setTown: (id?: string) => void };
export const DeskContext = createContext<Desk | null>(null);
export function useDesk(): Desk { const d = useContext(DeskContext); if (!d) throw new Error('no desk'); return d; }

export type Format = ReturnType<typeof format>;
export function format(lang: Lang) {
  const place = lang === 'tr' ? 'tr-TR' : 'en-GB', made = new Map<string, Intl.DateTimeFormat>();
  const date = (o: Intl.DateTimeFormatOptions) => { const k = JSON.stringify(o); let d = made.get(k); if (!d) made.set(k, (d = new Intl.DateTimeFormat(place, o))); return d; };
  const cash = new Intl.NumberFormat(place, { style: 'currency', currency: lang === 'tr' ? 'TRY' : 'EUR', trailingZeroDisplay: 'stripIfInteger' } as Intl.NumberFormatOptions);
  return {
    place, n: (v: number) => v.toLocaleString(place), money: (minor: number) => cash.format(minor / 100),
    day: (at: number, timeZone?: string) => date({ weekday: 'short', day: 'numeric', month: 'short', timeZone }).format(at),
    long: (at: number, timeZone?: string) => date({ weekday: 'long', day: 'numeric', month: 'long', timeZone }).format(at),
    hour: (at: number, timeZone?: string) => date({ hour: '2-digit', minute: '2-digit', timeZone }).format(at),
    stamp: (at: number, timeZone?: string) => date({ dateStyle: 'short', timeStyle: 'short', timeZone }).format(at),
    clock: (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  };
}

export const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';
export const Icon = ({ icon, className = 'h-3.5 w-3.5' }: { icon: IconDefinition; className?: string }) => <FontAwesomeIcon icon={icon} className={className} aria-hidden="true" />;
export const CATEGORY_ICON: Record<Category, IconDefinition> = { concert: faMusic, theatre: faMasksTheater, standup: faFaceSmile, festival: faStar, sport: faTrophy, conference: faLaptop };
/** A link inside the app: it changes the screen, not the address. */
export const Go = ({ to, children, className }: { to: Route; children: ReactNode; className?: string }) => { const { go } = useDesk(); return <button type="button" onClick={() => go(to)} className={cn('rounded-sm text-start break-words text-primary hover:underline', ring, className)}>{children}</button>; };
export const Quiet = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn('text-text-secondary', className)}>{children}</span>;

const STATUS: Record<Status, 'warning' | 'success' | 'neutral' | 'info'> = { pending: 'warning', completed: 'success', cancelled: 'neutral', refunded: 'info' };
export const StatusBadge = ({ status }: { status: Status }) => <Badge variant={STATUS[status]} dot>{useDesk().w.status[status]}</Badge>;
const SALE: Record<Sale, 'success' | 'info' | 'warning' | 'error' | 'neutral'> = { open: 'success', soon: 'info', paused: 'warning', out: 'error', over: 'neutral' };
export const SaleBadge = ({ s }: { s: Session }) => { const { w, world } = useDesk(), sale = saleOf(world, s); return <Badge variant={SALE[sale]} dot>{w.sale[sale]}</Badge>; };
/** The hall's own date and hour, never the clock of whoever looks at it. */
export const When = ({ s }: { s: Session }) => { const { world, f } = useDesk(), zone = zoneOf(world, s); return <span className="whitespace-nowrap">{f.day(s.at, zone)}, {f.hour(s.at, zone)}</span>; };
export function linesOf(world: World, o: Order): { name: string; count: number; seats: string[]; price: number }[] {
  const s = session(world, o.session), out = new Map<string, { name: string; count: number; seats: string[]; price: number }>();
  for (const l of o.lines) { const x = out.get(l.section) ?? { name: section(world, s, l.section)?.name ?? l.section, count: 0, seats: [], price: 0 }; x.count++; x.price += l.price; if (l.seat) x.seats.push(placeOf(l.seat)); out.set(l.section, x); }
  return [...out.values()];
}
export const Places = ({ o }: { o: Order }) => { const { w, world } = useDesk(); return <>{linesOf(world, o).map((l) => `${l.name} ${l.seats.length ? l.seats.join(', ') : `× ${l.count}`}`).join(' · ') || w.none}</>; };

type Any = Record<string, unknown>;
type Col<T> = Omit<TableColumn<Any>, 'render' | 'key' | 'searchValue' | 'sortValue'> & { key: string; render: (row: T) => ReactNode; find?: (row: T) => string; sort?: (row: T) => string | number };
type Act<T> = { id: string; label: string; onClick: (row: T) => void; destructive?: boolean; hidden?: (row: T) => boolean };
export function Rows<T extends { id: number | string }>({ caption, columns, rows, empty, actions, name, find, size }: { caption: string; columns: Col<T>[]; rows: readonly T[]; empty: string; actions?: Act<T>[]; /** What a row is called, for its menu. */ name?: (row: T) => string; /** Placeholder of the search box; without it there is none. */ find?: string; size?: number }) {
  const { w } = useDesk(), own = (x: Any) => x as unknown as T;
  const props: DataTableProps<Any> = {
    mode: size ? 'paginated' : 'static', pageSize: size, pageSizeOptions: [], caption, rows: rows as unknown as Any[], rowId: (x) => own(x).id, searchable: !!find, searchPlaceholder: find, emptyMessage: empty, messages: w.table,
    columns: columns.map(({ render, find: text, sort, ...c }) => ({ ...c, render: (x: Any) => render(own(x)), ...(text ? { searchValue: (x: Any) => text(own(x)) } : {}), ...(sort ? { sortable: true, sortValue: (x: Any) => sort(own(x)) } : {}) })),
    ...(actions ? { rowActions: actions.map((a) => ({ ...a, onClick: (x: Any) => a.onClick(own(x)), hidden: a.hidden && ((x: Any) => a.hidden!(own(x))) })), rowActionsLabel: (x: Any) => w.actionsFor(name ? name(own(x)) : '') } : {}),
  };
  return <DataTable<Any> {...props} />;
}

/** A form in a window; `send` answers false to keep it open. */
export function Form({ title, label, send, close, children }: { title: string; label: string; send: () => boolean | void; close: () => void; children: ReactNode }) {
  const { w } = useDesk();
  return <Modal open onClose={close} title={title} closeLabel={w.close} scrollable><form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (send() !== false) close(); }}>{children}<Button type="submit">{label}</Button></form></Modal>;
}
export type Question = { title: string; text: string; yes: string; calm?: boolean; then: () => void };
export function Sure({ ask, close }: { ask: Question | null; close: () => void }) {
  const { w } = useDesk();
  return <ConfirmDialog open={!!ask} title={ask?.title ?? ''} message={ask?.text} tone={ask?.calm ? undefined : 'danger'} confirmLabel={ask?.yes} cancelLabel={w.cancel} closeLabel={w.close} onConfirm={() => { ask?.then(); close(); }} onCancel={close} />;
}
export function save(name: string, text: string, type: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href); }

/** How many, by two buttons. */
export function Count({ value, label, less, more, max }: { value: number; label: string; less: () => void; more: () => void; max: boolean }) {
  const { w } = useDesk();
  return <div role="group" aria-label={label} className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-base p-1"><Button size="sm" variant="ghost" iconOnly aria-label={w.less} disabled={!value} onClick={less}><Icon icon={faMinus} /></Button><output className="w-8 text-center font-bold tabular-nums">{value}</output><Button size="sm" variant="ghost" iconOnly aria-label={w.more} disabled={max} onClick={more}><Icon icon={faPlus} /></Button></div>;
}

/** A code a phone can really read; it says only the number of a demo ticket. */
export function Qr({ code, label }: { code: string; label: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let live = true; void QRCode.toString(code, { type: 'svg', margin: 1 }).then((svg) => { if (live) setSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`); }); return () => { live = false; }; }, [code]);
  return src ? <img src={src} alt={label} className="h-full w-full rounded bg-white" /> : null;
}

const plain = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The invoice as it is mailed: a page of its own, to read here or keep as a file. */
export function Invoice({ id, close }: { id: number; close: () => void }) {
  const { w, world, f } = useDesk(), t = w.invoice, o = order(world, id)!, s = session(world, o.session), e = event(world, s.event), rows = linesOf(world, o), head = `${e.name} · ${venue(world, s.venue).name} · ${f.long(s.at, zoneOf(world, s))}`;
  const html = `<!doctype html><meta charset="utf-8"><title>${o.pnr}</title><body style="font:16px system-ui;max-width:40rem;margin:3rem auto;padding:0 1rem"><h1>${plain(t.title)} ${o.pnr}</h1><p>${plain(o.buyer)}<br>${plain(f.stamp(o.paidAt ?? o.at))}</p><p>${plain(head)}</p><table style="width:100%">${rows.map((r) => `<tr><td>${plain(r.name)} ${r.seats.join(', ')}</td><td>${r.count}</td><td align="right">${plain(f.money(r.price))}</td></tr>`).join('')}<tr><th align="left" colspan="2">${plain(w.total)}</th><th align="right">${plain(f.money(total(o)))}</th></tr></table><p>${plain(w.sample)}</p>`;
  return (
    <Modal open onClose={close} title={`${t.title} ${o.pnr}`} closeLabel={w.close} scrollable>
      <div className="space-y-4 text-sm">
        <div className="flex justify-between gap-4"><div><p className="font-black">{w.brand}</p><p className="text-text-secondary">{t.seller}</p></div><div className="text-end"><p className="font-semibold">{o.buyer}</p><p className="text-text-secondary">{f.stamp(o.paidAt ?? o.at)}</p></div></div>
        <p>{head}</p>
        <table className="w-full"><tbody className="divide-y divide-border">{rows.map((r) => <tr key={r.name}><td className="py-2">{r.name} <Quiet>{r.seats.join(', ')}</Quiet></td><td className="py-2 text-center tabular-nums">{r.count}</td><td className="py-2 text-end tabular-nums">{f.money(r.price)}</td></tr>)}</tbody><tfoot><tr className="border-t-2 border-border-strong font-bold"><th scope="row" colSpan={2} className="py-2 text-start">{w.total}</th><td className="py-2 text-end tabular-nums">{f.money(total(o))}</td></tr></tfoot></table>
        <Button size="sm" variant="outline" onClick={() => save(`${o.pnr}.html`, html, 'text/html')}>{t.save}</Button>
      </div>
    </Modal>
  );
}
export const codes = (o: Order) => o.lines.map((_, i) => codeOf(o, i));
