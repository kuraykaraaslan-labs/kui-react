// A theme from a few choices: one brand colour, the tone of the greys, corners, room and letters. The answer is a set of the library's own
// tokens for light and for dark. Pure; every pair in PAIRS reads at 4.5:1 or better whatever colour goes in, which theme.test.ts holds.
import { contrastRatio } from '@/modules/ui/ColorPicker/color/contrast';
import { hexToRgba, oklchToRgba, rgbaToHex, rgbaToOklch } from '@/modules/ui/ColorPicker/color/convert';

export const TONES = ['cool', 'plain', 'warm', 'brand'] as const;
export const CORNERS = [0, 4, 8, 14, 22] as const;
export const ROOMS = ['tight', 'normal', 'airy'] as const;
export const LETTERS = ['page', 'serif', 'mono', 'soft'] as const;
export type Mode = 'light' | 'dark';
export type Theme = { brand: string; tone: (typeof TONES)[number]; corner: number; room: (typeof ROOMS)[number]; letters: (typeof LETTERS)[number] };

export const PRESETS = {
  kui: { brand: '#3b82f6', tone: 'cool', corner: 8, room: 'normal', letters: 'page' },
  forest: { brand: '#166534', tone: 'warm', corner: 14, room: 'normal', letters: 'page' },
  press: { brand: '#27272a', tone: 'plain', corner: 0, room: 'airy', letters: 'serif' },
  candy: { brand: '#ec4899', tone: 'brand', corner: 22, room: 'normal', letters: 'soft' },
  terminal: { brand: '#22c55e', tone: 'plain', corner: 0, room: 'tight', letters: 'mono' },
  clay: { brand: '#c2410c', tone: 'warm', corner: 4, room: 'normal', letters: 'serif' },
  sea: { brand: '#0e7490', tone: 'cool', corner: 14, room: 'normal', letters: 'soft' },
  grape: { brand: '#7c3aed', tone: 'brand', corner: 22, room: 'airy', letters: 'page' },
} as const satisfies Record<string, Theme>;
export type PresetName = keyof typeof PRESETS;

type Tokens = Record<string, string>;
/** Text and the ground it stands on, as the library's components pair them. */
export const PAIRS: [text: string, ground: string][] = [
  ['text-primary', 'surface-base'], ['text-primary', 'surface-raised'], ['text-primary', 'surface-overlay'], ['text-primary', 'surface-sunken'],
  ['text-secondary', 'surface-base'], ['text-secondary', 'surface-raised'], ['text-secondary', 'surface-overlay'],
  ...(['primary', 'secondary', 'accent'] as const).flatMap((c): [string, string][] => [[c, 'surface-base'], [c, 'surface-raised'], [`${c}-fg`, c], [`${c}-fg`, `${c}-hover`]]),
  ['primary', 'primary-subtle'], ['secondary', 'secondary-subtle'],
];
const ENOUGH = 4.5;

const color = (l: number, c: number, h: number) => rgbaToHex(oklchToRgba({ l, c, h, a: 1 }));
export const contrast = (a: string, b: string) => contrastRatio(hexToRgba(a)!, hexToRgba(b)!);
export const isColor = (text: string) => /^#[0-9a-f]{6}$/i.test(text);

function family(name: string, l: number, c: number, h: number, mode: Mode, grounds: string[]): Tokens {
  const light = mode === 'light', step = light ? -0.005 : 0.005;
  const subtle = light ? color(0.955, Math.min(c, 0.14) * 0.22, h) : color(0.3, Math.min(c, 0.14) * 0.45, h);
  // On a light page a colour that is too pale to read goes darker, on a dark page the other way, until it reads on every ground.
  let at = l;
  while (at > 0.02 && at < 0.98 && [...grounds, subtle].some((g) => contrast(color(at, c, h), g) < ENOUGH + 0.05)) at += step;
  const main = color(at, c, h);
  const fg = light ? '#ffffff' : color(0.19, Math.min(c, 0.03), h);
  return { [name]: main, [`${name}-hover`]: color(at + step * 12, c, h), [`${name}-active`]: color(at + step * 24, c, h), [`${name}-subtle`]: subtle, [`${name}-fg`]: fg };
}

