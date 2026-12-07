'use client';
import { useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { formatValue } from '../settings/style';
import type { ElementGesture, WidgetKindView, WidgetViewProps } from '../kind';
import { useKitMessages } from '../WidgetKitContext';
import { sceneModel, type SceneHit, type SceneSettings as S } from './scada-scene-logic';
import { parseScenePatch } from './scene-patch';
import { SvgTree } from './SvgTree';
import { useReducedMotion } from './useReducedMotion';

export * from './scada-scene-logic';

/** A click waits this long for a second click when the symbol also answers a double click. */
export const DOUBLE_CLICK_MS = 250;

/**
 * `scada.scene`: a process diagram on a canvas. Symbols are placed by coordinates and joined by pipes, hoses, cables,
 * wires and strip lines that route themselves between ports; one bound table (a row per id) feeds every symbol and link.
 * The diagram scales to the card and keeps its proportions. A symbol the host gives an action to answers a click, a
 * double click, a right click and the keyboard (Enter or Space, the context-menu key); the others stay plain pictures.
 * Its name and number answer the pointer alike unless the element says `clickArea: 'symbol'`. Things from the `things`
 * table are placed by their rows and answer gestures like symbols (the host knows them by id).
 * A compute script's `scenePatch` is parsed here (its own caps) and applied after the authored settings and the rules.
 */
export function ScadaSceneView({ settings, format, data, locale, title, elementActions, params, scenePatch }: WidgetViewProps) {
  const kit = useKitMessages();
  const m = kit.scada;
  const reduced = useReducedMotion();
  const parsed = useMemo(() => parseScenePatch(scenePatch), [scenePatch]);
  // a rule label's `{condition}` words an on / off reading as the state card does (next-boilerplate phase 52.6.1)
  const onOff = useMemo(() => ({ on: kit.stat.on, off: kit.stat.off }), [kit.stat.on, kit.stat.off]);
  const g = sceneModel(settings as S, data, { animate: !reduced, params, patch: parsed.patch, format: (n, own) => formatValue(n, format, own ?? {}, locale), onOff });
  // What the patch itself lists and what its parser dropped: counted on the diagram and read out with it.
  const problemLines = [...g.patchProblems, ...parsed.problems];
  const problemCount = g.problems + parsed.problems.length;
  // the click waiting for a possible second one, with the symbol it is for
  const pending = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => () => { if (pending.current) clearTimeout(pending.current.timer); }, []);

  // A locked-out symbol (mode `lockout`) is still named and focusable, but nothing runs from it. Read when the gesture RUNS (a
  // ref of the latest drawing), not when it was made: a click waiting for its second one ran on a symbol locked meanwhile.
  const lockedIds = new Set(g.hits.filter((h) => h.locked).map((h) => h.id));
  const lockedNow = useRef(lockedIds);
  useEffect(() => { lockedNow.current = lockedIds; });
  // the host is told the locked set whenever it changes, so a question it opened runs nothing on a symbol locked meanwhile
  const lockedKey = [...lockedIds].sort().join('\n');
  const reportLocked = elementActions?.locked;
  useEffect(() => { reportLocked?.(new Set(lockedKey ? lockedKey.split('\n') : [])); }, [lockedKey, reportLocked]);
  const act = (gesture: ElementGesture, id: string) => { if (!lockedNow.current.has(id)) elementActions?.run(gesture, id); };
  // A waiting click runs at once when another symbol is clicked: it was dropped without a word (phase 57, part 2).
  const flushPending = (keep?: string) => {
    const p = pending.current;
    if (!p) return;
    clearTimeout(p.timer); pending.current = null;
    if (p.id !== keep) act('click', p.id);
  };
  // A symbol with both a click and a double click runs the click only after the second click did not come.
  const click = (id: string) => {
    flushPending(id);
    if (elementActions?.has('doubleClick', id)) pending.current = { id, timer: setTimeout(() => { pending.current = null; act('click', id); }, DOUBLE_CLICK_MS) };
    else act('click', id);
  };
  const doubleClick = (id: string) => {
    flushPending(id);
    act('doubleClick', id);
  };
  // Enter and Space act on their release, and only on the symbol they went down on: acted on the press, a held key's repeats and
  // its release landed on what the action opened (its dialog's first button) and closed it again; a key that went down elsewhere
  // runs nothing.
  const pressed = useRef<{ id: string; key: string } | null>(null);
  const live = elementActions ? g.hits.filter((h) => (['click', 'doubleClick', 'contextMenu'] as const).some((k) => elementActions.has(k, h.id))) : [];
  // The pointer gestures of a symbol: its own box and its name and number (`h.labels`) answer them alike.
  const pointer = (h: SceneHit) => ({
    onClick: elementActions!.has('click', h.id) || elementActions!.has('doubleClick', h.id) ? () => click(h.id) : undefined,
    onDoubleClick: elementActions!.has('doubleClick', h.id) ? () => doubleClick(h.id) : undefined,
    onContextMenu: elementActions!.has('contextMenu', h.id) ? (e: MouseEvent) => { e.preventDefault(); act('contextMenu', h.id); } : undefined,
  });

  return (
    <svg viewBox={g.viewBox} preserveAspectRatio="xMidYMid meet" className="h-full min-h-0 w-full" role="img" aria-label={title || m.scene} data-problems={problemCount || undefined}>
      {problemLines.length > 0 && <desc data-part="scene-problems">{problemLines.join('. ')}</desc>}
      <SvgTree nodes={g.nodes} />
      {/* A symbol's name and number take its clicks too (`clickArea`, default `element`): pointer areas only, under the symbols' own
          areas so a symbol always wins over a neighbour's label; the symbol's area stays the one focusable, named button. */}
      {live.flatMap((h) => (h.labels ?? []).map((b, i) => (
        <rect
          key={`${h.id}:label:${i}`}
          x={b.x} y={b.y} width={b.w} height={b.h}
          aria-hidden="true" data-label-of={h.id}
          fill="transparent"
          className={h.locked ? 'cursor-not-allowed' : 'cursor-pointer hover:fill-primary/10'}
          {...pointer(h)}
        />
      )))}
      {live.map((h) => (
        <rect
          key={h.id}
          x={h.x} y={h.y} width={h.w} height={h.h}
          role="button" tabIndex={0} aria-label={h.name} data-element={h.id} data-from={h.from}
          aria-disabled={h.locked || undefined} data-locked={h.locked || undefined}
          fill="transparent"
          className={h.locked ? 'cursor-not-allowed outline-none focus-visible:stroke-border-focus' : 'cursor-pointer outline-none hover:fill-primary/10 focus-visible:stroke-border-focus'}
          strokeWidth={2}
          {...pointer(h)}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && elementActions!.has('click', h.id)) {
              e.preventDefault();
              if (!e.repeat) pressed.current = { id: h.id, key: e.key };
            }
            else if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && elementActions!.has('contextMenu', h.id)) { e.preventDefault(); act('contextMenu', h.id); }
          }}
          onKeyUp={(e) => {
            const p = pressed.current;
            if (!p || p.id !== h.id || p.key !== e.key) return;
            pressed.current = null;
            if (elementActions!.has('click', h.id)) { e.preventDefault(); act('click', h.id); }
          }}
          onBlur={() => { if (pressed.current?.id === h.id) pressed.current = null; }}
        />
      ))}
    </svg>
  );
}

export const SCADA_SCENE_VIEW: WidgetKindView = {
  View: ScadaSceneView,
  // Without rows the diagram still draws every symbol idle; only a scene with no symbols and no things is empty.
  isEmpty: (data, settings) => (!Array.isArray((settings as S).elements) || ((settings as S).elements as unknown[]).length === 0)
    && !(data.things?.rows?.length),
  emptyShape: false,
  zoomable: true,
};
