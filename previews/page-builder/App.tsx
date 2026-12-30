'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Press, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faAlignLeft, faArrowDown, faArrowLeft, faArrowUp, faBullhorn, faChartSimple, faCheck, faChevronDown, faCircleQuestion, faClock, faCopy, faDesktop, faEnvelope, faExpand, faEye, faGripVertical,
  faImage, faListOl, faMobileScreen, faPen, faQuoteLeft, faRotateLeft, faRotateRight, faTableCellsLarge, faTabletScreenButton, faTags, faTrash, faWindowMaximize,
} from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { SchemaForm, type SchemaFieldOverrideProps } from '@/modules/app/SchemaForm';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { DropdownMenu } from '@/modules/ui/DropdownMenu';
import { TabGroup, type Tab } from '@/modules/ui/TabGroup';
import { Canvas, type CanvasHandle } from './Canvas';
import { fas } from './kit-icons';
import { add, choose, copy, edit, isLook, MOST, move, open, read, redo, remove, replace, settingsOf, TYPES, undo, write, type BlockType, type Editor, type Look, type Problem } from './page';
import { PICTURE } from './pictures';
import { DEVICES, STARTS, W, type Device, type Lang, type Start } from './words';

const ICON: Record<BlockType, IconDefinition> = { hero: faWindowMaximize, text: faAlignLeft, image: faImage, features: faTableCellsLarge, steps: faListOl, stats: faChartSimple, voices: faQuoteLeft, prices: faTags, questions: faCircleQuestion, hours: faClock, call: faBullhorn, newsletter: faEnvelope };
const DEVICE_ICON: Record<Device, IconDefinition> = { desktop: faDesktop, tablet: faTabletScreenButton, phone: faMobileScreen };
const KIT = Object.fromEntries(Object.values(fas).map((i) => [i.iconName, i])) as Record<string, IconDefinition>;
const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';
const iconLink = `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`;
const Icon = ({ icon, className = 'h-3.5 w-3.5' }: { icon: IconDefinition; className?: string }) => <FontAwesomeIcon icon={icon} className={className} aria-hidden="true" />;

type Panel = 'blocks' | 'list' | 'data' | 'edit';
type What = { type: BlockType } | { id: string };
type Point = { clientX: number; clientY: number };
type Follow = { on: (move: (at: Point) => void, up: () => void) => void };
const isTyping = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('input, textarea, select, [contenteditable="true"]');
const choice = (on: boolean) => cn('flex items-center justify-center rounded-md border', ring, on ? 'border-primary bg-primary-subtle text-primary' : 'border-border text-text-secondary hover:border-border-strong hover:text-text-primary');
const optionsOf = (field: SchemaFieldOverrideProps['field']) => (field.options ?? []).map((o) => (typeof o === 'string' ? { value: o, label: o } : o));

function IconField({ id, field, value, onChange }: SchemaFieldOverrideProps) {
  return <div id={id} role="group" aria-label={field.label} className="grid grid-cols-8 gap-1">{optionsOf(field).map(({ value: v }) => <button key={v} type="button" aria-label={v} aria-pressed={value === v} onClick={() => onChange(v)} className={cn(choice(value === v), 'h-8')}><Icon icon={KIT[v]} /></button>)}</div>;
}
function PictureField({ id, field, value, onChange }: SchemaFieldOverrideProps) {
  return (
    <div id={id} role="group" aria-label={field.label} className="grid grid-cols-3 gap-1.5">
      {optionsOf(field).map(({ value: v, label }) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn(choice(value === v), 'flex-col gap-1 p-1 text-[11px]')}>
          {v in PICTURE ? <img src={PICTURE[v as keyof typeof PICTURE]} alt="" className="aspect-3/2 w-full rounded-sm object-cover" /> : <span className="aspect-3/2 w-full rounded-sm border border-dashed border-border-strong" />}{label}
        </button>
      ))}
    </div>
  );
}
/** A field that looks like text until it is touched. */
const quiet = `rounded-md border border-transparent bg-transparent px-1.5 py-1 hover:border-border focus:border-border-focus ${ring}`;
const FIELDS = { icon: IconField, img: PictureField };

function useWide() {
  const [wide, setWide] = useState(() => matchMedia('(min-width: 1024px)').matches);
  useEffect(() => { const m = matchMedia('(min-width: 1024px)'); const see = () => setWide(m.matches); m.addEventListener('change', see); return () => m.removeEventListener('change', see); }, []);
  return wide;
}

