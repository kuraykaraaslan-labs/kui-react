import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WorldMap } from './index';
import { normaliseValues, regionName, scalePosition, scaleValue, sequentialFill, valueClasses, valueLevel, valuesMax, valuesTotal } from './model';
import geometry from './world-map.json';

describe('WorldMap model', () => {
  it('values: keys trimmed and lower-cased, repeats add up, totals include unknown keys, max only countries', () => {
    const v = normaliseValues({ TR: 10, ' tr': 5, de: 3, '': 2, x: Number.NaN });
    expect(v).toEqual({ tr: 15, de: 3, '': 2 });
    expect(valuesTotal(v)).toBe(20);
    expect(valuesMax(v)).toBe(15);
  });

  it('scales: linear, square root and log positions invert', () => {
    expect(scalePosition(25, 100, 'linear')).toBe(0.25);
    expect(scalePosition(25, 100, 'sqrt')).toBe(0.5);
    expect(scalePosition(0, 100)).toBe(0);
    for (const s of ['linear', 'sqrt', 'log'] as const) expect(scaleValue(scalePosition(40, 100, s), 100, s)).toBeCloseTo(40);
  });

  it('levels: 0 without data, 1..steps otherwise, the max in the top class', () => {
    expect(valueLevel(0, 100)).toBe(0);
    expect(valueLevel(undefined, 100)).toBe(0);
    expect(valueLevel(100, 100)).toBe(5);
    expect(valueLevel(1, 100)).toBe(1);
    expect(valueLevel(4, 100)).toBe(1); // sqrt(0.04) = 0.2: still the first class
    expect(valueLevel(5, 100)).toBe(2);
    expect(valueClasses(100).map((c) => Math.round(c.to))).toEqual([4, 16, 36, 64, 100]);
    expect(valueClasses(0)).toEqual([]);
  });

  it('fills: neutral without data, the colour mixed into the surface below the top class', () => {
    expect(sequentialFill(0)).toBe('var(--border)');
    expect(sequentialFill(1)).toBe('color-mix(in oklab, var(--chart-1) 25%, var(--surface-raised))');
    expect(sequentialFill(5)).toBe('var(--chart-1)');
  });

  it('names come from Intl in the reader\'s language', () => {
    expect(regionName('de', 'en-US')).toBe('Germany');
    expect(regionName('tr', 'de-DE')).toBe('Türkei');
    expect(regionName('', 'en')).toBe('');
  });

  it('the geometry has the big countries as shapes and the small ones as dots', () => {
    const keys = new Set(geometry.shapes.map((s) => s[0]));
    for (const k of ['tr', 'de', 'us', 'gb', 'nl', 'br', 'ru']) expect(keys.has(k)).toBe(true);
    expect(geometry.dots.some((d) => d[0] === 'sg')).toBe(true);
    expect(geometry.shapes.some((s) => s[0] === 'aq')).toBe(false);
  });
});

describe('WorldMap', () => {
  const values = { tr: 120, de: 40, us: 30, sg: 10 };

  it('countries with data are focusable with a spoken label; the others are hidden', () => {
    const { container } = render(<WorldMap values={values} locale="en-US" label="Visitors by country" valueLabel="Visitors" />);
    expect(screen.getByRole('group', { name: 'Visitors by country' })).toBeTruthy();
    const tr = screen.getByRole('img', { name: /^(Türkiye|Turkey): 120 visitors, 60%$/ });
    expect(tr.getAttribute('tabindex')).toBe('0');
    expect(container.querySelector('[data-country="fr"]')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[data-country="fr"]')?.getAttribute('fill')).toBe('var(--border)');
    expect(tr.getAttribute('fill')).toBe('var(--chart-1)');
    // Singapore is a dot (circle).
    expect(container.querySelector('circle[data-country="sg"]')).toBeTruthy();
  });

  it('hover and focus show the tooltip with the name, value and share', () => {
    const { container } = render(<WorldMap values={values} locale="en-US" valueLabel="Visitors" />);
    fireEvent.mouseMove(container.querySelector('[data-country="de"]')!, { clientX: 10, clientY: 10 });
    const tip = screen.getByRole('tooltip');
    expect(tip.textContent).toContain('Germany');
    expect(tip.textContent).toContain('40');
    expect(tip.textContent).toContain('20%');
    fireEvent.mouseLeave(container.querySelector('[data-country="de"]')!);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.mouseMove(container.querySelector('[data-country="fr"]')!, { clientX: 10, clientY: 10 });
    expect(screen.getByRole('tooltip').textContent).toContain('No data');
    fireEvent.focus(screen.getByRole('img', { name: /United States/ }));
    expect(screen.getByRole('tooltip').textContent).toContain('United States');
  });

  it('click and keyboard pick a country; the selected one is pressed', () => {
    const pick = vi.fn();
    render(<WorldMap values={values} locale="en-US" onCountryClick={pick} selected="tr" />);
    const tr = screen.getByRole('button', { name: /Türkiye|Turkey/ });
    expect(tr.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Germany/ }));
    fireEvent.keyDown(screen.getByRole('button', { name: /United States/ }), { key: 'Enter' });
    expect(pick.mock.calls.map((c) => c[0])).toEqual(['de', 'us']);
  });

  it('legend, fallback table and translated words', () => {
    render(<WorldMap values={values} locale="de-DE" label="Besucher" valueLabel="Besucher" messages={{ noData: 'Keine Daten', share: 'Anteil', country: 'Land' }} />);
    expect(screen.getAllByText('Keine Daten').length).toBeGreaterThan(0);
    const table = screen.getByRole('table');
    expect(table.textContent).toMatch(/Türkei|Türkiye/);
    expect(table.textContent).toContain('Anteil');
  });

  it('no data at all: every country neutral, no legend classes and no table', () => {
    const { container } = render(<WorldMap values={{}} label="Empty" />);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
    expect(screen.queryByRole('table')).toBeNull();
  });
});