export function tokensOf(theme: Theme, mode: Mode): Tokens {
  const brand = rgbaToOklch(hexToRgba(isColor(theme.brand) ? theme.brand : PRESETS.kui.brand)!);
  const grey = brand.c < 0.02;
  const [h, c] = { cool: [255, 0.014], plain: [0, 0], warm: [75, 0.014], brand: [brand.h, grey ? 0 : 0.022] }[theme.tone];
  const shade = (l: number, more = 1) => color(l, c * more, h);
  const light = mode === 'light';
  const page: Tokens = light
    ? { 'surface-base': shade(theme.tone === 'plain' ? 1 : 0.992, 0.5), 'surface-raised': shade(0.976, 0.7), 'surface-overlay': shade(0.95), 'surface-sunken': shade(0.915), 'text-primary': shade(0.22, 1.6), 'text-secondary': shade(0.49, 1.6), 'text-disabled': shade(0.7), 'text-inverse': '#ffffff', border: shade(0.905), 'border-strong': shade(0.84) }
    : { 'surface-base': shade(0.19, 1.6), 'surface-raised': shade(0.24, 1.6), 'surface-overlay': shade(0.31, 1.6), 'surface-sunken': shade(0.27, 1.6), 'text-primary': shade(0.96, 0.5), 'text-secondary': shade(0.77), 'text-disabled': shade(0.5), 'text-inverse': shade(0.19), border: shade(0.34, 1.6), 'border-strong': shade(0.44, 1.6) };
  const grounds = [page['surface-base'], page['surface-raised']];
  const start = light ? Math.min(brand.l, 0.72) : Math.max(brand.l, 0.62);
  const next = (turn: number) => (brand.h + turn + 360) % 360;
  const primary = family('primary', start, brand.c, brand.h, mode, grounds);
  return { ...primary, ...family('secondary', light ? 0.55 : 0.72, grey ? 0 : Math.min(brand.c, 0.16), next(45), mode, grounds), ...family('accent', light ? 0.55 : 0.72, grey ? 0.12 : Math.min(brand.c, 0.16), next(-60), mode, grounds), ...page, 'border-focus': primary.primary };
}

export const readings = (tokens: Tokens) => PAIRS.map(([text, ground]) => ({ text, ground, ratio: contrast(tokens[text], tokens[ground]) }));

const ROOM = { tight: '0.215rem', normal: '0.25rem', airy: '0.285rem' };
const LETTER = { page: undefined, serif: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif', mono: 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace', soft: '"Trebuchet MS", "Gill Sans", Candara, sans-serif' };
/** What is not a colour. Without a font the page's own stays. */
export const shapeOf = (theme: Theme): Tokens => ({ corner: `${theme.corner}px`, spacing: ROOM[theme.room], ...(LETTER[theme.letters] ? { letters: LETTER[theme.letters]! } : {}) });

/** The library's own colours for success, warning, error and info. A theme leaves them alone, but samples in the other mode than the page need the right set. */
const STATE: Record<Mode, Tokens> = {
  light: { success: '#22c55e', 'success-subtle': '#f0fdf4', 'success-fg': '#14532d', warning: '#f59e0b', 'warning-subtle': '#fffbeb', 'warning-fg': '#78350f', error: '#ef4444', 'error-subtle': '#fef2f2', 'error-fg': '#7f1d1d', info: '#06b6d4', 'info-subtle': '#ecfeff', 'info-fg': '#164e63' },
  dark: { success: '#4ade80', 'success-subtle': '#052e16', 'success-fg': '#bbf7d0', warning: '#fbbf24', 'warning-subtle': '#451a03', 'warning-fg': '#fef3c7', error: '#f87171', 'error-subtle': '#450a0a', 'error-fg': '#fee2e2', info: '#22d3ee', 'info-subtle': '#083344', 'info-fg': '#cffafe' },
};

/** The theme as a style for any element: everything inside it wears the theme. */
export const styleOf = (theme: Theme, mode: Mode): Record<string, string> => ({
  ...Object.fromEntries(Object.entries({ ...STATE[mode], ...tokensOf(theme, mode), ...shapeOf(theme) }).map(([k, v]) => [`--${k}`, v])),
  colorScheme: mode, background: 'var(--surface-base)', color: 'var(--text-primary)', ...(LETTER[theme.letters] ? { fontFamily: LETTER[theme.letters]! } : {}),
});

/** The theme as CSS for a project that uses the library. */
export function cssOf(theme: Theme): string {
  const block = (name: string, all: Tokens) => `${name} {\n${Object.entries(all).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}`;
  const round = Object.fromEntries(Object.entries({ sm: 0.5, md: 0.75, lg: 1, xl: 1.5, '2xl': 2 }).map(([k, n]) => [`radius-${k}`, `${theme.corner * n}px`]));
  const shape = { ...round, spacing: ROOM[theme.room], ...(LETTER[theme.letters] ? { 'font-sans': LETTER[theme.letters]! } : {}) };
  return `${block('[data-theme="mine"]', { ...tokensOf(theme, 'light'), ...shape })}\n\n${block('.dark [data-theme="mine"], .dark[data-theme="mine"]', tokensOf(theme, 'dark'))}\n`;
}

/** Any colour at all: the rules above keep it readable. `dice` gives numbers from 0 to 1. */
export function surprise(dice: () => number): Theme {
  const pick = <T,>(all: readonly T[]) => all[Math.min(all.length - 1, Math.floor(dice() * all.length))];
  return { brand: color(0.45 + dice() * 0.35, 0.08 + dice() * 0.14, dice() * 360), tone: pick(TONES), corner: pick(CORNERS), room: pick(ROOMS), letters: pick(LETTERS) };
}

export const LOOKS = ['themes', 'brand', 'compare', 'code'] as const;
export type Look = (typeof LOOKS)[number];
export const isLook = (text: string): text is Look => (LOOKS as readonly string[]).includes(text);