/** The stored data, to read and to change. What cannot be drawn is refused with the place of the mistake, and the page stays. */
function Data({ lang, editor, onRead }: { lang: Lang; editor: Editor; onRead: (blocks: Parameters<typeof replace>[1]) => void }) {
  const w = W[lang];
  const stored = useMemo(() => write(editor.page), [editor.page]);
  const [draft, setDraft] = useState<string>();
  const [problem, setProblem] = useState<Problem>();
  const [copied, setCopied] = useState(false);
  const change = (text: string) => {
    setDraft(text);
    const r = read(text, w.kinds);
    setProblem('problem' in r ? r.problem : undefined);
    if ('blocks' in r) onRead(r.blocks);
  };
  const text = draft ?? stored, size = new Blob([stored]).size;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-text-secondary">{w.dataText}</p>
      <textarea aria-label={w.dataLabel} aria-invalid={!!problem || undefined} aria-describedby="data-says" value={text} spellCheck={false} onChange={(e) => change(e.target.value)} onBlur={() => { if (!problem) setDraft(undefined); }}
        className={cn('h-80 w-full resize-y rounded-md border bg-surface-base p-3 font-mono text-xs leading-relaxed text-text-primary lg:h-[calc(100vh-17rem)]', problem ? 'border-error' : 'border-border', ring)} />
      <div className="flex items-start gap-2">
        <p id="data-says" role={problem ? 'alert' : undefined} className={cn('min-w-0 flex-1 text-xs', problem ? 'text-error' : 'text-text-secondary')}>{problem ? w.problem(problem) : w.good(editor.page.length, `${new Intl.NumberFormat(w.draw.locale, { maximumFractionDigits: 1 }).format(size / 1024)} KB`)}</p>
        {problem && <Button size="xs" variant="ghost" iconLeft={<Icon icon={faRotateLeft} className="h-3 w-3" />} onClick={() => { setDraft(undefined); setProblem(undefined); }}>{w.undo}</Button>}
        <Button size="xs" variant="outline" iconLeft={<Icon icon={copied ? faCheck : faCopy} className="h-3 w-3" />} onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }, () => { /* the browser said no */ }); }}>{copied ? w.copied : w.copyData}</Button>
      </div>
    </div>
  );
}

const TOOL_ICON = { up: faArrowUp, down: faArrowDown, copy: faCopy, remove: faTrash };
type Tool = keyof typeof TOOL_ICON;
/** The buttons that move, copy and remove a block: over it on the page, and in the list. */
function Tools({ lang, name, tools, at, last, full, className, onAct }: { lang: Lang; name: string; tools: Tool[]; at: number; last: number; full?: boolean; className: string; onAct: (tool: Tool) => void }) {
  const w = W[lang];
  return tools.map((tool) => <button key={tool} type="button" disabled={(tool === 'up' && at === 0) || (tool === 'down' && at === last) || (tool === 'copy' && full)} aria-label={w.of(name, w[tool])} title={w[tool]} onClick={() => onAct(tool)} className={className}><Icon icon={TOOL_ICON[tool]} className="h-3 w-3" /></button>);
}

const file = (name: string, slug: string, e: Editor) => JSON.stringify([name, slug, write(e.page)]);

