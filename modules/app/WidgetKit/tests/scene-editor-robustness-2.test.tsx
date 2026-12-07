import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { smallScene } from './scene-edit-fixture';
import { act, boxes, click, element, fireEvent, key, mockLayout, mount, screen } from './scene-editor-harness';
import { pick } from '../views/scene-edit-geometry';
import { sameData, sizeFromHandle } from '../views/scene-editor-state';
import { freeDefaultName } from '../views/SceneEditorToolbar';
import { SceneMinimap } from '../views/SceneMinimap';
import { isCancelled, useAsyncControl } from '@/libs/hooks/useAsyncControl';
import type { SceneSettings } from '../views/scada-scene-logic';
import { useState } from 'react';
import { SceneWhatIf } from '../views/SceneWhatIf';
import { SceneSetupRules } from '../views/SceneSetupRules';
import { DEFAULT_SCENE_SETUP_MESSAGES } from '../views/scene-setup-messages';
import { emptyWhatIf } from '../views/scene-whatif-logic';
import type { WhatIfState } from '../views/scene-editor-types';
import { Harness } from './scene-panel-harness';

// The editor under an imperfect hand, part 2 (next-boilerplate phase 57): steps that follow what was acted on, keys that
// reach the drawing from a list box, things hidden that stay out of the way, and fields and frames that hold still.

