// An element's name and number: they take the symbol's clicks (`clickArea`, default `element`), and they have sizes of their own
// (`labelSize`, `valueSize`, scene units). Both are optional: a scene that sets neither draws exactly as before.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ScadaSceneView } from '../views/ScadaSceneView';
import { LABEL_SIZE, labelSizeOf, sceneModel, type SceneSettings } from '../views/scada-scene-logic';
import { SCADA_SCENE } from '../templates/scada-scene';
import { validate } from '../settings/engine';
import { ASSEMBLY_FORMAT, captureAssembly, cleanAssembly, setElementProps, type Rec } from '../views/scene-edit-logic';
import { ASSEMBLY_VERSION } from '../views/scene-edit-assembly';
import type { SvgNode } from '../views/svg-node';
import type { ElementActions, ElementGesture } from '../kind';
import { SceneInspector } from '../views/SceneInspector';
import { Harness, newProbe } from './scene-panel-harness';
import { smallScene } from './scene-edit-fixture';

afterEach(() => { vi.useRealTimers(); });

const base = {
  width: 400, height: 200, scale: 0.7, fit: 'canvas' as const,
  elements: [
    { id: 'tv', symbol: 'home.tv', x: 80, y: 100, label: 'Living room TV' },
    { id: 'router', symbol: 'home.router', x: 220, y: 100, label: 'Router' },
  ],
};
const data = { points: { shape: 'table' as const, rows: [{ id: 'tv', value: 42 }] } };
const withTv = (own: Record<string, unknown>): SceneSettings => ({ ...base, elements: [{ ...base.elements[0], ...own }, base.elements[1]] });

function host(map: Record<string, ElementGesture[]>) {
  const runs: string[] = [];
  const actions: ElementActions = { has: (g, id) => (map[id] ?? []).includes(g), run: (g, id) => { runs.push(`${g}:${id}`); } };
  return { actions, runs };
}
const texts = (nodes: SvgNode[]): SvgNode[] => nodes.flatMap((n) => (n.t === 'text' ? [n] : texts(n.c ?? [])));
const textOf = (s: SceneSettings, words: string) => texts(sceneModel(s, data).nodes).find((n) => n.s === words) as SvgNode & { a: Record<string, unknown> };