export function App({ lang, start: first = 'solidarity', look = 'build', back }: { lang: Lang; /** The sample page it opens with. */ start?: Start; /** The first view; the page can ask for another with the window event `kui:look`. */ look?: Look; back?: string }) {
  const w = W[lang];
  const wide = useWide();
  const [editor, setEditor] = useState<Editor>(() => { const e = open(STARTS[lang][first]); return look === 'edit' ? choose(e, 'b1') : e; });
  // The site's pages, each with its name, its address, what was last saved of it and whether visitors see it.
  const [at, setAt] = useState<Start>(first);
  const [files, setFiles] = useState(() => Object.fromEntries((Object.keys(w.starts) as Start[]).map((s) => [s, { name: w.starts[s], slug: w.slugs[s], live: s !== 'empty', saved: file(w.starts[s], w.slugs[s], open(STARTS[lang][s])) }])) as Record<Start, { name: string; slug: string; live: boolean; saved: string }>);
  const [drawers, setDrawers] = useState<Partial<Record<Start, Editor>>>({});
  const [device, setDevice] = useState<Device>(look === 'phone' || !wide ? 'phone' : 'desktop');
  const [panel, setPanel] = useState<Panel>(look === 'data' ? 'data' : look === 'edit' ? 'edit' : 'blocks');
  const [editing, setEditing] = useState(look !== 'preview');
  const [scale, setScale] = useState(1);
  const [held, setHeld] = useState<{ what: What; x: number; y: number; at?: number }>();
  /** Goes up with every press on a text of the page, also in the block that is chosen already. */
  const [asked, setAsked] = useState(0);
  const [said, setSaid] = useState('');
  const canvas = useRef<CanvasHandle>(null), form = useRef<HTMLDivElement>(null), wanted = useRef<string>(undefined), dragged = useRef(false);
  const now = useRef({ editor, editing });
  useEffect(() => { now.current = { editor, editing }; });
  const chosen = editor.page.find((b) => b.id === editor.chosen);
  const typeOf = (what: What) => ('type' in what ? what.type : editor.page.find((b) => b.id === what.id)?.type ?? 'text');

  /** Does it, shows the block it was done to, and says so to a screen reader. */
  const apply = useCallback((change: (e: Editor) => Editor, did?: 'added' | 'moved' | 'removed') => {
    const before = now.current.editor, next = change(before);
    if (next === before) return;
    now.current.editor = next;
    setEditor(next);
    const at = next.page.findIndex((b) => b.id === next.chosen);
    if (did === 'removed') setSaid(w.said.removed(w.types[before.page.find((b) => !next.page.includes(b))!.type]));
    else if (did) setSaid(w.said[did](w.types[next.page[at].type], at + 1));
    if (next.chosen) requestAnimationFrame(() => canvas.current?.show(next.chosen!));
  }, [w]);
  /** A change made by typing: nothing is announced and the page does not scroll. */
  const type = useCallback((change: (e: Editor) => Editor) => { now.current.editor = change(now.current.editor); setEditor(now.current.editor); }, []);
  const place = useCallback((what: What, at?: number) => apply((e) => ('type' in what ? add(e, what.type, w.kinds, at) : at === undefined ? e : move(e, what.id, at)), 'type' in what ? 'added' : 'moved'), [apply, w]);
  const take = useCallback((id: string) => apply((e) => remove(e, id), 'removed'), [apply]);
  const mine = files[at], dirty = file(mine.name, mine.slug, editor) !== mine.saved;
  const rename = (change: { name?: string; slug?: string }) => setFiles((f) => ({ ...f, [at]: { ...f[at], ...change } }));
  const save = useCallback((live?: true) => { setFiles((f) => ({ ...f, [at]: { ...f[at], live: f[at].live || !!live, saved: file(f[at].name, f[at].slug, now.current.editor) } })); setSaid(live ? w.publishedNow : w.savedNow); }, [at, w]);
  const turnTo = (to: Start) => { if (to === at) return; setDrawers((d) => ({ ...d, [at]: editor })); setEditor(drawers[to] ?? open(STARTS[lang][to])); setAt(to); };
  const start = (from: Start) => apply((e) => choose(replace(e, STARTS[lang][from])));

  // Dragging, the same from the list of blocks, from the handle and from the page itself.
  const stop = useRef<() => void>(undefined);
  const drag = useCallback((what: What, from: Point, follow: Follow) => {
    let at = from, held = false, over = false;
    const see = () => { if (held && !over) setHeld({ what, x: at.clientX, y: at.clientY, at: canvas.current?.gapAt(at.clientX, at.clientY) }); };
    const timer = setInterval(() => { if (held && !over && canvas.current?.gapAt(at.clientX, at.clientY) !== undefined) { canvas.current.nudge(at.clientY); see(); } }, 30);
    const end = () => { over = true; clearInterval(timer); setHeld(undefined); stop.current = undefined; };
    stop.current = end;
    follow.on((to) => {
      at = to;
      if (!held && Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) > 6) held = true;
      see();
    }, () => {
      if (held) { dragged.current = true; setTimeout(() => { dragged.current = false; }); }
      const gap = held && !over ? canvas.current?.gapAt(at.clientX, at.clientY) : undefined;
      end();
      if (gap !== undefined) place(what, gap);
    });
  }, [place]);
  const grab = (what: What, touch = false) => (e: Press<HTMLElement>) => {
    if (e.button !== 0 || (!touch && e.pointerType === 'touch')) return;
    const el = e.currentTarget, id = e.pointerId;
    drag(what, e, { on: (onMove, onUp) => {
      el.setPointerCapture?.(id);
      const end = () => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); onUp(); };
      el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    } });
  };

  const onChoose = useCallback((id: string | undefined, text?: string) => {
    if (dragged.current) return;
    wanted.current = text;
    setAsked((n) => n + 1);
    type((e) => choose(e, id));
    if (id) setPanel((p) => (matchMedia('(min-width: 1024px)').matches ? p : 'edit'));
  }, [type]);
  // The text that was pressed on the page is found again in the form.
  useEffect(() => {
    const text = wanted.current;
    wanted.current = undefined;
    if (!text || !form.current) return;
    const field = [...form.current.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type="text"], textarea')].find((el) => el.value.trim() === text);
    if (!field) return;
    const item = field.closest('details');
    if (item) item.open = true;
    field.focus({ preventScroll: true });
    field.scrollIntoView?.({ block: 'nearest' });
  }, [asked]);

  const onKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && stop.current) { stop.current(); return; }
    if (!now.current.editing || isTyping(e.target)) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === 's') { e.preventDefault(); save(); }
    else if (mod && k === 'z') { e.preventDefault(); apply(e.shiftKey ? redo : undo); }
    else if (mod && k === 'y') { e.preventDefault(); apply(redo); }
    else if (e.key === 'Delete' && now.current.editor.chosen) { e.preventDefault(); take(now.current.editor.chosen); }
  }, [apply, take, save]);
  useEffect(() => { window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onKey]);
  useEffect(() => {
    const show = (e: Event) => {
      const next: unknown = (e as CustomEvent).detail;
      if (!isLook(next)) return;
      setDevice(next === 'phone' || !matchMedia('(min-width: 1024px)').matches ? 'phone' : 'desktop'); setEditing(next !== 'preview'); setPanel(next === 'data' ? 'data' : next === 'edit' ? 'edit' : 'blocks');
      type((old) => choose(old, next === 'edit' ? old.chosen ?? old.page[0]?.id : undefined));
    };
    window.addEventListener('kui:look', show);
    return () => window.removeEventListener('kui:look', show);
  }, [type]);

  const canFill = typeof document !== 'undefined' && document.fullscreenEnabled;
  const fill = () => {
    const top = window.frameElement ?? document.documentElement, doc = top.ownerDocument;
    void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  };
  const full = editor.page.length >= MOST;

  const act = (id: string, at: number, tool: Tool) => (tool === 'remove' ? take(id) : tool === 'copy' ? apply((e) => copy(e, id), 'added') : place({ id }, tool === 'up' ? at - 1 : at + 2));

  const settings: ReactNode = chosen ? (
    <div ref={form}>
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-subtle text-primary"><Icon icon={ICON[chosen.type]} /></span>{w.types[chosen.type]}</h2>
      <SchemaForm key={`${chosen.id}:${editor.rev}`} schema={w.kinds[chosen.type].schema} values={chosen.props} debounceMs={0} fieldOverrides={FIELDS} messages={w.form}
        onChange={(props) => type((e) => edit(e, chosen.id, props, performance.now()))} />
    </div>
  ) : <div className="rounded-lg border border-dashed border-border p-4 text-sm text-text-secondary"><p className="font-medium text-text-primary">{w.nothing}</p><p className="mt-1">{w.nothingText}</p></div>;

  const tabs: Tab[] = [
    { id: 'blocks', label: w.tabs.blocks, content: (
      <>
        <div role="group" aria-label={w.startFrom} className="mb-4 grid grid-cols-4 gap-1.5">
          {(Object.keys(w.starts) as Start[]).map((s) => {
            const picture = STARTS[lang][s][0]?.props.picture as keyof typeof PICTURE | undefined;
            return (
              <button key={s} type="button" onClick={() => start(s)} className={cn('flex flex-col gap-1 rounded-md border border-border bg-surface-base p-1 text-center text-[11px] leading-tight text-text-primary hover:border-primary hover:text-primary', ring)}>
                {picture ? <img src={PICTURE[picture]} alt="" className="aspect-3/2 w-full rounded-sm object-cover" /> : <span className="aspect-3/2 w-full rounded-sm border border-dashed border-border-strong" />}{w.starts[s]}
              </button>
            );
          })}
        </div>
        <p className="mb-3 text-xs text-text-secondary">{full ? w.full24(MOST) : wide ? w.hint : w.hintTouch}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-2">
          {TYPES.map((type) => (
            <button key={type} type="button" disabled={full} onPointerDown={grab({ type })} onClick={() => { if (!dragged.current) place({ type }); }}
              className={cn('flex cursor-grab flex-col items-center gap-2 rounded-lg border border-border bg-surface-base px-2 py-3 text-center text-xs text-text-primary transition-colors select-none hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50', ring)}>
              <Icon icon={ICON[type]} className="h-4 w-4 text-primary" />{w.types[type]}
            </button>
          ))}
        </div>
      </>
    ) },
    { id: 'list', label: w.tabs.list, badge: <span className="rounded-full bg-surface-overlay px-1.5 text-[10px] tabular-nums">{editor.page.length}</span>, content: editor.page.length === 0 ? <p className="text-sm text-text-secondary">{w.emptyList}</p> : (
      <ol className="space-y-1">
        {editor.page.map((b, i) => (
          <li key={b.id} className={cn('flex items-center gap-1 rounded-md border pe-1', b.id === editor.chosen ? 'border-primary bg-primary-subtle' : 'border-transparent hover:bg-surface-overlay')}>
            <button type="button" aria-pressed={b.id === editor.chosen} onClick={() => { onChoose(b.id); canvas.current?.show(b.id); }} className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-start', ring)}>
              <Icon icon={ICON[b.type]} className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="min-w-0"><span className="block truncate text-sm">{w.types[b.type]}</span><span className="block truncate text-xs text-text-secondary">{String(b.props.title || b.props.caption || w.settings(settingsOf(w.kinds[b.type], b.props)))}</span></span>
            </button>
            <Tools lang={lang} name={w.types[b.type]} tools={['up', 'down']} at={i} last={editor.page.length - 1} onAct={(tool) => act(b.id, i, tool)} className={cn('rounded p-1.5 text-text-secondary hover:text-text-primary disabled:opacity-30', ring)} />
          </li>
        ))}
      </ol>
    ) },
    { id: 'data', label: w.tabs.data, lazy: true, content: <Data lang={lang} editor={editor} onRead={(blocks) => type((e) => replace(e, blocks, performance.now()))} /> },
    ...(wide ? [] : [{ id: 'edit', label: w.tabs.edit, order: -1, content: settings }]),
  ];

  const devices = (
    <div role="group" aria-label={w.screen} className="flex shrink-0 gap-0.5 rounded-lg border border-border p-0.5">
      {(Object.keys(DEVICES) as Device[]).map((d) => <button key={d} type="button" aria-pressed={device === d} aria-label={w.devices[d]} title={w.devices[d]} onClick={() => setDevice(d)} className={cn('flex h-7 w-9 items-center justify-center rounded-md', ring, device === d ? 'bg-primary text-primary-fg' : 'text-text-secondary hover:text-text-primary')}><Icon icon={DEVICE_ICON[d]} /></button>)}
    </div>
  );
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex h-14 shrink-0 items-center border-b border-border bg-surface-raised px-3">
        <AppTopBar
          start={
            <>
              {back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={iconLink}><Icon icon={faArrowLeft} className="h-4 w-4" /></a>}
              <h1 className="sr-only">{w.title}</h1>
              <DropdownMenu portal align="left" trigger={<Button size="sm" variant="ghost" aria-label={w.pages} iconRight={<Icon icon={faChevronDown} className="h-3 w-3" />}>{w.pages}</Button>} items={(Object.keys(w.starts) as Start[]).map((s) => ({ id: s, label: files[s].name || w.starts[s], selected: s === at, trailing: <span className="font-mono text-xs text-text-secondary">/{files[s].slug}</span>, onClick: () => turnTo(s) }))} />
              <span className="hidden min-w-0 items-center gap-1 border-s border-border ps-2 sm:flex">
                <input aria-label={w.pageName} value={mine.name} readOnly={!editing} onChange={(e) => rename({ name: e.target.value })} className={cn(quiet, 'w-32 text-sm font-semibold')} />
                <span aria-hidden="true" className="font-mono text-xs text-text-secondary max-xl:hidden">/</span><input aria-label={w.pageSlug} value={mine.slug} readOnly={!editing} spellCheck={false} onChange={(e) => rename({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })} className={cn(quiet, '-ms-1 w-36 font-mono text-xs text-text-secondary max-xl:hidden')} />
                <Badge variant={mine.live ? 'success' : 'neutral'} dot>{mine.live ? w.published : w.draft}</Badge>{dirty && <Badge variant="warning">{w.unsaved}</Badge>}
              </span>
            </>
          }
          end={
            <>
              {wide && devices}
              <Button size="sm" variant="ghost" iconOnly aria-label={w.undo} title={w.undo} disabled={!editing || editor.past.length === 0} onClick={() => apply(undo)}><Icon icon={faRotateLeft} /></Button>
              <Button size="sm" variant="ghost" iconOnly aria-label={w.redo} title={w.redo} disabled={!editing || editor.future.length === 0} onClick={() => apply(redo)}><Icon icon={faRotateRight} /></Button>
              {canFill && <Button size="sm" variant="ghost" iconOnly className="max-sm:hidden" aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} /></Button>}
