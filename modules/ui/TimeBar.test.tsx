// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatMinutes, TimeBar, timeAt, TimeCurve, useTimeBar } from './TimeBar';

const PACES = [{ label: 'Slow', rate: 10 }, { label: 'Fast', rate: 60 }];
let reduced = false;

beforeEach(() => {
  reduced = false;
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function Day({ autoPlay = false, start = 480 }: { autoPlay?: boolean; start?: number }) {
  const time = useTimeBar({ start, paces: PACES, autoPlay });
  return <TimeBar {...time.bar} values={[0, 10, 40, 20]} valueEvery={360} formatValue={(v) => `${v} people`} />;
}
const slider = () => screen.getByRole('slider', { name: 'Time' }) as HTMLInputElement;
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('timeAt', () => {
  const clock = { value: 480, since: 1000, rate: 2, from: 300, to: 1440 };
  it('stands, moves and begins again', () => {
    expect(timeAt({ ...clock, rate: 0 }, 9000)).toBe(480);
    expect(timeAt(clock, 6000)).toBe(490);
    expect(timeAt(clock, 0)).toBe(480);
    expect(timeAt({ ...clock, value: 1439 }, 2000)).toBe(301);
  });
  it('answers for a span of nothing', () => expect(timeAt({ ...clock, from: 5, to: 5 }, 2000)).toBe(5));
});

it('formats minutes as a clock', () => {
  expect(formatMinutes(485.9)).toBe('08:05');
  expect(formatMinutes(1440)).toBe('00:00');
});

describe('TimeBar', () => {
  it('stands until it is played, and stands again when paused', () => {
    render(<Day />);
    pass(2000);
    expect(slider().value).toBe('480');
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    pass(1000);
    expect(slider().value).toBe('490');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    pass(2000);
    expect(slider().value).toBe('490');
  });

  it('plays by itself when asked, but not for a visitor who wants less motion', () => {
    const { unmount } = render(<Day autoPlay />);
    pass(100);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    unmount();
    reduced = true;
    render(<Day autoPlay />);
    pass(100);
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('keeps its place when the pace changes, and does not start by it', () => {
    render(<Day />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Pace' }), { target: { value: '1' } });
    pass(1000);
    expect(slider().value).toBe('480');
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    pass(1000);
    expect(slider().value).toBe('540');
  });

  it('is moved by the slider and says the time and the value there', () => {
    render(<Day />);
    fireEvent.change(slider(), { target: { value: '725' } });
    expect(slider().getAttribute('aria-valuetext')).toBe('12:05, 40 people');
  });

  it('has no pace menu without a choice, and is still when disabled', () => {
    const onPlayingChange = vi.fn();
    render(<TimeBar value={60} onChange={() => {}} playing={false} onPlayingChange={onPlayingChange} disabled messages={{ play: 'Oynat', time: 'Saat' }} data-testid="bar" />);
    expect(screen.queryByRole('combobox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Oynat' }));
    expect(onPlayingChange).not.toHaveBeenCalled();
    expect((screen.getByRole('slider', { name: 'Saat' }) as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByTestId('bar').getAttribute('role')).toBe('group');
  });
});

describe('TimeCurve', () => {
  const draw = (values?: number[]) => render(<TimeCurve value={300} onChange={() => {}} from={300} to={1440} values={values} />).container;
  it('labels only the times inside the bar, and runs left to right', () => {
    const at = draw([1, 2]);
    expect(at.firstElementChild?.getAttribute('dir')).toBe('ltr');
    expect([...at.querySelectorAll('span')].map((s) => s.textContent)).toEqual(['06:00', '09:00', '12:00', '15:00', '18:00', '21:00']);
  });
  it('draws without values and with nothing but zeros', () => {
    for (const values of [undefined, [], [0, 0], [5]]) {
      expect(draw(values).querySelector('path')?.getAttribute('d')).not.toMatch(/NaN|Infinity/);
      cleanup();
    }
  });
  it('shows the time and the value under the pointer', () => {
    const at = draw([7, 7]), track = at.querySelector('.h-9') as HTMLElement;
    track.getBoundingClientRect = () => ({ left: 0, width: 114 }) as DOMRect;
    fireEvent(track, new MouseEvent('pointermove', { bubbles: true, clientX: 30 }));
    expect(at.textContent).toContain('10:00 · 7');
  });
});
