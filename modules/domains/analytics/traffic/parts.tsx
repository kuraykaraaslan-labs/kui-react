'use client';
import * as Flags from 'country-flag-icons/react/3x2';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDown, faArrowUp, faGlobe, faMinus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { InsightsKpiTile } from '../insights/InsightsKpiTile';
import type { SiteTrafficReport, TrafficChannel } from './types';
import type { SiteTrafficMessages } from './messages';
import { CHANNEL_COLOR, trafficDelta, trafficLabel, type TrafficFormat } from './trafficReport';

/** What every tab gets. */
export type TrafficCtx = { r: SiteTrafficReport; fmt: TrafficFormat; m: SiteTrafficMessages; locale?: string; siteUrl?: string };

/**
 * TrafficCountryFlag — a country's flag (country-flag-icons, 3:2 SVG) beside its name; a globe for an unknown code.
 * Decorative: the name always goes next to it.
 */
export function TrafficCountryFlag({ code, className }: { code: string; className?: string }) {
  const Flag = /^[a-z]{2}$/i.test(code) ? (Flags[code.toUpperCase() as keyof typeof Flags] as React.ComponentType<React.SVGProps<SVGSVGElement>> | undefined) : undefined;
  if (!Flag) return <FontAwesomeIcon icon={faGlobe} className={cn('h-3 w-4 shrink-0 text-text-secondary', className)} aria-hidden="true" />;
  return <Flag aria-hidden="true" className={cn('h-auto w-4 shrink-0 rounded-[2px] shadow-sm', className)} />;
}

/** A country as flag + name ('' = unknown). */
export function CountryName({ code, fmt, m }: { code: string; fmt: TrafficFormat; m: SiteTrafficMessages }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <TrafficCountryFlag code={code} />
      <span className="truncate">{fmt.country(code, m.unknown)}</span>
    </span>
  );
}

/** TrafficChannelBadge — a channel as its colour swatch + name (identity never by colour alone). */
export function TrafficChannelBadge({ channel, m, className }: { channel: TrafficChannel; m: SiteTrafficMessages; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-2 py-0.5 text-xs font-medium text-text-primary', className)}>
      <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: CHANNEL_COLOR[channel] }} />
      {trafficLabel(m, 'channel', channel)}
    </span>
  );
}

/** A thin meter bar (one hue) for a share. */
export function ShareMeter({ share, color = 'var(--chart-1)', className }: { share: number; color?: string; className?: string }) {
  return (
    <div className={cn('h-1.5 rounded-full bg-surface-sunken', className)} aria-hidden="true">
      <div className="h-full rounded-full" style={{ width: `${Math.max(share * 100, share > 0 ? 2 : 0)}%`, background: color }} />
    </div>
  );
}

export type ShareBarRow = { key: string; label: React.ReactNode; value: number; share: number; color?: string; extra?: React.ReactNode };

/** A ranked list of label · value · share with a meter under each row (devices, browsers, languages, live lists). */
export function ShareBars({ rows, fmt, emptyText, ariaLabel, limit }: { rows: ShareBarRow[]; fmt: TrafficFormat; emptyText: string; ariaLabel?: string; limit?: number }) {
  if (!rows.length) return <Muted>{emptyText}</Muted>;
  return (
    <ul className="flex flex-col gap-3" aria-label={ariaLabel}>
      {rows.slice(0, limit ?? rows.length).map((row) => (
        <li key={row.key} className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
            <span className="inline-flex min-w-0 items-center gap-2 text-text-primary">
              {row.color && <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: row.color }} />}
              {row.label}
            </span>
            <span className="tabular-nums text-text-secondary">
              {fmt.int(row.value)} · <span className="font-medium text-text-primary">{fmt.share(row.share)}</span>
            </span>
          </div>
          <ShareMeter share={row.share} color={row.color} />
          {row.extra}
        </li>
      ))}
    </ul>
  );
}

/** Quiet text for an empty card. */
export function Muted({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('py-6 text-center text-sm text-text-secondary', className)}>{children}</p>;
}

/** A disclosure holding a chart's numbers as a table. */
export function TableToggle({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group text-sm">
      <summary className="inline-flex cursor-pointer select-none items-center gap-1 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
        {label}
      </summary>
      <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-border">{children}</div>
    </details>
  );
}

