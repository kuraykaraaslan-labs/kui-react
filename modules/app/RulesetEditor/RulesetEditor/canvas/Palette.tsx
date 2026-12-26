'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBug, faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { paletteGroups } from '../../catalog/palette';
import type { Catalog } from '../../catalog/types';
import { lookOf } from '../block-visual';
import { firstParagraph } from '../help/markdown';
import { fillTemplate, useMessages } from '../messages';

/** how long a finger rests on a palette item before the item lifts and follows it in any direction */
export const HOLD_MS = 250;

/** below Tailwind's md (768 px) the palette is a bottom sheet over the canvas */
const SHEET_QUERY = '(max-width: 767.98px)';

/** whether the window is narrow enough for the palette to be a sheet; follows a resize (a turned tablet, a zoom) */
function useSheetLayout(): boolean {
  const [sheet, setSheet] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(SHEET_QUERY).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(SHEET_QUERY);
    const on = (e: MediaQueryListEvent) => setSheet(e.matches);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSheet(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return sheet;
}

export function Palette({ catalog, onDragStart, onDragEnd, onAdd, onDropAt, onDebugChain, addProblem, sheetOpen = false, onCloseSheet }: {
  catalog: Catalog;
  onDragStart: (type: string) => void;
  onDragEnd: () => void;
  /** click / Enter on an item: add it in the middle of the visible canvas */
  onAdd: (type: string) => void;
  /** a finger dragged an item and let go at this point of the window (HTML5 drag and drop never starts from a touch) */
  onDropAt?: (type: string, clientX: number, clientY: number) => void;
  /** the "Debug Chain" button is shown only when this is given */
  onDebugChain?: () => void;
  /** why a block cannot be added right now (a second flow input block), or null */
  addProblem?: (type: string) => string | null;
  /** phones: the palette is a bottom sheet over the canvas */
  sheetOpen?: boolean;
  onCloseSheet?: () => void;
}) {
  const m = useMessages();
  const sheetLayout = useSheetLayout();
  /* a closed sheet is below the screen's edge, not gone: it must take no focus and no press, else a Tab (or a script filling its
     search) scrolled the editor until the closed sheet showed (NB e2e, 2026-12-26) */
  const closedSheet = sheetLayout && !sheetOpen;
  const [query, setQuery] = useState('');
  const groups = useMemo(() => paletteGroups(catalog, query), [catalog, query]);
  /* a finger's drag (e2e E3): a move sideways out of the list carries the item, a move along the list scrolls it; a finger held
     still on an item for HOLD_MS lifts it, and it then follows the finger in any direction (NB e2e add.04: on a tall, narrow canvas
     the way to the drop is mostly downwards, which read as a scroll) */
  const touch = useRef<{ type: string; title: string; id: number; x: number; y: number; dragging: boolean; lifted: boolean; hold: number } | null>(null);
  const swallowClick = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState<{ title: string; x: number; y: number } | null>(null);
  const touchDown = (e: React.PointerEvent, type: string, title: string) => {
    if (e.pointerType !== 'touch' || !onDropAt) return;
    if (touch.current) window.clearTimeout(touch.current.hold);
    const t = { type, title, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false, lifted: false, hold: 0 };
    t.hold = window.setTimeout(() => {
      if (touch.current !== t || t.dragging) return;
      t.lifted = true;
      setGhost({ title: t.title, x: t.x, y: t.y });
    }, HOLD_MS);
    touch.current = t;
  };
  const touchMove = (e: React.PointerEvent) => {
    const t = touch.current;
    if (!t || t.id !== e.pointerId) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (!t.dragging) {
      if (t.lifted ? Math.abs(dx) + Math.abs(dy) < 4 : Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) {
        // a move along the list before the hold is a scroll: the item is not lifted any more
        if (!t.lifted && Math.abs(dy) > 8) window.clearTimeout(t.hold);
        return;
      }
      t.dragging = true;
      window.clearTimeout(t.hold);
      try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* the pointer is gone */ }
    }
    setGhost({ title: t.title, x: e.clientX, y: e.clientY });
  };
  /* a lifted item must not scroll the list: touch-action (pan-y) cannot change in the middle of a gesture, and React's touch
     listeners are passive, so a native one stops the scroll while an item is held or dragged */
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const stop = (e: TouchEvent) => { const t = touch.current; if (t && (t.lifted || t.dragging) && e.cancelable) e.preventDefault(); };
    el.addEventListener('touchmove', stop, { passive: false });
    return () => el.removeEventListener('touchmove', stop);
  }, []);
  const touchEnd = (e: React.PointerEvent, drop: boolean) => {
    const t = touch.current;
    if (!t || t.id !== e.pointerId) return;
    window.clearTimeout(t.hold);
    touch.current = null;
    setGhost(null);
    if (!t.dragging) return;
    swallowClick.current = true;
    if (drop) onDropAt?.(t.type, e.clientX, e.clientY);
  };

  return (
    <aside aria-label={m.paletteLabel} inert={closedSheet || undefined}
      className={cn('flex w-48 shrink-0 flex-col overflow-hidden border-e border-border bg-surface-raised',
        'max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:max-h-[65%] max-md:w-auto max-md:rounded-t-xl max-md:border-e-0 max-md:border-t max-md:shadow-xl max-md:transition-transform motion-reduce:transition-none',
        sheetOpen ? 'max-md:translate-y-0' : 'max-md:translate-y-[105%]')}>
      <div className="px-3 pt-3 pb-1">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary">{m.paletteTitle}</p>
          {onCloseSheet && (
            <button type="button" onClick={onCloseSheet} aria-label={m.paletteClose}
              className="rounded p-1 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus md:hidden">
              <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <label className="relative block">
          <span className="sr-only">{m.paletteSearchLabel}</span>
          <FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute inset-s-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={m.paletteSearchPlaceholder}
            className="w-full rounded-lg border border-border bg-surface-base py-1.5 ps-7 pe-2 text-xs text-text-primary outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary/20" />
        </label>
      </div>
      <div ref={listRef} className="flex-1 overflow-y-auto px-3 pb-3">
        {groups.map((g) => (
          <div key={g.id} role="group" aria-label={g.label}>
            <p className="mb-1.5 mt-3 px-1 text-[10px] font-semibold uppercase tracking-widest text-text-secondary">{g.label}</p>
            <div className="flex flex-col gap-1">
              {g.blocks.map((block) => {
                const look = lookOf(block);
                const problem = addProblem?.(block.type) ?? null;
                return (
                  <div key={block.type} draggable={!problem} role="button" tabIndex={0}
                    aria-disabled={problem ? true : undefined}
                    onDragStart={() => !problem && onDragStart(block.type)} onDragEnd={onDragEnd}
                    onClick={() => { if (swallowClick.current) { swallowClick.current = false; return; } if (!problem) onAdd(block.type); }}
                    onPointerDown={(e) => { swallowClick.current = false; if (!problem) touchDown(e, block.type, block.title); }}
                    onPointerMove={touchMove}
                    onPointerUp={(e) => touchEnd(e, true)}
                    onPointerCancel={(e) => touchEnd(e, false)}
                    style={{ touchAction: 'pan-y' }}
                    onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !problem) { e.preventDefault(); onAdd(block.type); } }}
                    title={problem ?? (firstParagraph(block.help ?? '') || block.description || block.title)}
                    aria-label={m.paletteAdd(block.title)}
                    className={cn('flex select-none items-center gap-2.5 rounded-lg border border-border bg-surface-base px-3 py-2 text-sm font-medium text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                      problem ? 'cursor-not-allowed opacity-50' : 'cursor-grab hover:border-primary hover:bg-primary-subtle active:cursor-grabbing')}>
                    <FontAwesomeIcon icon={look.icon} className={cn('h-3.5 w-3.5 shrink-0', look.iconColor)} aria-hidden="true" />
                    <span className="truncate text-xs">{block.title}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {!groups.length && <p className="mt-3 px-1 text-xs text-text-secondary">{m.paletteNoMatch}</p>}
        {ghost && typeof document !== 'undefined' && createPortal(
          <div data-testid="palette-drag-ghost" aria-hidden="true"
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-primary bg-primary-subtle px-3 py-2 text-xs font-medium text-text-primary shadow-lg"
            style={{ left: ghost.x, top: ghost.y }}>
            {ghost.title}
          </div>,
          document.body,
        )}
      </div>
      <div className="space-y-2 border-t border-border p-3 max-md:hidden">
        {onDebugChain && (
          <button type="button" onClick={onDebugChain}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
            <FontAwesomeIcon icon={faBug} className="w-3 h-3" aria-hidden="true" /> {m.paletteDebugChain}
          </button>
        )}
        <p className="text-[11px] leading-relaxed text-text-secondary">
          {m.paletteHelpAdd}<br />
          {fillTemplate(m.paletteHelpWire, { out: <span className="font-bold text-primary">●</span>, in: <span className="font-bold">○</span> })}<br />
          {m.paletteHelpEdit}
        </p>
      </div>
    </aside>
  );
}