<Button size="sm" variant={editing ? 'ghost' : 'primary'} iconLeft={<Icon icon={editing ? faEye : faPen} />} aria-label={editing ? w.preview : w.editAgain} onClick={() => setEditing(!editing)}><span className={cn(editing && 'max-xl:hidden')}>{editing ? w.preview : w.editAgain}</span></Button>
              {editing && <><Button size="sm" variant="outline" disabled={!dirty} onClick={() => save()}>{w.save}</Button>{(!mine.live || dirty) && <Button size="sm" className="max-sm:hidden" onClick={() => save(true)}>{w.publish}</Button>}</>}
            </>
          }
        />
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex h-[62vh] min-h-80 shrink-0 flex-col bg-surface-sunken lg:order-2 lg:h-auto lg:min-w-0 lg:flex-1 lg:shrink">
          <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface-base px-3 py-2">
            <p className="ms-auto hidden text-xs tabular-nums text-text-secondary sm:block">{w.size(DEVICES[device], Math.round(scale * 100))}</p>
            {!wide && devices}
          </div>
          <div className="min-h-0 flex-1">
            <Canvas page={editor.page} lang={lang} width={DEVICES[device]} editing={editing} chosen={editor.chosen} gap={held?.at} title={w.page} empty={w.emptyPage} broken={w.broken} handle={canvas}
              onChoose={onChoose} onPress={(id, at, follow) => drag({ id }, at, follow)} onScale={setScale} onKey={onKey}>
              {(box, stage) => {
                const at = editor.page.findIndex((b) => b.id === box.id);
                if (at < 0 || (!held && (box.top > stage.height - 8 || box.top + box.height < 8))) return null;
                const block = w.types[editor.page[at].type];
                return (
                  <div role="toolbar" aria-label={w.of(block, w.tools)} className={cn('absolute flex items-center gap-0.5 rounded-md bg-primary p-0.5 text-primary-fg shadow-md', held && 'pointer-events-none opacity-0')} style={{ top: Math.max(4, Math.min(box.top + 4, stage.height - 40)), insetInlineEnd: Math.max(4, stage.width - box.left - box.width + 4) }}>
                    <span title={w.drag} onPointerDown={grab({ id: box.id }, true)} className="flex h-7 cursor-grab touch-none items-center gap-1.5 px-2 text-xs font-medium select-none"><Icon icon={faGripVertical} className="h-3 w-3" />{block}</span>
                    <Tools lang={lang} name={block} tools={['up', 'down', 'copy', 'remove']} at={at} last={editor.page.length - 1} full={full} onAct={(tool) => act(box.id, at, tool)} className="flex h-7 w-7 items-center justify-center rounded hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fg disabled:opacity-40" />
                  </div>
                );
              }}
            </Canvas>
          </div>
        </div>
        {editing && <div className={cn('px-4 pt-2 lg:shrink-0 lg:overflow-y-auto lg:border-e lg:border-border lg:bg-surface-raised', panel === 'data' ? 'lg:w-96' : 'lg:w-64')}>
          <TabGroup key={wide ? 'wide' : 'narrow'} label={w.tools} tabs={tabs} activeTab={panel} onTabChange={(id) => setPanel(id as Panel)} className="[&_[role=tab]]:px-2.5" />
          <p className="pb-4 text-xs text-text-secondary">{w.sample}</p>
        </div>}
        {editing && wide && <aside aria-label={w.tabs.edit} className="w-72 shrink-0 overflow-y-auto border-s border-border bg-surface-raised p-4 lg:order-3">{settings}</aside>}
      </div>
      {held && <div aria-hidden="true" className="pointer-events-none fixed z-50 flex items-center gap-2 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg shadow-lg" style={{ left: held.x + 12, top: held.y + 12 }}><Icon icon={ICON[typeOf(held.what)]} />{w.types[typeOf(held.what)]}</div>}
      <p role="status" className="sr-only">{said}</p>
    </div>
  );
}
