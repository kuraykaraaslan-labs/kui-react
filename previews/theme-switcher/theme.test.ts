import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssOf, PAIRS, PRESETS, readings, styleOf, surprise, TONES, tokensOf, type Theme } from './theme';

const lowest = (theme: Theme) => Math.min(...(['light', 'dark'] as const).flatMap((mode) => readings(tokensOf(theme, mode)).map((r) => r.ratio)));

describe('a theme from one colour', () => {
  it('reads in every preset, light and dark', () => {
    for (const [name, theme] of Object.entries(PRESETS)) expect(lowest(theme), name).toBeGreaterThanOrEqual(4.5);
  });
  it('reads with the hardest colours there are, in every tone of grey', () => {
    for (const brand of ['#ffffff', '#000000', '#ffff00', '#00ffff', '#ff00ff', '#00ff00', '#ff0000', '#0000ff', '#808080', '#fde68a', '#1e1b4b'])
      for (const tone of TONES) expect(lowest({ ...PRESETS.kui, brand, tone }), `${brand} ${tone}`).toBeGreaterThanOrEqual(4.5);
  });
  it('reads with whatever the dice give', () => {
    let seed = 7;
    const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) { const theme = surprise(dice); expect(lowest(theme), JSON.stringify(theme)).toBeGreaterThanOrEqual(4.5); }
  });
  it('keeps a brand colour that reads already', () => {
    expect(tokensOf({ ...PRESETS.kui, brand: '#1d4ed8' }, 'light').primary).toBe('#1d4ed8');
    expect(tokensOf({ ...PRESETS.kui, brand: '#facc15' }, 'light').primary).not.toBe('#facc15');
    expect(tokensOf({ ...PRESETS.kui, brand: 'not a colour' }, 'light')).toEqual(tokensOf(PRESETS.kui, 'light'));
  });
  it('says the same as a style and as CSS, with every token the pairs need', () => {
    const css = cssOf(PRESETS.candy), light = tokensOf(PRESETS.candy, 'light'), dark = tokensOf(PRESETS.candy, 'dark');
    for (const [a, b] of PAIRS) { expect(light[a], a).toMatch(/^#[0-9a-f]{6}$/); expect(dark[b], b).toMatch(/^#[0-9a-f]{6}$/); }
    expect(css).toContain(`--primary: ${light.primary};`);
    expect(css).toContain(`--primary: ${dark.primary};`);
    expect(css).toContain('--radius-lg: 22px;');
    expect(styleOf(PRESETS.candy, 'dark')['--primary']).toBe(dark.primary);
  });
  it('brings the library\'s own state colours for its mode', () => {
    const css = readFileSync('app/globals.css', 'utf8'), at = css.indexOf('\n.dark {');
    for (const [mode, part] of [['light', css.slice(0, at)], ['dark', css.slice(at)]] as const) {
      const style = styleOf(PRESETS.kui, mode);
      for (const name of ['success', 'warning', 'error', 'info'].flatMap((n) => [n, `${n}-subtle`, `${n}-fg`])) expect(style[`--${name}`], `${mode} ${name}`).toBe(part.match(new RegExp(`--${name}:\\s*(#\\w+)`))?.[1]);
    }
  });
});
