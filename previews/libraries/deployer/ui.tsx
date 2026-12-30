'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { AlertBanner } from '@/modules/ui/AlertBanner';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import { DataTable, type DataTableProps, type TableColumn } from '@/modules/ui/DataTable';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { Modal } from '@/modules/ui/Modal';
import { cn } from '@/libs/utils/cn';
import { ring } from '../Frame';
import type { Lang } from '../words';
import type { Words } from './words';
import type { AppState, Deployment, Project, Status, World } from './world';

export type Tab = 'deployments' | 'logs' | 'errors' | 'crons' | 'domains' | 'environment' | 'webhooks' | 'settings';
export type Route =
  | { page: 'overview' | 'projects' | 'new' | 'domains' | 'databases' | 'redis' | 'errors' | 'queue' | 'settings' }
  | { page: 'project'; id: string; tab: Tab } | { page: 'deployment' | 'database' | 'redisOne' | 'error'; id: number }
  | { page: 'set'; id: 'github' | 'webhooks' | 'signIn' | 'account' | 'audit' };
export type Desk = { w: Words; lang: Lang; world: World; f: Format; go: (to: Route) => void; /** Does something to the server and answers with what it is then. */ act: (change: (w: World) => World) => World };
export const DeskContext = createContext<Desk | null>(null);
export function useDesk(): Desk { const d = useContext(DeskContext); if (!d) throw new Error('no desk'); return d; }

export type Format = ReturnType<typeof format>;
export function format(lang: Lang) {
  const place = lang === 'tr' ? 'tr-TR' : 'en-GB', unit = lang === 'tr' ? { d: 'gün', h: 'sa', m: 'dk', s: 'sn' } : { d: 'days', h: 'h', m: 'min', s: 's' };
  const time = new Intl.DateTimeFormat(place, { dateStyle: 'short', timeStyle: 'medium' }), day = new Intl.DateTimeFormat(place, { dateStyle: 'short' }), n = (v: number, digits = 1) => v.toLocaleString(place, { maximumFractionDigits: digits });
  return {
    n, time: (at: number) => time.format(at), day: (at: number) => day.format(at),
    size: (b: number) => (b >= 1024 ** 3 ? `${n(b / 1024 ** 3)} GB` : b >= 1024 ** 2 ? `${n(b / 1024 ** 2, b < 1e7 ? 1 : 0)} MB` : b >= 1024 ? `${n(b / 1024)} KB` : `${b} B`),
    span: (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s >= 172800 ? `${Math.floor(s / 86400)} ${unit.d}` : s >= 3600 ? `${Math.floor(s / 3600)} ${unit.h} ${Math.floor(s / 60) % 60} ${unit.m}` : s >= 60 ? `${Math.floor(s / 60)} ${unit.m} ${s % 60} ${unit.s}` : `${s} ${unit.s}`; },
  };
}

/** A link inside the app: it changes the screen, not the address. */
export const Go = ({ to, children, className }: { to: Route; children: ReactNode; className?: string }) => { const { go } = useDesk(); return <button type="button" onClick={() => go(to)} className={cn('rounded-sm text-start break-words text-primary hover:underline', ring, className)}>{children}</button>; };
export const Quiet = ({ children }: { children: ReactNode }) => <span className="text-text-secondary">{children}</span>;
export const Mono = ({ children, className }: { children: ReactNode; className?: string }) => <span dir="ltr" className={cn('font-mono text-sm break-all', className)}>{children}</span>;
export const Dark = ({ children }: { children: string }) => <pre tabIndex={0} dir="ltr" className={cn('max-h-80 overflow-auto rounded-md bg-surface-overlay p-3 font-mono text-xs break-all whitespace-pre-wrap text-text-primary', ring)}>{children}</pre>;
export function Copyable({ text }: { text: string }) {
  const { w } = useDesk(), [done, setDone] = useState(false);
  const copy = () => void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => { /* not allowed here: it can still be selected */ });
  return <div className="space-y-2"><Dark>{text}</Dark><Button size="sm" variant="outline" onClick={copy}>{done ? w.copied : w.copy}</Button></div>;
}