describe('the name and the number take the symbol\'s clicks', () => {
  it('runs the symbol\'s click from its name and from its number', () => {
    const { actions, runs } = host({ tv: ['click'] });
    const { container } = render(<ScadaSceneView settings={base} format={{}} data={data} title="Plant" elementActions={actions} />);
    const areas = [...container.querySelectorAll('[data-label-of="tv"]')];
    expect(areas).toHaveLength(2);
    for (const a of areas) fireEvent.click(a);
    expect(runs).toEqual(['click:tv', 'click:tv']);
  });

  it('answers a double click and a right click from a label as from the symbol', () => {
    vi.useFakeTimers();
    const { actions, runs } = host({ tv: ['click', 'doubleClick', 'contextMenu'] });
    const { container } = render(<ScadaSceneView settings={base} format={{}} data={data} title="Plant" elementActions={actions} />);
    const name = container.querySelector('[data-label-of="tv"]')!;
    fireEvent.click(name); fireEvent.click(name); fireEvent.doubleClick(name);
    act(() => { vi.advanceTimersByTime(400); });
    fireEvent.contextMenu(name);
    expect(runs).toEqual(['doubleClick:tv', 'contextMenu:tv']);
  });

  it('keeps one focusable, named button per symbol: the label areas are hidden from assistive tech and not in the tab order', () => {
    const { actions } = host({ tv: ['click'] });
    const { container } = render(<ScadaSceneView settings={base} format={{}} data={data} title="Plant" elementActions={actions} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Living room TV']);
    for (const a of container.querySelectorAll('[data-label-of]')) {
      expect(a).toHaveAttribute('aria-hidden', 'true');
      expect(a).not.toHaveAttribute('tabindex');
      expect(a).not.toHaveAttribute('role');
    }
    // under the symbols' own areas, so a symbol always wins over a neighbour's label
    const all = [...container.querySelectorAll('rect[data-label-of], rect[data-element]')];
    expect(all.findIndex((r) => r.hasAttribute('data-element'))).toBeGreaterThan(all.findLastIndex((r) => r.hasAttribute('data-label-of')));
  });

  it('runs nothing from the labels of a locked-out symbol', () => {
    const { actions, runs } = host({ tv: ['click'] });
    const locked = { points: { shape: 'table' as const, rows: [{ id: 'tv', value: 42, mode: 'lockout' }] } };
    const { container } = render(<ScadaSceneView settings={base} format={{}} data={locked} title="Plant" elementActions={actions} />);
    const name = container.querySelector('[data-label-of="tv"]')!;
    expect(name).toHaveClass('cursor-not-allowed');
    fireEvent.click(name);
    expect(runs).toEqual([]);
  });

  it('leaves the labels out with clickArea "symbol", and gives a symbol without an action no label area', () => {
    const { actions, runs } = host({ tv: ['click'] });
    const { container } = render(<ScadaSceneView settings={withTv({ clickArea: 'symbol' })} format={{}} data={data} title="Plant" elementActions={actions} />);
    expect(container.querySelectorAll('[data-label-of]')).toHaveLength(0);
    expect(container.querySelectorAll('[data-element="tv"]')).toHaveLength(1);
    expect(runs).toEqual([]);
    const other = render(<ScadaSceneView settings={base} format={{}} data={data} title="Plant" elementActions={host({ tv: ['click'] }).actions} />);
    expect(other.container.querySelectorAll('[data-label-of="router"]')).toHaveLength(0);
  });

  it('puts each label\'s area over its letters', () => {
    const g = sceneModel(base, data);
    const tv = g.hits.find((h) => h.id === 'tv')!;
    const name = textOf(base, 'Living room TV');
    const nameArea = tv.labels![0]!;
    expect(nameArea.y).toBe(Number(name.a.y) - LABEL_SIZE);
    expect(nameArea.x + nameArea.w / 2).toBeCloseTo(Number(name.a.x), 1);
  });
});

describe('the name and number sizes', () => {
  it('draws the number at valueSize and the name at labelSize, the number under the name', () => {
    const s = withTv({ valueSize: 30, labelSize: 10 });
    const name = textOf(s, 'Living room TV'); const value = textOf(s, '42');
    expect(name.a['font-size']).toBe(10);
    expect(value.a['font-size']).toBe(30);
    // the name's line is 10 + 2 units; the number's baseline sits 30 units under its top
    expect(Number(value.a.y) - Number(name.a.y)).toBe(2 + 30);
    // the frame holds the larger number
    const tall = sceneModel({ ...s, fit: 'content' }, data); const plain = sceneModel({ ...base, fit: 'content' }, data);
    expect(tall.height).toBeGreaterThan(plain.height);
  });

  it('keeps a size within 8 and 48 and reads anything else as the default', () => {
    expect([labelSizeOf(2), labelSizeOf(99), labelSizeOf(20), labelSizeOf(null), labelSizeOf('30'), labelSizeOf(Number.NaN)]).toEqual([8, 48, 20, 14, 14, 14]);
    expect(textOf(withTv({ valueSize: 500 }), '42').a['font-size']).toBe(48);
  });

  it('sizes a number beside the symbol too, centred on it', () => {
    const value = textOf(withTv({ valuePos: 'r', valueSize: 28 }), '42');
    const plain = textOf(withTv({ valuePos: 'r' }), '42');
    expect(value.a['font-size']).toBe(28);
    expect(Number(value.a.y) - Number(plain.a.y)).toBe(5);
  });

  it('draws a scene that sets neither field exactly as before (sizes 14, the old offsets)', () => {
    const g = sceneModel(base, data);
    const name = textOf(base, 'Living room TV'); const value = textOf(base, '42');
    const tv = g.hits.find((h) => h.id === 'tv')!;
    expect([name.a['font-size'], value.a['font-size']]).toEqual([14, 14]);
    expect(Number(name.a.y)).toBeCloseTo(tv.y + tv.h + 14, 2);
    expect(Number(value.a.y)).toBeCloseTo(tv.y + tv.h + 30, 2);
    // the explicit defaults draw the same picture as no fields at all
    expect(sceneModel(withTv({ labelSize: 14, valueSize: 14, clickArea: 'element' }), data).nodes).toEqual(g.nodes);
    expect(sceneModel(withTv({ labelSize: null, valueSize: null }), data).viewBox).toBe(g.viewBox);
  });
});

describe('the scene schema', () => {
  const check = (own: Record<string, unknown>) => ({ ok: validate(SCADA_SCENE, { elements: [{ id: 'a', symbol: 'home.tv', ...own }] } as never).issues.length === 0 });
  it('accepts the sizes within bounds, an empty size and both click areas', () => {
    for (const own of [{ labelSize: 8 }, { valueSize: 48 }, { valueSize: null }, { clickArea: 'symbol' }, { clickArea: 'element' }, {}]) expect(check(own).ok, JSON.stringify(own)).toBe(true);
  });
  it('refuses a size out of bounds and an unknown click area', () => {
    for (const own of [{ labelSize: 4 }, { valueSize: 49 }, { clickArea: 'label' }]) expect(check(own).ok, JSON.stringify(own)).toBe(false);
  });
  it('lets the editor write the fields only within bounds', () => {
    const s = smallScene();
    expect(setElementProps(s, 'tank1', { valueSize: 32, labelSize: null, clickArea: 'symbol' }).refused).toBeUndefined();
    expect(setElementProps(s, 'tank1', { valueSize: 60 }).refused).toMatch(/valueSize/);
    expect(setElementProps(s, 'tank1', { clickArea: 'name' }).refused).toMatch(/clickArea/);
  });
  it('carries the fields through a copied piece (export and import) and refuses wrong values', () => {
    const s = { ...smallScene(), elements: [{ id: 'tank1', symbol: 'home.tv', x: 100, y: 200, valueSize: 32, labelSize: 10, clickArea: 'symbol' }] };
    const piece = captureAssembly(s, ['tank1'])!;
    const back = cleanAssembly(JSON.parse(JSON.stringify(piece)));
    expect(back.ok && back.assembly.elements[0]).toMatchObject({ valueSize: 32, labelSize: 10, clickArea: 'symbol' });
    const bad = (own: Rec) => cleanAssembly({ format: ASSEMBLY_FORMAT, version: ASSEMBLY_VERSION, anchor: 'center', elements: [{ id: 'a', symbol: 'home.tv', ...own }], shapes: [], links: [] }).ok;
    expect([bad({ valueSize: 2 }), bad({ labelSize: '20' }), bad({ clickArea: 'x' }), bad({ valueSize: null })]).toEqual([false, false, false, true]);
  });
});

describe('the properties panel', () => {
  const ctl = (label: string): HTMLElement => screen.getAllByLabelText(label).find((e) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.tagName))!;
  it('shows the name size, the number size and the click area under "Name and number" and writes them to the symbol', () => {
    const probe = newProbe();
    render(<Harness initial={smallScene()} selection={{ elements: ['tank1'] }} probe={probe}>{(ctx) => <SceneInspector ctx={ctx} />}</Harness>);
    expect(ctl('Name size')).toBeInTheDocument();
    fireEvent.change(ctl('Number size'), { target: { value: '30' } });
    fireEvent.blur(ctl('Number size'));
    fireEvent.change(ctl('Click area'), { target: { value: 'symbol' } });
    const tank = (probe.current!.ctx.settings.elements as Rec[]).find((e) => e.id === 'tank1')!;
    expect(tank).toMatchObject({ valueSize: 30, clickArea: 'symbol' });
  });
  it('shows the number size only for a symbol that prints a number', () => {
    const probe = newProbe();
    render(<Harness initial={smallScene()} selection={{ elements: ['pump1'] }} probe={probe}>{(ctx) => <SceneInspector ctx={ctx} />}</Harness>);
    expect(screen.queryAllByLabelText('Number size')).toHaveLength(0);
    expect(ctl('Name size')).toBeInTheDocument();
  });
});