/** A plain numbers table (server-renderable): first column a row header, the rest right-aligned numbers. */
export function NumbersTable({ caption, head, rows }: { caption: string; head: string[]; rows: Array<{ key: string; cells: React.ReactNode[] }> }) {
  return (
    <table className="w-full border-collapse text-xs">
      <caption className="sr-only">{caption}</caption>
      <thead className="sticky top-0 bg-surface-raised text-text-secondary">
        <tr>
          {head.map((h, i) => (
            <th key={h} scope="col" className={cn('px-3 py-2 font-semibold', i ? 'text-right' : 'text-left')}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody className="tabular-nums">
        {rows.map((row) => (
          <tr key={row.key} className="border-t border-border">
            {row.cells.map((c, i) =>
              i === 0
                ? <th key={i} scope="row" className="px-3 py-1.5 text-left font-normal text-text-primary">{c}</th>
                : <td key={i} className="px-3 py-1.5 text-right">{c}</td>,
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A change against the previous period as arrow + signed percent, coloured good/bad (never colour alone). */
export function DeltaText({ delta, fmt, className }: { delta: ReturnType<typeof trafficDelta>; fmt: TrafficFormat; className?: string }) {
  if (!delta) return <span className={cn('text-text-secondary', className)}>–</span>;
  const tone = delta.good === null ? 'text-text-secondary' : delta.good ? 'text-success-fg' : 'text-error-fg';
  const icon = delta.change === 0 ? faMinus : delta.change > 0 ? faArrowUp : faArrowDown;
  return (
    <span className={cn('inline-flex items-center justify-end gap-1 whitespace-nowrap tabular-nums', tone, className)}>
      <FontAwesomeIcon icon={icon} className="h-2.5 w-2.5" aria-hidden="true" />
      {fmt.signedPercent(delta.change)}
    </span>
  );
}

export type TrafficKpi = { key: string; label: string; value: string; current: number; previous?: number; lowerIsBetter?: boolean };

/**
 * The headline tiles, each with its change against the previous period. `noCompare` (the reader chose no comparison):
 * no change and no "no earlier data" either.
 */
export function KpiTiles({ items, fmt, m, noCompare = false }: { items: TrafficKpi[]; fmt: TrafficFormat; m: SiteTrafficMessages; noCompare?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-4 @7xl:grid-cols-7">
      {items.map((k) => {
        const delta = noCompare ? null : trafficDelta(k.current, k.previous, k.lowerIsBetter);
        return (
          <InsightsKpiTile
            key={k.key}
            label={k.label}
            value={k.value}
            delta={delta}
            deltaText={delta ? fmt.signedPercent(delta.change) : undefined}
            caption={delta ? m.vsPrevious : noCompare ? undefined : m.noPrevious}
            hint={delta && k.lowerIsBetter ? m.lowerIsBetter : undefined}
          />
        );
      })}
    </div>
  );
}

/** A path on the site, linked when the site's address is known; `title` above it when given. */
export function PagePath({ path, title, siteUrl, m }: { path: string; title?: string; siteUrl?: string; m: SiteTrafficMessages }) {
  const isPath = path.startsWith('/');
  const base = siteUrl ? siteUrl.replace(/\/$/, '') : '';
  const label = title || path;
  return (
    <span className="flex min-w-0 flex-col">
      {base && isPath ? (
        <a
          href={`${base}${path}`}
          target="_blank"
          rel="noopener noreferrer"
          className="break-words rounded-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {label}
          <span className="sr-only"> {m.opensInNewTab}</span>
        </a>
      ) : (
        <span className="break-words text-text-primary">{label}</span>
      )}
      {title && <span className="break-all text-xs text-text-secondary">{path}</span>}
    </span>
  );
}

/** The flow pseudo-pages in words. */
export const flowKeyLabel = (key: string, m: SiteTrafficMessages) => (key === '(entrance)' ? m.entrance : key === '(exit)' ? m.exit : key);

/** A row of small chips (bots, left-at fields, served-in languages). */
export function Chips({ items, label }: { items: Array<{ key: string; text: React.ReactNode }>; label: string }) {
  if (!items.length) return <span className="text-text-secondary">–</span>;
  return (
    <ul className="flex flex-wrap gap-1" aria-label={label}>
      {items.map((i) => (
        <li key={i.key} className="rounded-md bg-surface-sunken px-1.5 py-0.5 text-xs text-text-primary">{i.text}</li>
      ))}
    </ul>
  );
}
