'use client';
import { useMemo, useRef, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { ChartTooltip } from '@/modules/ui/Chart/primitives/Tooltip';
import geometry from './world-map.json';
import {
  WORLD_MAP_STEPS, normaliseValues, regionName, sequentialFill, valueClasses, valueLevel, valuesMax, valuesTotal,
  type WorldMapScale,
} from './model';

export {
  WORLD_MAP_STEPS, normaliseValues, regionName, scalePosition, scaleValue, sequentialFill, valueClasses, valueLevel,
  valuesMax, valuesTotal,
} from './model';
export type { WorldMapClass, WorldMapScale } from './model';

type Geometry = { source: string; viewBox: string; w: number; h: number; shapes: [string, string][]; dots: [string, number, number][] };
const WORLD = geometry as unknown as Geometry;

export type WorldMapMessages = {
  /** Tooltip row of a country without a value. */
  noData: string;
  /** Tooltip row and table heading of the share of the total. */
  share: string;
  /** Fallback table heading of the country column. */
  country: string;
  /** Legend end beside the lowest class. */
  less: string;
  /** Legend end beside the highest class. */
  more: string;
};

export const DEFAULT_WORLD_MAP_MESSAGES: WorldMapMessages = {
  noData: 'No data',
  share: 'Share',
  country: 'Country',
  less: 'Less',
  more: 'More',
};

export type WorldMapProps = {
  /** Values by ISO 3166-1 alpha-2 code (any case). A key not on the map ('' = unknown) still counts in the shares. */
  values: Record<string, number>;
  /** Country names and number formats (BCP 47). Default = the browser's. */
  locale?: string;
  /** Accessible name of the map (and caption of its fallback table). */
  label?: string;
  /** What the values are ("Visitors"): the tooltip row and the table heading. Default "Value". */
  valueLabel?: string;
  formatValue?: (v: number) => string;
  formatShare?: (fraction: number) => string;
  /** A country's display name. Default = Intl.DisplayNames in `locale`. */
  countryName?: (code: string) => string;
  /** Colour of the top class. Default `var(--chart-1)`; the lower classes mix it into the surface. */
  color?: string;
  /** Number of colour classes. Default 5. */
  steps?: number;
  /** How values spread over the classes. Default `sqrt`. */
  scale?: WorldMapScale;
  /** A custom fill per country with data (overrides the classes; the legend then shows each class's mid value). */
  colorScale?: (value: number, max: number) => string;
  /** Makes the countries with data buttons. */
  onCountryClick?: (code: string) => void;
  /** The highlighted country (lower-case alpha-2). */
  selected?: string | null;
  /** The class legend under the map. Default true. */
  legend?: boolean;
  /** A visually hidden table of the countries with data (screen readers). Default true. */
  fallbackTable?: boolean;
  messages?: Partial<WorldMapMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children' | 'color'>;

type Hover = { code: string; x: number; y: number; width: number };

const defaultInt = (locale?: string) => {
  const f = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return (v: number) => f.format(v);
};
const defaultPct = (locale?: string) => {
  const f = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  return (v: number) => f.format(v);
};

/**
 * WorldMap — a choropleth of the world: each country filled on a one-hue sequential scale (classes of its value), the
 * countries without data in a neutral fill. Hovering or focusing a country shows its name (Intl.DisplayNames), value
 * and share of the total; every country with data is focusable with a spoken label, and a visually hidden table lists
 * them. Inline SVG that scales to its container's width; theme tokens only, so it follows light and dark.
 *
 * Geometry: `world-map.json`, Natural Earth 1:110m countries (public domain) via world-atlas 2.0.2 (ISC licence), in the
 * Equal Earth projection, Antarctica left out, holes drawn with `fill-rule="evenodd"`. Countries too small for 1:110m
 * (Singapore, Malta, Bahrain…) are `dots` taken from 1:50m and drawn as small circles. Rebuild it with
 * `scripts/build-world-map.mjs`.
 */
export function WorldMap({
  values, locale, label, valueLabel = 'Value', formatValue, formatShare, countryName, color = 'var(--chart-1)',
  steps = WORLD_MAP_STEPS, scale = 'sqrt', colorScale, onCountryClick, selected, legend = true, fallbackTable = true,
  messages, className, ...rest
}: WorldMapProps) {
  const m = { ...DEFAULT_WORLD_MAP_MESSAGES, ...messages };
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const vals = useMemo(() => normaliseValues(values), [values]);
  const total = useMemo(() => valuesTotal(vals), [vals]);
  const max = useMemo(() => valuesMax(vals), [vals]);
  const fmtValue = formatValue ?? defaultInt(locale);
  const fmtShare = formatShare ?? defaultPct(locale);
  const name = countryName ?? ((code: string) => regionName(code, locale));

  const fillOf = (code: string): string => {
    const v = vals[code];
    if (!(v > 0)) return sequentialFill(0);
    if (colorScale) return colorScale(v, max);
    return sequentialFill(valueLevel(v, max, steps, scale), steps, color);
  };
  const describe = (code: string) => {
    const v = vals[code];
    if (!(v > 0)) return `${name(code)}: ${m.noData}`;
    return `${name(code)}: ${fmtValue(v)} ${valueLabel.toLowerCase()}, ${fmtShare(total > 0 ? v / total : 0)}`;
  };

  const place = (code: string, e: { clientX: number; clientY: number } | null, target?: Element) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return setHover({ code, x: 0, y: 0, width: 0 });
    if (e) return setHover({ code, x: e.clientX - box.left, y: e.clientY - box.top, width: box.width });
    const r = target?.getBoundingClientRect();
    setHover({ code, x: r ? r.left + r.width / 2 - box.left : box.width / 2, y: r ? r.top + r.height / 2 - box.top : box.height / 2, width: box.width });
  };

  const interactive = (code: string) => !!code && vals[code] > 0;
  const markProps = (code: string) => {
    const has = interactive(code);
    return {
      'data-country': code || undefined,
      fill: fillOf(code),
      onMouseMove: code ? (e: React.MouseEvent) => place(code, e) : undefined,
      onMouseLeave: () => setHover(null),
      ...(has
        ? {
            tabIndex: 0,
            role: onCountryClick ? 'button' : 'img',
            'aria-label': describe(code),
            'aria-pressed': onCountryClick ? selected === code : undefined,
            onFocus: (e: React.FocusEvent) => place(code, null, e.currentTarget),
            onBlur: () => setHover(null),
            onClick: onCountryClick ? () => onCountryClick(code) : undefined,
            onKeyDown: onCountryClick
              ? (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onCountryClick(code);
                  }
                }
              : undefined,
          }
        : { 'aria-hidden': true }),
      className: cn(
        'outline-none transition-[fill] focus-visible:stroke-border-focus focus-visible:[stroke-width:2]',
        has && onCountryClick && 'cursor-pointer',
        (selected === code || hover?.code === code) && code && 'stroke-text-primary [stroke-width:1.25]',
      ),
    };
  };

  // The selected / hovered country draws last, so its outline is not covered by its neighbours.
  const shapes = useMemo(() => {
    const top = new Set([selected ?? '', hover?.code ?? ''].filter(Boolean));
    return [...WORLD.shapes.filter(([k]) => !top.has(k)), ...WORLD.shapes.filter(([k]) => top.has(k))];
  }, [selected, hover?.code]);
  const dots = WORLD.dots.filter(([k]) => vals[k] > 0 || selected === k);
  const classes = valueClasses(max, steps, scale);
  const listed = Object.entries(vals).filter(([k, v]) => /^[a-z]{2}$/.test(k) && v > 0).sort((a, b) => b[1] - a[1]);
  const hoverValue = hover ? vals[hover.code] : undefined;

  return (
    <figure className={cn('relative m-0 flex w-full min-w-0 flex-col gap-2', className)} {...rest}>
      <div ref={wrap} className="relative w-full">
        <svg
          viewBox={WORLD.viewBox}
          className="block h-auto w-full"
          role="group"
          aria-label={label}
          stroke="var(--surface-raised)"
          strokeWidth={0.5}
          strokeLinejoin="round"
        >
          <g>
            {shapes.map(([code, d], i) => (
              <path key={code || `x${i}`} d={d} fillRule="evenodd" vectorEffect="non-scaling-stroke" {...markProps(code)} />
            ))}
          </g>
          <g>
            {dots.map(([code, x, y]) => (
              <circle key={code} cx={x} cy={y} r={3} vectorEffect="non-scaling-stroke" {...markProps(code)} />
            ))}
          </g>
        </svg>
        {hover && (
          <ChartTooltip
            visible
            label={name(hover.code)}
            x={hover.x}
            y={hover.y}
            containerWidth={hover.width}
            data={
              hoverValue && hoverValue > 0
                ? [
                    { seriesId: 'value', seriesName: valueLabel, color: fillOf(hover.code), x: hover.code, y: hoverValue, valueLabel: fmtValue(hoverValue) },
                    { seriesId: 'share', seriesName: m.share, color: 'transparent', x: hover.code, y: null, valueLabel: fmtShare(total > 0 ? hoverValue / total : 0) },
                  ]
                : [{ seriesId: 'none', seriesName: m.noData, color: sequentialFill(0), x: hover.code, y: null, valueLabel: '–' }]
            }
          />
        )}
      </div>
      {legend && classes.length > 0 && (
        <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
          {label && <span className="font-medium text-text-primary">{label}</span>}
          <span className="inline-flex items-center gap-1.5" aria-hidden="true">
            <span>{m.less}</span>
            <span className="inline-flex gap-0.5">
              {classes.map((c) => (
                <span
                  key={c.level}
                  title={`${fmtValue(Math.ceil(c.from))}–${fmtValue(Math.floor(c.to))}`}
                  className="inline-block h-2.5 w-6 rounded-sm"
                  style={{ background: colorScale ? colorScale((c.from + c.to) / 2, max) : sequentialFill(c.level, steps, color) }}
                />
              ))}
            </span>
            <span>{m.more}</span>
          </span>
          <span className="inline-flex items-center gap-1.5" aria-hidden="true">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: sequentialFill(0) }} />
            {m.noData}
          </span>
        </figcaption>
      )}
      {fallbackTable && listed.length > 0 && (
        <table className="sr-only">
          {label && <caption>{label}</caption>}
          <thead>
            <tr>
              <th scope="col">{m.country}</th>
              <th scope="col">{valueLabel}</th>
              <th scope="col">{m.share}</th>
            </tr>
          </thead>
          <tbody>
            {listed.map(([k, v]) => (
              <tr key={k}>
                <th scope="row">{name(k)}</th>
                <td>{fmtValue(v)}</td>
                <td>{fmtShare(total > 0 ? v / total : 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </figure>
  );
}
