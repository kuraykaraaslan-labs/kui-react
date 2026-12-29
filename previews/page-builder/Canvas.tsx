'use client';
// The page in a frame of its own, as wide as the screen it is shown for and scaled to the room there is: the blocks' own
// breakpoints answer to that width, which a narrow box in the same document cannot do.
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { ContributionBoundary } from '@/modules/ui/ContributionBoundary';
import { Draw } from './Draw';
import type { Page } from './page';
import type { Lang } from './words';

/** Where a block lies on the stage, in the stage's own pixels. */
export type Box = { id: string; top: number; height: number; left: number; width: number };
export type CanvasHandle = {
  /** The gap of the page under a point of the window; undefined outside the page. */
  gapAt: (x: number, y: number) => number | undefined;
  /** Scrolls the page while something is held near its upper or lower edge. */
  nudge: (y: number) => void;
  show: (id: string) => void;
};
type Point = { clientX: number; clientY: number };

export function Canvas({ page, lang, width, editing, chosen, gap, title, empty, broken, handle, onChoose, onPress, onScale, onKey, children }: {
  page: Page; lang: Lang; /** The width of the screen it is shown for. */ width: number; editing: boolean; chosen?: string; /** The gap a held block would go into. */ gap?: number;
  title: string; empty: string; broken: string; handle: Ref<CanvasHandle>;
  /** `text`: what was written where the block was pressed. */ onChoose: (id: string | undefined, text?: string) => void;
  /** The mouse went down on a block and may start to drag it; the point is in the window's pixels, and `follow` reports where it goes. */ onPress: (id: string, at: Point, follow: { on: (move: (at: Point) => void, up: () => void) => void }) => void;
  onScale: (scale: number) => void; onKey: (e: KeyboardEvent) => void;
  /** What lies over the chosen block. */ children?: (box: Box, stage: { width: number; height: number }) => ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [over, setOver] = useState<string>();
  const scale = room.width ? Math.min(1, room.width / width) : 1;
  const left = (room.width - width * scale) / 2;
  const now = useRef({ editing, onChoose, onPress, onKey, scale, left });
  useLayoutEffect(() => { now.current = { editing, onChoose, onPress, onKey, scale, left }; });
  useEffect(() => onScale(scale), [scale, onScale]);

  const measure = useCallback(() => {
    if (!body) return;
    const { scale: s, left: l } = now.current;
    const next = [...body.querySelectorAll<HTMLElement>('[data-block]')].map((el) => { const r = el.getBoundingClientRect(); return { id: el.dataset.block!, top: r.top * s, height: r.height * s, left: l + r.left * s, width: r.width * s }; });
    setBoxes((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [body]);
  useLayoutEffect(measure, [measure, page, room, scale]);
  useEffect(() => {
    const box = stage.current!;
    const look = () => setRoom({ width: box.clientWidth, height: box.clientHeight });
    look();
    const watch = new ResizeObserver(look);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // The frame's document wears what this one wears: its styles, its fonts, its colours and its dark mode.
  const dressed = () => {
    const doc = frame.current?.contentDocument;
    if (!doc?.body) return;
    doc.documentElement.lang = lang;
    setBody(doc.body);
  };
  useLayoutEffect(() => {
    if (!body) return;
    const to = frame.current!.contentDocument!, own = document.documentElement;
    const styles = () => {
      const have = [...document.head.querySelectorAll('style, link[rel="stylesheet"]')];
      to.head.replaceChildren(...have.map((el) => { const twin = to.importNode(el, true); if (el instanceof HTMLLinkElement) (twin as HTMLLinkElement).href = el.href; return twin; }), extra);
    };
    const extra = to.createElement('style');
    extra.textContent = '[data-editing] *{user-select:none;-webkit-user-drag:none;cursor:default!important}html{scrollbar-width:thin}';
    const clothes = () => { to.documentElement.className = own.className; to.documentElement.style.cssText = own.style.cssText; };
    styles(); clothes();
    const heads = new MutationObserver(styles), roots = new MutationObserver(clothes);
    heads.observe(document.head, { childList: true });
    roots.observe(own, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => { heads.disconnect(); roots.disconnect(); };
  }, [body]);

  useEffect(() => {
    if (!body) return;
    const doc = body.ownerDocument, win = doc.defaultView!;
    const blockOf = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('[data-block]')?.dataset.block;
    const outside = (e: Point): Point => { const r = frame.current!.getBoundingClientRect(); return { clientX: r.left + e.clientX * now.current.scale, clientY: r.top + e.clientY * now.current.scale }; };
    const press = (e: MouseEvent) => {
      // Links of a sample page lead nowhere; while editing nothing on the page answers but the choice of a block.
      if (!now.current.editing) { if ((e.target as Element).closest?.('a')) e.preventDefault(); return; }
      e.preventDefault(); e.stopPropagation();
      now.current.onChoose(blockOf(e), (e.target as Element).textContent?.trim());
    };
    const down = (e: PointerEvent) => {
      const id = blockOf(e);
      if (!now.current.editing || !id || e.pointerType === 'touch' || e.button !== 0) return;
      now.current.onPress(id, outside(e), { on: (move, up) => {
        const end = () => { doc.removeEventListener('pointermove', go); doc.removeEventListener('pointerup', end); doc.removeEventListener('pointercancel', end); up(); };
        const go = (m: PointerEvent) => move(outside(m));
        doc.addEventListener('pointermove', go); doc.addEventListener('pointerup', end); doc.addEventListener('pointercancel', end);
        (e.target as Element).setPointerCapture?.(e.pointerId);
      } });
    };
    const key = (e: KeyboardEvent) => {
      if (now.current.editing && (e.key === 'Enter' || e.key === ' ') && blockOf(e)) { e.preventDefault(); e.stopPropagation(); now.current.onChoose(blockOf(e), (e.target as Element).textContent?.trim()); return; }
      now.current.onKey(e);
    };
    const hover = (e: Event) => setOver(blockOf(e));
    const leave = () => setOver(undefined);
    const still = (e: Event) => { if (now.current.editing) e.preventDefault(); };
    const send = (e: Event) => { if (now.current.editing) { e.preventDefault(); e.stopPropagation(); } };
    doc.addEventListener('click', press, true); doc.addEventListener('submit', send, true); doc.addEventListener('pointerdown', down); doc.addEventListener('keydown', key, true);
    doc.addEventListener('pointerover', hover); doc.documentElement.addEventListener('pointerleave', leave); doc.addEventListener('dragstart', still);
    win.addEventListener('scroll', measure, { passive: true });
    const Watch = (win as unknown as typeof globalThis).ResizeObserver ?? ResizeObserver;
    const watch = new Watch(measure);
    watch.observe(body);
    return () => {
      doc.removeEventListener('click', press, true); doc.removeEventListener('submit', send, true); doc.removeEventListener('pointerdown', down); doc.removeEventListener('keydown', key, true);
      doc.removeEventListener('pointerover', hover); doc.documentElement.removeEventListener('pointerleave', leave); doc.removeEventListener('dragstart', still);
      win.removeEventListener('scroll', measure); watch.disconnect();
    };
  }, [body, measure]);

  useImperativeHandle(handle, () => ({
    gapAt: (x, y) => {
      const r = stage.current!.getBoundingClientRect(), { scale: s, left: l } = now.current;
      if (x < r.left + l || x > r.left + l + width * s || y < r.top || y > r.bottom) return undefined;
      const rows = body ? [...body.querySelectorAll('[data-block]')].map((el) => el.getBoundingClientRect()) : [];
      const at = rows.findIndex((b) => (y - r.top) / s < b.top + b.height / 2);
      return at < 0 ? rows.length : at;
    },
    nudge: (y) => {
      const r = stage.current!.getBoundingClientRect(), edge = 48;
      const by = y < r.top + edge ? y - r.top - edge : y > r.bottom - edge ? y - r.bottom + edge : 0;
      if (by) body?.ownerDocument.defaultView?.scrollBy(0, (Math.max(-edge, Math.min(edge, by)) / 3) / now.current.scale);
    },
    show: (id) => {
      const el = body?.querySelector<HTMLElement>(`[data-block="${id}"]`), win = body?.ownerDocument.defaultView;
      if (!el || !win) return;
      const r = el.getBoundingClientRect();
      if (r.top >= 0 && r.bottom <= win.innerHeight) return;
      win.scrollTo?.({ top: win.scrollY + r.top - Math.max(0, Math.min(80, win.innerHeight - r.height)), behavior: win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
  }), [body, width]);

  const box = editing ? boxes.find((b) => b.id === chosen) : undefined, light = editing && over !== chosen ? boxes.find((b) => b.id === over) : undefined;
  const line = gap === undefined ? undefined : boxes[gap]?.top ?? (boxes.length ? boxes[boxes.length - 1].top + boxes[boxes.length - 1].height : 0);
  const at = (b: Box) => ({ top: b.top, height: b.height, left: b.left, width: b.width });
  return (
    <div ref={stage} className="relative h-full w-full overflow-hidden">
      <iframe ref={frame} title={title} srcDoc="<!doctype html><html><head></head><body></body></html>" onLoad={dressed} className="absolute top-0 border-0 bg-surface-base shadow-md" style={{ width, height: room.height / scale, left: Math.max(0, left), transform: `scale(${scale})`, transformOrigin: '0 0' }} />
      {body && createPortal(
        <main data-editing={editing || undefined}>
          {page.map((b) => <div key={b.id} data-block={b.id} className="relative isolate"><ContributionBoundary resetKeys={[b.props]} fallback={() => <p className="p-10 text-center text-text-secondary">{broken}</p>}><Draw block={b} lang={lang} /></ContributionBoundary></div>)}
        </main>, body)}
      {page.length === 0 && <p className="pointer-events-none absolute inset-0 m-6 flex items-center justify-center rounded-xl border-2 border-dashed border-border-strong p-6 text-center text-sm text-text-secondary">{empty}</p>}
      {light && gap === undefined && <div className="pointer-events-none absolute ring-1 ring-inset ring-primary/60" style={at(light)} />}
      {box && <div className="pointer-events-none absolute ring-2 ring-inset ring-primary" style={at(box)} />}
      {box && children?.(box, room)}
      {line !== undefined && <div data-gap className="pointer-events-none absolute h-1 -translate-y-1/2 rounded-full bg-primary ring-2 ring-surface-base" style={{ top: Math.max(3, Math.min(line, room.height - 3)), left: Math.max(0, left), width: width * scale }} />}
    </div>
  );
}
