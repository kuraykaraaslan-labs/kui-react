// Pure maths of WorldMap: the colour classes of a sequential (one-hue) choropleth, shares and country names.
// Kept free of React so a server-rendered port (PHP, EJS) can mirror it line by line.

/** How values spread over the classes. `sqrt` (default) keeps one big country from flattening the rest. */
export type WorldMapScale = 'linear' | 'sqrt' | 'log';

export type WorldMapClass = {
  /** 1-based class; 0 is "no data". */
  level: number;
  /** Lowest value in the class (exclusive, except class 1 which starts above 0). */
  from: number;
  /** Highest value in the class (inclusive). */
  to: number;
};

/** The number of colour classes by default (five is what a reader can still tell apart). */
export const WORLD_MAP_STEPS = 5;

/** Where `v` sits between 0 and `max` on the scale (0..1). */
export function scalePosition(v: number, max: number, scale: WorldMapScale = 'sqrt'): number {
  if (!(v > 0) || !(max > 0)) return 0;
  const f = Math.min(1, v / max);
  if (scale === 'linear') return f;
  if (scale === 'log') return max <= 1 ? f : Math.log1p(Math.min(v, max)) / Math.log1p(max);
  return Math.sqrt(f);
}

/** The inverse of `scalePosition`: the value at position `t` (0..1). */
export function scaleValue(t: number, max: number, scale: WorldMapScale = 'sqrt'): number {
  const c = Math.max(0, Math.min(1, t));
  if (scale === 'linear') return c * max;
  if (scale === 'log') return max <= 1 ? c * max : Math.expm1(c * Math.log1p(max));
  return c * c * max;
}

/** The class (1..steps) of a value; 0 for zero, negative or missing values. */
export function valueLevel(v: number | undefined, max: number, steps = WORLD_MAP_STEPS, scale: WorldMapScale = 'sqrt'): number {
  if (typeof v !== 'number' || !(v > 0) || !(max > 0)) return 0;
  return Math.max(1, Math.min(steps, Math.ceil(scalePosition(v, max, scale) * steps - 1e-9)));
}

/** The classes with their value bounds, for the legend. */
export function valueClasses(max: number, steps = WORLD_MAP_STEPS, scale: WorldMapScale = 'sqrt'): WorldMapClass[] {
  if (!(max > 0)) return [];
  return Array.from({ length: steps }, (_, i) => ({
    level: i + 1,
    from: scaleValue(i / steps, max, scale),
    to: scaleValue((i + 1) / steps, max, scale),
  }));
}

/**
 * The fill of a class: `color` mixed into the surface, from 25 % (class 1) to 100 % (the top class), so the ramp is one
 * hue from light to dark on a light surface and from dim to bright on a dark one. Class 0 (no data) is `noData`.
 */
export function sequentialFill(level: number, steps = WORLD_MAP_STEPS, color = 'var(--chart-1)', surface = 'var(--surface-raised)', noData = 'var(--border)'): string {
  if (level <= 0) return noData;
  const pct = steps <= 1 ? 100 : Math.round(25 + (75 * (Math.min(level, steps) - 1)) / (steps - 1));
  return pct >= 100 ? color : `color-mix(in oklab, ${color} ${pct}%, ${surface})`;
}

/** The sum of the positive values (the base of every share). */
export function valuesTotal(values: Record<string, number>): number {
  let t = 0;
  for (const v of Object.values(values)) if (typeof v === 'number' && v > 0 && Number.isFinite(v)) t += v;
  return t;
}

/** The largest value of the countries (keys '' and non alpha-2 left out). */
export function valuesMax(values: Record<string, number>): number {
  let m = 0;
  for (const [k, v] of Object.entries(values)) if (/^[a-z]{2}$/i.test(k) && typeof v === 'number' && v > m) m = v;
  return m;
}

/** Values keyed by lower-case alpha-2 (keys are trimmed and lower-cased; repeated keys add up). */
export function normaliseValues(values: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(values ?? {})) {
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const key = k.trim().toLowerCase();
    out[key] = (out[key] ?? 0) + v;
  }
  return out;
}

/** A country's name in the reader's language (Intl.DisplayNames), the upper-case code when Intl has none. */
export function regionName(code: string, locale?: string): string {
  const c = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return code;
  try {
    return new Intl.DisplayNames(locale ? [locale] : undefined, { type: 'region' }).of(c) ?? c;
  } catch {
    return c;
  }
}
