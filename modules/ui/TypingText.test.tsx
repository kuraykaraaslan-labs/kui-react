import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { TypingText } from './TypingText';

const motion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener: () => {}, removeEventListener: () => {} }));
const typed = (root: ParentNode) => root.querySelector('[data-part="typed"]')?.textContent;
const tick = (ms: number) => { for (let t = 0; t < ms; t += 10) act(() => { vi.advanceTimersByTime(10); }); };

beforeEach(() => { vi.useFakeTimers(); motion(false); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('TypingText', () => {
  it('renders the first phrase as plain text on the server', () => {
    const html = renderToString(<TypingText as="h1" before="I build " words={['shops', 'games']} />);
    expect(html).toContain('shops');
    expect(html).not.toContain('games');
    expect(html).not.toContain('aria-hidden');
  });

  it('holds, erases, then types the next phrase, and comes round again', () => {
    const { container } = render(<TypingText words={['ab', 'cd']} holdMs={100} typeMs={10} eraseMs={10} />);
    expect(typed(container)).toBe('ab');
    tick(100);
    expect(typed(container)).toBe('a');
    tick(10 + 300 + 20);
    expect(typed(container)).toBe('cd');
    tick(100 + 10 + 300 + 20);
    expect(typed(container)).toBe('ab');
  });

  it('keeps one steady phrase for screen readers while it types', () => {
    const { container } = render(<TypingText before="I build " words={['shops', 'games']} holdMs={50} eraseMs={10} />);
    tick(80);
    expect(container.querySelector('.sr-only')).toHaveTextContent('shops');
    expect(container.querySelector('[data-part="typed"]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps room for every phrase without putting it in the text', () => {
    const { container } = render(<TypingText before="I build " words={['shops', 'games']} after="." />);
    expect([...container.querySelectorAll('[data-line]')].map((n) => n.getAttribute('data-line'))).toEqual(['I build shops.', 'I build games.']);
    expect(container.textContent).not.toContain('games');
  });

  it('stands still for reduced motion and for one phrase', () => {
    motion(true);
    const { container } = render(<TypingText words={['ab', 'cd']} holdMs={10} />);
    tick(500);
    expect(container.textContent).toBe('ab');
    motion(false);
    expect(render(<TypingText words={['only']} />).container.textContent).toBe('only');
  });

  it('waits while pointed at or paused, and stops at the last phrase without loop', () => {
    const { container, rerender } = render(<TypingText words={['ab', 'cd']} holdMs={50} typeMs={10} eraseMs={10} loop={false} />);
    fireEvent.mouseEnter(container.firstElementChild!);
    tick(300);
    expect(typed(container)).toBe('ab');
    fireEvent.mouseLeave(container.firstElementChild!);
    rerender(<TypingText words={['ab', 'cd']} holdMs={50} typeMs={10} eraseMs={10} loop={false} paused />);
    tick(300);
    expect(typed(container)).toBe('ab');
    rerender(<TypingText words={['ab', 'cd']} holdMs={50} typeMs={10} eraseMs={10} loop={false} />);
    tick(2000);
    expect(typed(container)).toBe('cd');
  });

  it('takes a letter outside the basic plane as one', () => {
    const { container } = render(<TypingText words={['a🚀', 'b']} holdMs={50} />);
    tick(50);
    expect(typed(container)).toBe('a');
  });
});
