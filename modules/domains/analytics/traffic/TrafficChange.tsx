'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDown, faArrowUp, faMinus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Card } from '@/modules/ui/Card';
import { fillInsights } from '../insights/messages';
import type { TrafficChange, TrafficChannel, TrafficDriver } from './types';
import { Chips, CountryName, PagePath, ShareMeter, TrafficChannelBadge, type TrafficCtx } from './parts';
import { CHANNEL_COLOR, TRAFFIC_CHANNELS, TRAFFIC_SERIES_COLOR, campaignLabel, changeGroups, trafficLabel, type ChangeGroupRow, type TrafficFormat } from './trafficReport';

const isChannel = (key: string): key is TrafficChannel => (TRAFFIC_CHANNELS as readonly string[]).includes(key);

/** A whole number with its sign ("+120", "−40", "0"). */
export function signedInt(fmt: TrafficFormat, v: number): string {
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt.int(Math.abs(v))}`;
}

/** A driver's name in words, as plain text (the offsets' chips): channel, host, page title or path, campaign, country, device. */
export function driverText(d: Pick<TrafficDriver, 'dim' | 'key' | 'label'>, m: TrafficCtx['m'], fmt: TrafficFormat): string {
  switch (d.dim) {
    case 'channel': return trafficLabel(m, 'channel', d.key);
    case 'landing': return d.label || d.key;
    case 'campaign': return campaignLabel(d.key);
    case 'country': return fmt.country(d.key, m.unknown);
    case 'device': return trafficLabel(m, 'device', d.key);
    default: return d.key;
  }
}

/** A driver's label: a channel's badge (dot and name), a host with its channel, a page, a campaign, a country's flag, a device. */
function DriverLabel({ d, nested, fmt, m, siteUrl }: { d: TrafficDriver; nested?: boolean } & Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>) {
  if (d.dim === 'channel') return isChannel(d.key) ? <TrafficChannelBadge channel={d.key} m={m} /> : <span>{d.key}</span>;
  if (d.dim === 'source') {
    return (
      <span className="flex min-w-0 flex-col">
        <span className="break-all">{d.key}</span>
        {!nested && d.channel && <span className="text-xs text-text-secondary">{trafficLabel(m, 'channel', d.channel)}</span>}
      </span>
    );
  }
  if (d.dim === 'landing') return <PagePath path={d.key} title={d.label || undefined} siteUrl={siteUrl} m={m} />;
  if (d.dim === 'country') return <CountryName code={d.key} fmt={fmt} m={m} />;
  return <span className="break-words">{driverText(d, m, fmt)}</span>;
}

/** One driver: label, the signed sessions with an arrow (never colour alone), its share of the change and a meter. */
function DriverRow({ d, nested, fmt, m, siteUrl }: { d: TrafficDriver; nested?: boolean } & Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>) {
  const tone = d.delta > 0 ? 'text-success-fg' : d.delta < 0 ? 'text-error-fg' : 'text-text-secondary';
  const icon = d.delta > 0 ? faArrowUp : d.delta < 0 ? faArrowDown : faMinus;
  const color = d.dim === 'channel' && isChannel(d.key) ? CHANNEL_COLOR[d.key] : TRAFFIC_SERIES_COLOR;
  return (
    <div className={cn('flex flex-col gap-1', nested && 'border-l-2 border-border pl-3')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm text-text-primary">
        <span className="inline-flex min-w-0 items-center gap-2">
          <DriverLabel d={d} nested={nested} fmt={fmt} m={m} siteUrl={siteUrl} />
          {d.previous === 0 && <Badge size="sm" variant="info">{m.changeNew}</Badge>}
        </span>
        <span className={cn('inline-flex items-center gap-1 whitespace-nowrap font-medium tabular-nums', tone)}>
          <FontAwesomeIcon icon={icon} className="h-2.5 w-2.5" aria-hidden="true" />
          {signedInt(fmt, d.delta)}
        </span>
      </div>
      <ShareMeter share={Math.min(1, Math.abs(d.contribution))} color={color} />
      <span className="text-xs text-text-secondary">{fillInsights(m.changeOfTotal, { share: fmt.share(Math.abs(d.contribution)) })}</span>
    </div>
  );
}

function GroupRow({ row, ...ctx }: { row: ChangeGroupRow } & Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>) {
  return (
    <li className="flex flex-col gap-2">
      <DriverRow d={row} {...ctx} />
      {row.children.length > 0 && (
        <ul className="flex flex-col gap-2">
          {row.children.map((c) => <li key={`${c.dim}-${c.key}`}><DriverRow d={c} nested {...ctx} /></li>)}
        </ul>
      )}
    </li>
  );
}

/**
 * "Why sessions rose / fell": the change of sessions against the comparison period split into its drivers, in four
 * columns (channels with their sources, landing pages, campaigns, countries and devices), and what partly offset it.
 * Shown only for a notable change (`TrafficChange.notable`).
 */
export function TrafficChangeCard({ change, r, fmt, m, siteUrl }: { change: TrafficChange } & TrafficCtx) {
  const groups = changeGroups(change);
  const prev = r.previousRange;
  const headline = fillInsights(m.changeHeadline, {
    delta: signedInt(fmt, change.delta),
    change: fmt.signedPercent(change.change),
    prevStart: prev ? fmt.date(prev.start) : '',
    prevEnd: prev ? fmt.date(prev.end) : '',
  });
  return (
    <Card title={change.delta >= 0 ? m.changeTitleUp : m.changeTitleDown} subtitle={m.changeHint}>
      <div className="flex flex-col gap-4">
        <p className="text-sm font-medium tabular-nums text-text-primary">{headline}</p>
        {groups.length > 0 && (
          <div className="grid gap-4 @4xl:grid-cols-2 @6xl:grid-cols-4">
            {groups.map((g) => (
              <section key={g.dim} className="flex min-w-0 flex-col gap-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{trafficLabel(m, 'driver', g.dim)}</h4>
                <ul className="flex flex-col gap-3" aria-label={trafficLabel(m, 'driver', g.dim)}>
                  {g.rows.map((row) => <GroupRow key={`${row.dim}-${row.key}`} row={row} fmt={fmt} m={m} siteUrl={siteUrl} />)}
                </ul>
              </section>
            ))}
          </div>
        )}
        {change.offsets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-text-secondary">
            <span>{m.changeOffsetBy}</span>
            <Chips label={m.changeOffsetBy} items={change.offsets.map((o) => ({ key: `${o.dim}-${o.key}`, text: <span className="tabular-nums">{driverText(o, m, fmt)} {signedInt(fmt, o.delta)}</span> }))} />
          </div>
        )}
      </div>
    </Card>
  );
}
