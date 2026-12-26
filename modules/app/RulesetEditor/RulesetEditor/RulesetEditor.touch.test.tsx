import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { RulesetEditor } from './index';
import type { RuleEdge, RuleNode } from '../types';

/**
 * A finger the canvas never saw lift must not stay down (NB e2e add.11, edge-undo, 2026-12-26): an input port stops its pointerup
 * while wiring, so the canvas's own release handler did not run, the finger stayed in its list, and every later touch read as the
 * second finger of a pinch: no long-press menu, no tap.
 */
afterEach(() => { cleanup(); vi.useRealTimers(); });

const node = (nodeId: string, type: string, label: string, x: number, y: number): RuleNode => ({ nodeId, type, label, x, y });
const edge = (edgeId: string, from: string, port: string, to: string): RuleEdge => ({ edgeId, sourceNodeId: from, sourcePort: port, targetNodeId: to, targetPort: 'in' });
const NODES = [node('n1', 'TRIGGER', 'Source', 0, 0), node('n2', 'FILTER', 'Gate', 300, 0), node('n3', 'ACTION', 'Sink', 600, 0)];
const EDGES = [edge('e1', 'n1', 'out', 'n2')];

const touch = (id: number, primary = true) => ({ button: 0, pointerId: id, pointerType: 'touch', isPrimary: primary, clientX: 100, clientY: 100 });

describe('RulesetEditor: a touch the canvas did not see end', () => {
  it('a release an input port stopped forgets the finger: the next long press on a wire opens its menu', () => {
    vi.useFakeTimers();
    const { container } = render(<RulesetEditor initialNodes={NODES} initialEdges={EDGES} chainName="Chain" />);
    const port = container.querySelector('[data-in-node="n3"]')!;
    fireEvent.pointerDown(port, touch(1));
    fireEvent.pointerUp(port, touch(1));
    // the long press of that finger went with it: no menu pops up after the release
    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.queryByRole('menu')).toBeNull();

    const wire = container.querySelector('[data-edge-id="e1"]')!;
    fireEvent.pointerDown(wire, touch(2));
    act(() => { vi.advanceTimersByTime(600); });
    expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Add a block in between…' })).toBeInTheDocument();
  });

  it('a first finger down clears what an end released outside the canvas left behind', () => {
    vi.useFakeTimers();
    const { container } = render(<RulesetEditor initialNodes={NODES} initialEdges={EDGES} chainName="Chain" />);
    const canvas = screen.getByLabelText('Rule chain canvas');
    // a finger that went down on the canvas and lifted somewhere the canvas never heard of
    fireEvent.pointerDown(canvas, touch(1));
    const wire = container.querySelector('[data-edge-id="e1"]')!;
    fireEvent.pointerDown(wire, touch(2, true));
    act(() => { vi.advanceTimersByTime(600); });
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });
});

describe('RulesetEditor: a finger drag from the palette', () => {
  const at = (id: number, x: number, y: number) => ({ button: 0, pointerId: id, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y });
  const blocks = (c: HTMLElement) => c.querySelectorAll('[data-node-id][role="button"]').length;

  it('a finger held still on an item lifts it: it then follows the finger downwards too and drops on the canvas (NB e2e add.04)', () => {
    vi.useFakeTimers();
    const { container } = render(<RulesetEditor initialNodes={NODES} initialEdges={EDGES} chainName="Chain" />);
    const before = blocks(container);
    const item = screen.getByRole('button', { name: 'Add Filter node' });
    fireEvent.pointerDown(item, at(1, 50, 50));
    act(() => { vi.advanceTimersByTime(260); });
    fireEvent.pointerMove(item, at(1, 55, 120));
    fireEvent.pointerUp(item, at(1, 0, 0));
    expect(blocks(container)).toBe(before + 1);
  });

  it('a move along the list before the hold is a scroll: nothing is dropped', () => {
    vi.useFakeTimers();
    const { container } = render(<RulesetEditor initialNodes={NODES} initialEdges={EDGES} chainName="Chain" />);
    const before = blocks(container);
    const item = screen.getByRole('button', { name: 'Add Filter node' });
    fireEvent.pointerDown(item, at(1, 50, 50));
    fireEvent.pointerMove(item, at(1, 52, 90));
    act(() => { vi.advanceTimersByTime(300); });
    fireEvent.pointerMove(item, at(1, 52, 130));
    fireEvent.pointerUp(item, at(1, 0, 0));
    expect(blocks(container)).toBe(before);
  });
});

describe('RulesetEditor: the palette sheet of a narrow screen', () => {
  const media = (narrow: boolean) => {
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: narrow, media: q, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  };
  afterEach(() => { delete (window as { matchMedia?: unknown }).matchMedia; });

  it('a closed sheet is inert (no focus, no press), an open one is not (NB e2e: a closed sheet scrolled into view)', () => {
    media(true);
    render(<RulesetEditor initialNodes={NODES} initialEdges={EDGES} chainName="Chain" />);
    const palette = screen.getByLabelText('Node palette');
    expect(palette).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Add a node' }));
    expect(palette).not.toHaveAttribute('inert');
  });

  it('a wide screen\'s palette is never inert', () => {
    media(false);
    render(<RulesetEditor initialNodes={NODES} initialEdges={EDGES} chainName="Chain" />);
    expect(screen.getByLabelText('Node palette')).not.toHaveAttribute('inert');
  });
});
