import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { smallScene } from './scene-edit-fixture';
import {
  act, boxes, click, down, element, fireEvent, key, mockLayout, mount, move, screen, selected, up, at,
} from './scene-editor-harness';

// The editor under an imperfect hand (next-boilerplate phase 57): a gesture that is interrupted leaves the drawing as it was,
// one gesture is one undo step, keys never edit under a drag, and nothing typed is dropped silently.

beforeEach(() => { mockLayout(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const B = boxes();
const centre = (id: string) => ({ x: B[id].cx, y: B[id].cy });
const opened = (id: string) => element(smallScene(), id) as { x: number; y: number };
const undoBtn = () => screen.getByTestId('undo');
const redoBtn = () => screen.getByTestId('redo');
const applyBtn = () => screen.getByTestId('editor-apply');
/** A mouse move with no button held: what the canvas sees after a release it never got. */
const looseMove = (svg: SVGSVGElement, p: { x: number; y: number }) => fireEvent.pointerMove(svg, { pointerId: 1, pointerType: 'mouse', buttons: 0, ...at(svg, p) });

describe('an interrupted drag', () => {
  it('Escape takes it back and leaves nothing to redo, and a redo that waited before the drag is still there', async () => {
    const { svg, canvas, applied } = mount();
    // an earlier edit, undone: it waits in redo
    down(svg, centre('valve1')); move(svg, { x: B.valve1.cx, y: B.valve1.cy + 60 }); up(svg, { x: B.valve1.cx, y: B.valve1.cy + 60 });
    fireEvent.click(undoBtn());
    expect(redoBtn()).toBeEnabled();
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    key(canvas, 'Escape');
    up(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    // the redo of the valve came back with it; redoing it moves the valve, never the cancelled pump drag
    expect(redoBtn()).toBeEnabled();
    fireEvent.click(redoBtn());
    expect(redoBtn()).toBeDisabled();
    const s = await applied();
    expect(element(s, 'pump1')).toMatchObject({ x: opened('pump1').x, y: opened('pump1').y });
    expect((element(s, 'valve1') as { y: number }).y).toBeGreaterThan(opened('valve1').y);
  });

  it('a cancelled drag is not offered by Redo', () => {
    const { svg, canvas } = mount();
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    key(canvas, 'Escape');
    up(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    expect(redoBtn()).toBeDisabled();
    expect(applyBtn()).toBeDisabled();
  });

  it('a right click during the drag cancels it and opens no menu (the menu would take the release)', () => {
    const { svg } = mount();
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    const menu = fireEvent.contextMenu(svg);
    expect(menu).toBe(false); // default prevented
    move(svg, { x: B.pump1.cx + 160, y: B.pump1.cy });
    up(svg, { x: B.pump1.cx + 160, y: B.pump1.cy });
    expect(undoBtn()).toBeDisabled();
  });

  it('a mouse that moves with no button held ends the drag where it was (the release went elsewhere)', async () => {
    const { svg, applied } = mount();
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    looseMove(svg, { x: B.pump1.cx + 200, y: B.pump1.cy + 100 });
    looseMove(svg, { x: B.pump1.cx + 300, y: B.pump1.cy + 150 });
    const x = element(await applied(), 'pump1')?.x as number;
    // dropped at the last held position (+80), not following the loose pointer
    expect(x).toBeGreaterThan(opened('pump1').x + 40);
    expect(x).toBeLessThan(opened('pump1').x + 160);
  });

  it('the window losing focus cancels the drag', () => {
    const { svg } = mount();
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    act(() => { window.dispatchEvent(new Event('blur')); });
    move(svg, { x: B.pump1.cx + 160, y: B.pump1.cy });
    up(svg, { x: B.pump1.cx + 160, y: B.pump1.cy });
    expect(undoBtn()).toBeDisabled();
  });

  it('a drag that ends where it began leaves no undo step', () => {
    const { svg } = mount();
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy }); move(svg, centre('pump1')); up(svg, centre('pump1'));
    expect(undoBtn()).toBeDisabled();
    expect(applyBtn()).toBeDisabled();
  });
});

describe('keys during a drag', () => {
  it('Delete, Ctrl+Z and paste do nothing while the pointer holds a drag; the drag is still one step', async () => {
    const { svg, canvas, applied } = mount();
    click(svg, centre('valve1'));
    key(canvas, 'c', { ctrlKey: true });
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 60, y: B.pump1.cy });
    key(canvas, 'Delete');
    key(canvas, 'z', { ctrlKey: true });
    key(canvas, 'v', { ctrlKey: true });
    move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    up(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    const s = await applied();
    // nothing deleted, nothing pasted, the earlier step not undone: only the drag
    expect((s.elements as unknown[]).length).toBe((smallScene().elements as unknown[]).length);
    expect((element(s, 'pump1') as { x: number }).x).toBeGreaterThan(opened('pump1').x);
    fireEvent.click(undoBtn());
    expect(undoBtn()).toBeDisabled();
  });
});

describe('handles', () => {
  it('a click on the own-size handle (a hand jitter) resizes nothing', () => {
    const { svg } = mount();
    click(svg, centre('pump1'));
    const corner = { x: B.pump1.x + B.pump1.w, y: B.pump1.y + B.pump1.h };
    down(svg, corner); move(svg, { x: corner.x + 0.5, y: corner.y }); up(svg, { x: corner.x + 0.5, y: corner.y });
    expect(undoBtn()).toBeDisabled();
  });
});

describe('locked symbols', () => {
  const lock = (name: RegExp) => {
    fireEvent.click(screen.getByTestId('menu-layers'));
    fireEvent.click(screen.getByRole('button', { name }));
  };

  it('stay put when they are in a selection that is dragged', async () => {
    const { svg, applied } = mount();
    // select both by the keyboard stand-ins (a focus selects), then lock the pump
    click(svg, centre('valve1'));
    click(svg, centre('pump1'), { shiftKey: true });
    expect(selected(document.body).sort()).toEqual(['pump1', 'valve1']);
    lock(/^Lock pump1/);
    down(svg, centre('valve1')); move(svg, { x: B.valve1.cx + 60, y: B.valve1.cy + 40 }); up(svg, { x: B.valve1.cx + 60, y: B.valve1.cy + 40 });
    const s = await applied();
    expect((element(s, 'valve1') as { x: number }).x).toBeGreaterThan(opened('valve1').x);
    expect(element(s, 'pump1')).toMatchObject({ x: opened('pump1').x, y: opened('pump1').y });
  });

  it('offer no size handle', () => {
    mount();
    const stand = document.body.querySelector('g[data-layer="focus"] > g[data-element="pump1"]') as SVGGElement;
    lock(/^Lock pump1/);
    act(() => { stand.focus(); });
    expect(document.body.querySelector('[data-handle="ownsize"]')).toBeNull();
  });
});

describe('the marquee', () => {
  it('Escape gives back the selection that was there before it', () => {
    const { svg, canvas } = mount();
    click(svg, centre('valve1'));
    down(svg, { x: 20, y: 120 }); move(svg, { x: 400, y: 330 });
    key(canvas, 'Escape');
    up(svg, { x: 400, y: 330 });
    expect(selected(document.body)).toEqual(['valve1']);
  });
});

describe('Space for panning', () => {
  it('is let go when the window loses focus (its release went to another window)', async () => {
    const { svg, canvas, applied } = mount();
    act(() => { canvas.focus(); });
    key(canvas, ' ');
    act(() => { window.dispatchEvent(new Event('blur')); });
    down(svg, centre('pump1')); move(svg, { x: B.pump1.cx + 80, y: B.pump1.cy }); up(svg, { x: B.pump1.cx + 80, y: B.pump1.cy });
    expect((element(await applied(), 'pump1') as { x: number }).x).toBeGreaterThan(opened('pump1').x);
  });
});

describe('the in-place rename', () => {
  const open = (svg: SVGSVGElement) => {
    click(svg, centre('pump1'));
    fireEvent.doubleClick(svg, at(svg, centre('pump1')));
    return screen.getByTestId('scene-canvas').querySelector('input') as HTMLInputElement;
  };

  it('keeps what was typed when the box loses focus', async () => {
    const { svg, applied } = mount();
    const box = open(svg);
    fireEvent.change(box, { target: { value: 'Booster' } });
    fireEvent.blur(box);
    expect(element(await applied(), 'pump1')?.label).toBe('Booster');
  });

  it('Escape drops what was typed', () => {
    const { svg } = mount();
    const box = open(svg);
    fireEvent.change(box, { target: { value: 'Booster' } });
    fireEvent.keyDown(box, { key: 'Escape' });
    fireEvent.blur(box);
    expect(undoBtn()).toBeDisabled();
  });

  it('a box left untouched closes without an edit', () => {
    const { svg } = mount();
    const box = open(svg);
    fireEvent.blur(box);
    expect(screen.getByTestId('scene-canvas').querySelector('input')).toBeNull();
    expect(undoBtn()).toBeDisabled();
  });
});
