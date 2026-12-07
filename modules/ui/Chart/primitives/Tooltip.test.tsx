import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChartTooltip } from './Tooltip';

const data = [{ seriesId: 'a', seriesName: 'Energy', color: '#f00', y: 1, valueLabel: '1.257.980.230,00 kWh' }];

/** The tooltip as drawn when it measures `w` px wide. */
function tipAt(x: number, w: number, containerWidth = 600) {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(w);
  render(<ChartTooltip label="13:00" data={data as never} x={x} y={50} containerWidth={containerWidth} visible />);
  return screen.getByRole('tooltip');
}

describe('ChartTooltip stays inside its chart (a wide one near the edge gave the card a scrollbar)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sits right of the anchor when it fits', () => {
    expect(tipAt(100, 200).style.left).toBe('112px');
  });

  it('goes left of the anchor when its measured width does not fit on the right', () => {
    // the old fixed guess (flip only within 160px of the edge) kept this one on the right and past the edge
    expect(tipAt(400, 250).style.left).toBe(`${400 - 12 - 250}px`);
  });

  it('never passes either edge, even when it fits on neither side', () => {
    const left = parseFloat(tipAt(150, 260, 300).style.left);
    expect(left).toBeGreaterThanOrEqual(4);
    expect(left + 260).toBeLessThanOrEqual(296);
  });

  it('keeps a long value on one line', () => {
    tipAt(100, 200);
    expect(screen.getByText('1.257.980.230,00 kWh').className).toContain('whitespace-nowrap');
  });
});