beforeEach(() => { mockLayout(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const B = boxes();
const centre = (id: string) => ({ x: B[id].cx, y: B[id].cy });
const opened = (id: string) => element(smallScene(), id) as { x: number; y: number };

describe('arrow-key nudges', () => {
  it('on two different selections are two undo steps, though they come within the burst', async () => {
    const { svg, canvas, applied } = mount();
    click(svg, centre('pump1'));
    key(canvas, 'ArrowRight');
    click(svg, centre('valve1'));
    key(canvas, 'ArrowRight');
    // one undo takes back the valve's nudge only; the pump's stays
    fireEvent.click(screen.getByTestId('undo'));
    const s = await applied();
    expect((element(s, 'pump1') as { x: number }).x).toBeGreaterThan(opened('pump1').x);
    expect(element(s, 'valve1')).toMatchObject({ x: opened('valve1').x });
  });
});

describe('a list box', () => {
  it('lets Ctrl+Z through to the drawing (it has no undo of its own)', () => {
    const { svg, canvas } = mount();
    click(svg, centre('pump1'));
    key(canvas, 'ArrowRight');
    expect(screen.getByTestId('undo')).toBeEnabled();
    // a select inside the editor (as the inspector's): Ctrl+Z on it undoes the drawing's last step
    const inside = canvas.parentElement!.appendChild(document.createElement('select'));
    key(inside, 'z', { ctrlKey: true });
    expect(screen.getByTestId('undo')).toBeDisabled();
    inside.remove();
  });
});

describe('a hidden symbol', () => {
  it('does not take a click from what is under it', () => {
    const s = smallScene();
    const hits = [{ id: 'under', x: 0, y: 0, w: 100, h: 100 }, { id: 'over', x: 0, y: 0, w: 100, h: 100 }] as never;
    expect(pick({ hits } as never, s, { x: 50, y: 50 }, { ports: 'none' })).toMatchObject({ kind: 'element', id: 'over' });
    expect(pick({ hits } as never, s, { x: 50, y: 50 }, { ports: 'none', through: new Set(['over']) })).toMatchObject({ kind: 'element', id: 'under' });
  });
});

describe('a zone dragged past its own corner', () => {
  it('shrinks to its least size instead of keeping the last size it had', () => {
    const zone = { kind: 'zone' as const, x: 100, y: 100, w: 200, h: 120 };
    expect(sizeFromHandle(zone, 'se', { x: 40, y: 20 })).toEqual({ w: 0, h: 0 });
    expect(sizeFromHandle({ kind: 'divider', x: 100, y: 100, w: 200, h: 0 }, 'e', { x: 10, y: 100 })).toEqual({ w: 0 });
  });
});

describe('an unnamed saved piece', () => {
  it('never takes the name of one still in the library', () => {
    expect(freeDefaultName('Piece {n}', [{ name: 'Piece 2' }])).toBe('Piece 3');
    expect(freeDefaultName('Piece {n}', [{ name: 'Piece 1' }, { name: 'Piece 3' }])).toBe('Piece 4');
    expect(freeDefaultName('Piece {n}', [])).toBe('Piece 1');
  });
});

describe('unsaved changes', () => {
  it('are told by content: a nudge taken back by hand is the saved drawing again', () => {
    expect(sameData({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(sameData({ a: 1, b: undefined }, { a: 1 })).toBe(true);
    expect(sameData({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
    expect(sameData({ a: 1 }, { a: '1' })).toBe(false);
  });

  it('Save is offered again only while the drawing differs from the saved one', () => {
    const { svg, canvas } = mount();
    click(svg, centre('pump1'));
    key(canvas, 'ArrowRight');
    expect(screen.getByTestId('editor-apply')).toBeEnabled();
    key(canvas, 'ArrowLeft');
    expect(screen.getByTestId('editor-apply')).toBeDisabled();
  });
});

describe('the zoom level button', () => {
  it('is named by the level it shows', () => {
    mount();
    const b = screen.getByTestId('zoom-level');
    expect(b.getAttribute('aria-label')).toContain(b.textContent!.trim());
  });
});

describe('the minimap', () => {
  it('holds its frame while a drag runs, so the same spot keeps meaning the same point', () => {
    const settings = smallScene() as SceneSettings;
    const base = { x: 0, y: 0, w: 1000, h: 600 };
    const centres: Array<{ x: number; y: number }> = [];
    const props = { settings, geo: { hits: [] }, base, label: 'Overview', onCenter: (p: { x: number; y: number }) => centres.push(p) };
    const { rerender, getByTestId } = render(<SceneMinimap {...props} view={{ x: 300, y: 200, w: 400, h: 200 }} />);
    const map = getByTestId('scene-minimap');
    fireEvent.pointerDown(map, { pointerId: 1, clientX: 158, clientY: 50 });
    // the parent moves the view past the canvas, which would grow the frame
    rerender(<SceneMinimap {...props} view={{ x: 1400, y: 200, w: 400, h: 200 }} />);
    fireEvent.pointerMove(map, { pointerId: 1, clientX: 158, clientY: 50 });
    expect(centres).toHaveLength(2);
    expect(centres[1]!.x).toBeCloseTo(centres[0]!.x, 5);
    fireEvent.pointerUp(map, { pointerId: 1 });
  });
});

describe('a control whose host step was cancelled', () => {
  it('rolls back and shows no failure (an AbortError is not a failure)', async () => {
    expect(isCancelled(new DOMException('closed', 'AbortError'))).toBe(true);
    expect(isCancelled(new Error('offline'))).toBe(false);
    const commit = vi.fn(() => Promise.reject(new DOMException('The prompt was closed.', 'AbortError')));
    const { result } = renderHook(() => useAsyncControl<boolean>({ value: false, commit }));
    await act(async () => { result.current.set(true); });
    expect(result.current.state).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(result.current.displayValue).toBe(false);
  });

  it('still fails on any other rejection', async () => {
    const commit = vi.fn(() => Promise.reject(new Error('offline')));
    const { result } = renderHook(() => useAsyncControl<boolean>({ value: false, commit }));
    await act(async () => { result.current.set(true); });
    expect(result.current.state).toBe('failed');
    expect(result.current.error).toBe('offline');
  });
});

describe('the "what if" number field', () => {
  it('can be emptied to type a new number: the real value does not jump back in under the cursor', () => {
    const states: WhatIfState[] = [];
    function Stateful() {
      const [value, setValue] = useState(emptyWhatIf());
      return (
        <Harness initial={smallScene()} selection={{ elements: ['tank1'] }} data={{ points: { shape: 'table' as const, rows: [{ id: 'tank1', value: 40 }] } }}>
          {(ctx) => <SceneWhatIf ctx={ctx} value={value} onChange={(v) => { setValue(v); states.push(v); }} />}
        </Harness>
      );
    }
    render(<Stateful />);
    const field = screen.getAllByLabelText('Value').find((e) => e.tagName === 'INPUT' && (e as HTMLInputElement).type === 'number') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '90' } });
    fireEvent.change(field, { target: { value: '' } });
    expect(field).toHaveValue(null); // empty, not the data's 40
    expect(states.at(-1)!.rows.tank1).toEqual({ value: 90 }); // the override is kept while the field is being typed in
    fireEvent.change(field, { target: { value: '7' } });
    expect(states.at(-1)!.rows.tank1).toEqual({ value: 7 });
    // left empty, it goes back to the real value
    fireEvent.change(field, { target: { value: '' } });
    fireEvent.blur(field);
    expect(states.at(-1)!.rows.tank1 ?? {}).toEqual({});
    expect(field).toHaveValue(40);
  });
});

describe('moving a rule up or down', () => {
  it('keeps the focus on the moved rule, so a second press moves the same rule again', () => {
    function Stateful() {
      const [rules, setRules] = useState<unknown[]>([
        { target: 'a', key: 'k', op: 'true', state: 'running' },
        { target: 'b', key: 'k', op: 'true', state: 'running' },
        { target: 'c', key: 'k', op: 'true', state: 'running' },
      ]);
      return <SceneSetupRules rules={rules} onChange={setRules} keys={[{ key: 'a' }, { key: 'b' }, { key: 'c' }] as never} messages={DEFAULT_SCENE_SETUP_MESSAGES.rules} dialect="diagram" />;
    }
    render(<Stateful />);
    const upOf = (n: number) => document.querySelector<HTMLButtonElement>(`[data-rule="${n}"] [data-move="up"]`)!;
    upOf(2).focus();
    fireEvent.click(upOf(2));
    expect(document.activeElement).toBe(upOf(1));
    fireEvent.click(upOf(1));
    // at the top its ↑ is off: the focus is on its ↓
    expect(document.activeElement).toBe(document.querySelector('[data-rule="0"] [data-move="down"]'));
  });
});