const APP: Record<AppState, 'neutral' | 'success' | 'warning' | 'error'> = { never: 'neutral', running: 'success', again: 'warning', stopped: 'neutral', crashed: 'error' };
export const AppBadge = ({ state }: { state: AppState }) => <Badge variant={APP[state]} dot>{useDesk().w.project.states[state]}</Badge>;
const HOW: Record<Status, 'info' | 'success' | 'error' | 'neutral'> = { waiting: 'info', fetch: 'info', install: 'info', build: 'info', release: 'info', start: 'info', ready: 'success', failed: 'error', canceled: 'neutral', replaced: 'neutral' };
/** The version that visitors see wears the mark's second colour, and nothing else does. */
export function StatusBadge({ d, p }: { d: Deployment; p?: Project }) {
  const { w } = useDesk();
  if (p?.live === d.id) return <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d946ef] px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-text-primary"><span className="h-1.5 w-1.5 rounded-full bg-[#d946ef]" aria-hidden="true" />{w.deploy.live}</span>;
  return <Badge variant={HOW[d.status]} dot>{w.deploy.status[d.status]}</Badge>;
}

type Any = Record<string, unknown>;
type Col<T> = Omit<TableColumn<Any>, 'render' | 'key' | 'searchValue'> & { key: string; render: (row: T) => ReactNode; find?: (row: T) => string };
type Act<T> = { id: string; label: string; onClick: (row: T) => void; destructive?: boolean; hidden?: (row: T) => boolean };
export function Rows<T extends { id: number | string }>({ caption, columns, rows, empty, actions, name, find, size, open }: { caption: string; columns: Col<T>[]; rows: readonly T[]; empty: string; actions?: Act<T>[]; /** What a row is called, for its menu. */ name?: (row: T) => string; /** Placeholder of the search box; without it there is none. */ find?: string; size?: number; open?: (row: T) => ReactNode }) {
  const { w } = useDesk(), own = (x: Any) => x as unknown as T;
  const props: DataTableProps<Any> = {
    mode: size ? 'paginated' : 'static', pageSize: size, pageSizeOptions: [], caption, rows: rows as unknown as Any[], rowId: (x) => own(x).id, searchable: !!find, searchPlaceholder: find, emptyMessage: empty, messages: w.table,
    columns: columns.map(({ render, find: text, ...c }) => ({ ...c, render: (x: Any) => render(own(x)), ...(text ? { searchValue: (x: Any) => text(own(x)) } : {}) })),
    ...(actions ? { rowActions: actions.map((a) => ({ ...a, onClick: (x: Any) => a.onClick(own(x)), hidden: a.hidden && ((x: Any) => a.hidden!(own(x))) })), rowActionsLabel: (x: Any) => w.actionsFor(name ? name(own(x)) : '') } : {}),
    ...(open ? { renderExpanded: (x: Any) => open(own(x)) } : {}),
  };
  return <DataTable<Any> {...props} />;
}

export const Facts = ({ items }: { items: { label: string; value: ReactNode; mono?: boolean }[] }) => <DescriptionList columns={2} layout="stacked" items={items} />;
export const Says = ({ kind, title, children, action }: { kind: 'success' | 'warning' | 'error' | 'info'; title?: string; children: string; action?: { label: string; onClick: () => void } }) => <AlertBanner variant={kind} title={title} message={children} action={action} />;

/** A form in a window; `send` answers false to keep it open. */
export function Form({ title, label, send, close, children }: { title: string; label: string; send: () => boolean | void; close: () => void; children: ReactNode }) {
  const { w } = useDesk();
  return <Modal open onClose={close} title={title} closeLabel={w.close} scrollable><form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (send() !== false) close(); }}>{children}<Button type="submit">{label}</Button></form></Modal>;
}
export const Window = ({ title, about, close, wide, children }: { title: string; about?: string; close: () => void; wide?: boolean; children: ReactNode }) => <Modal open onClose={close} title={title} description={about} closeLabel={useDesk().w.close} size={wide ? 'xl' : 'lg'} scrollable>{children}</Modal>;
export type Question = { title: string; text: string; yes: string; phrase?: string; calm?: boolean; then: () => void };
export function Sure({ ask, close }: { ask: Question | null; close: () => void }) {
  const { w } = useDesk();
  return <ConfirmDialog open={!!ask} title={ask?.title ?? ''} message={ask?.text} tone={ask?.calm ? undefined : 'danger'} confirmLabel={ask?.yes} cancelLabel={w.cancel} closeLabel={w.close} phrase={ask?.phrase} phraseLabel={ask?.phrase && w.phrase.replace('{phrase}', ask.phrase)} onConfirm={() => { ask?.then(); close(); }} onCancel={close} />;
}
export function save(name: string, text: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click(); URL.revokeObjectURL(a.href); }
