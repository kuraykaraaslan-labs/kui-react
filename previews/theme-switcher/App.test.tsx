import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { App } from './App';
import { PRESETS } from './theme';
import { W } from './words';

const w = W.en;
const stage = () => document.querySelector<HTMLElement>('[data-stage]')!;
const primary = () => stage().style.getPropertyValue('--primary');
afterEach(cleanup);

describe('theme switcher', () => {
  it('dresses the samples in the pressed theme, not the tool around them', () => {
    render(<App lang="en" />);
    const before = primary();
    fireEvent.click(screen.getByRole('button', { name: w.names.candy }));
    expect(primary()).not.toBe(before);
    expect(screen.getByRole('button', { name: w.names.candy }).getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('');
  });
  it('takes a brand colour, says when it had to move it, and refuses what is no colour', () => {
    render(<App lang="en" />);
    const field = screen.getByLabelText(w.hex);
    fireEvent.change(field, { target: { value: '#ffff00' } });
    expect(primary()).not.toBe('#ffff00');
    expect(screen.getByText(w.moved('#ffff00', primary()))).toBeTruthy();
    const kept = primary();
    fireEvent.change(field, { target: { value: '#zz' } });
    expect(screen.getByText(w.wrong)).toBeTruthy();
    expect(primary()).toBe(kept);
  });
  it('opens the hard yellow on light ground, also on a dark page', () => {
    document.documentElement.classList.add('dark');
    try { render(<App lang="en" look="brand" />); expect(stage().style.colorScheme).toBe('light'); expect(primary()).not.toBe('#facc15'); } finally { document.documentElement.classList.remove('dark'); }
  });
  it('shows all themes at once and wears the one that is pressed', () => {
    render(<App lang="en" look="compare" />);
    const all = [...document.querySelectorAll<HTMLElement>('[data-theme]')];
    expect(all).toHaveLength(Object.keys(PRESETS).length);
    expect(new Set(all.map((e) => e.style.getPropertyValue('--primary'))).size).toBe(all.length);
    fireEvent.click(within(all[4]).getByRole('button'));
    expect(screen.getByRole('button', { name: w.names[all[4].dataset.theme as keyof typeof PRESETS] }).getAttribute('aria-pressed')).toBe('true');
  });
  it('gives the CSS, turns dark on its own and follows the page event', () => {
    render(<App lang="en" />);
    const light = primary();
    fireEvent.click(screen.getByRole('button', { name: w.dark }));
    expect(primary()).not.toBe(light);
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'code' })); });
    expect(screen.getByLabelText(w.codeLabel).textContent).toContain('--primary');
  });
  it.each(['en', 'tr'] as const)('draws every sample screen (%s)', (lang) => {
    render(<App lang={lang} />);
    for (const name of Object.values(W[lang].screens)) { fireEvent.click(within(screen.getByRole('group', { name: W[lang].screen })).getByRole('button', { name })); expect(stage().textContent!.length).toBeGreaterThan(40); }
  });
});
