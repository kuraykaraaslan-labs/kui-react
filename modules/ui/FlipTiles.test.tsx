import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { faCode, faKey } from '@fortawesome/free-solid-svg-icons';
import { FlipTiles } from './FlipTiles';

const ITEMS = [
  { icon: faCode, title: 'Clean code', text: 'Readable first.' },
  { icon: faKey, title: 'Security', tone: 'accent' as const },
];
let enter: (() => void) | undefined;
const motion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }));

beforeEach(() => {
  vi.useFakeTimers();
  motion(false);
  enter = undefined;
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void) { enter = () => cb([{ isIntersecting: true }]); }
    observe() {} disconnect() {}
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const turned = () => screen.getAllByRole('listitem').map((t) => t.hasAttribute('data-turned'));
const touch = (el: Element) => {
  const e = new Event('pointerup', { bubbles: true });
  Object.defineProperty(e, 'pointerType', { value: 'touch' });
  fireEvent(el, e);
};

describe('FlipTiles', () => {
  it('has the words as text and the icon side as decoration', () => {
    render(<FlipTiles items={ITEMS} size="card" />);
    const [first] = screen.getAllByRole('listitem');
    expect(first).toHaveAttribute('tabindex', '0');
    expect(first.querySelector('strong')!.closest('[aria-hidden="true"]')).toBeNull();
    expect(screen.getByText('Readable first.')).toBeInTheDocument();
    expect(first.querySelector('span')!.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('a tap turns one tile, a second tap or another tile turns it back; a mouse click does nothing', () => {
    render(<FlipTiles items={ITEMS} />);
    const [a, b] = screen.getAllByRole('listitem');
    touch(a); expect(turned()).toEqual([true, false]);
    touch(b); expect(turned()).toEqual([false, true]);
    touch(b); expect(turned()).toEqual([false, false]);
    fireEvent.click(a); expect(turned()).toEqual([false, false]);
  });

  it('turns each tile once, in order, when it comes into view', () => {
    render(<FlipTiles items={ITEMS} />);
    act(() => enter!());
    act(() => { vi.advanceTimersByTime(250); });
    expect(turned()).toEqual([true, false]);
    act(() => { vi.advanceTimersByTime(110); });
    expect(turned()).toEqual([true, true]);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(turned()).toEqual([false, false]);
  });

  it('does not introduce itself with reduced motion or introduce={false}', () => {
    motion(true);
    render(<FlipTiles items={ITEMS} />);
    expect(enter).toBeUndefined();
    motion(false);
    render(<FlipTiles items={ITEMS} introduce={false} />);
    expect(enter).toBeUndefined();
  });
});
