'use client';
import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRobot } from '@fortawesome/free-solid-svg-icons';
import { Card } from '@/modules/ui/Card';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { LineChart } from '@/modules/ui/Chart/charts/LineChart';
import type { Series } from '@/modules/ui/Chart/types';
import type { TrafficCampaignRow, TrafficSubRow } from './types';
import { DeltaText, Muted, NumbersTable, PagePath, ShareMeter, TableToggle, TrafficChannelBadge, type TrafficCtx } from './parts';
import { channelShares, shareOf, sortedSources, sourceTrend, trafficLabel } from './trafficReport';

type SourceRow = ReturnType<typeof sortedSources>[number] & Record<string, unknown>;

/** The channels as one segmented bar (fixed order, a 2 px gap between parts) and a legend list with every number. */
function ChannelCard({ r, fmt, m }: TrafficCtx) {
  const rows = channelShares(r);
  return (
    <Card title={m.channels} subtitle={m.channelsHint}>
      {rows.length ? (
        <div className="flex flex-col gap-4">
          <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
            {rows.map((c) => (c.share > 0 ? <span key={c.key} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${c.share * 100}%`, background: c.color }} title={`${trafficLabel(m, 'channel', c.key)} ${fmt.share(c.share)}`} /> : null))}
          </div>
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{m.channels}</caption>
            <thead className="text-xs text-text-secondary">
              <tr>
                <th scope="col" className="py-1 text-left font-medium">{m.channel}</th>
                <th scope="col" className="py-1 text-right font-medium">{m.sessions}</th>
                <th scope="col" className="py-1 text-right font-medium">{m.share}</th>
                <th scope="col" className="hidden py-1 text-right font-medium @2xl:table-cell">{m.visitors}</th>
                <th scope="col" className="hidden py-1 text-right font-medium @2xl:table-cell">{m.conversions}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((c) => (
                <tr key={c.key} className="border-t border-border">
                  <th scope="row" className="py-1.5 text-left font-normal text-text-primary">
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: c.color }} />
                      {trafficLabel(m, 'channel', c.key)}
                    </span>
                  </th>
                  <td className="py-1.5 text-right">{fmt.int(c.sessions)}</td>
                  <td className="py-1.5 text-right font-medium text-text-primary">{fmt.share(c.share)}</td>
                  <td className="hidden py-1.5 text-right @2xl:table-cell">{fmt.int(c.visitors)}</td>
                  <td className="hidden py-1.5 text-right @2xl:table-cell">{fmt.int(c.conversions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Muted>{m.noData}</Muted>
      )}
    </Card>
  );
}

/** The AI assistants that sent visitors, highlighted on their own. */
function AiCard({ sources, fmt, m }: { sources: SourceRow[] } & Pick<TrafficCtx, 'fmt' | 'm'>) {
  const ai = sources.filter((s) => s.channel === 'ai');
  const total = ai.reduce((s, x) => s + x.sessions, 0);
  return (
    <Card title={m.aiSources} subtitle={m.aiSourcesHint}>
      {ai.length ? (
        <ul className="flex flex-col gap-3">
          {ai.map((s) => (
            <li key={s.key} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-text-primary">
                  <FontAwesomeIcon icon={faRobot} className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                  {s.key}
                </span>
                <span className="inline-flex items-baseline gap-3 tabular-nums text-text-secondary">
                  <span>{fmt.int(s.sessions)} {m.sessions.toLowerCase()}</span>
                  <DeltaText delta={s.delta} fmt={fmt} className="text-xs" />
                  <span>{fmt.int(s.conversions)} {m.conversions.toLowerCase()}</span>
                </span>
              </div>
              <ShareMeter share={shareOf(s.sessions, total)} color="var(--chart-2)" />
            </li>
          ))}
        </ul>
      ) : (
        <Muted>{m.aiSourcesEmpty}</Muted>
      )}
    </Card>
  );
}

function SubList({ title, rows, total, fmt, m, siteUrl, external }: { title: string; rows: TrafficSubRow[]; total: number; external?: string } & Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h4 className="text-xs font-semibold text-text-secondary">{title}</h4>
      {rows.length ? (
        <ul className="flex flex-col gap-2">
          {[...rows].sort((a, b) => b.sessions - a.sessions).map((x) => (
            <li key={x.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                {external ? <span className="break-all text-text-primary">{external}{x.key}</span> : <PagePath path={x.key} siteUrl={siteUrl} m={m} />}
                <span className="shrink-0 tabular-nums text-text-secondary">{fmt.int(x.sessions)} · {fmt.share(shareOf(x.sessions, total))}</span>
              </div>
              <ShareMeter share={shareOf(x.sessions, total)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-text-secondary">{external ? m.referringPagesNone : m.noData}</p>
      )}
    </div>
  );
}

function SourcesTable({ rows, fmt, m, siteUrl }: { rows: SourceRow[] } & Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>) {
  const columns: Column<SourceRow>[] = [
    {
      key: 'key', header: m.source, tdClass: 'min-w-[11rem]', sortable: true,
      searchValue: (s) => `${s.key} ${trafficLabel(m, 'channel', s.channel)}`,
      render: (s) => (
        <span className="flex flex-col items-start gap-1">
          <span className="break-all font-medium text-text-primary">{s.key}</span>
          <TrafficChannelBadge channel={s.channel} m={m} />
        </span>
      ),
    },
    { key: 'visitors', header: m.visitors, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (s) => <span className="tabular-nums">{fmt.int(s.visitors)}</span> },
    {
      key: 'sessions', header: m.sessions, align: 'right', sortable: true, searchable: false,
      render: (s) => (
        <span className="flex flex-col items-end">
          <span className="font-medium tabular-nums">{fmt.int(s.sessions)}</span>
          <DeltaText delta={s.delta} fmt={fmt} className="text-xs" />
        </span>
      ),
    },
    { key: 'views', header: m.views, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (s) => <span className="tabular-nums">{fmt.int(s.views)}</span> },
    { key: 'bounceRate', header: m.bounceRate, align: 'right', sortable: true, searchable: false, hideBelow: 'lg', render: (s) => <span className="tabular-nums">{fmt.percent(s.bounceRate)}</span> },
    { key: 'avgEngagedSeconds', header: m.avgTime, align: 'right', sortable: true, searchable: false, hideBelow: 'lg', render: (s) => <span className="tabular-nums">{fmt.duration(s.avgEngagedSeconds)}</span> },
    { key: 'conversions', header: m.conversions, align: 'right', sortable: true, searchable: false, render: (s) => <span className="tabular-nums">{fmt.int(s.conversions)}</span> },
  ];
  return (
    <DataTable<SourceRow>
      mode="paginated"
      className="overflow-x-auto"
      caption={m.sources}
      columns={columns}
      rows={rows}
      rowId={(s) => s.key}
      searchable
      pageSize={10}
      searchPlaceholder={m.searchPlaceholder}
      emptyMessage={m.noData}
      renderExpanded={(s) =>
        s.landingPages.length || s.referringPages.length || s.channel === 'referral' || s.channel === 'social' ? (
          <div className="grid gap-4 py-2 @3xl:grid-cols-2">
            <SubList title={m.landingPages} rows={s.landingPages} total={s.sessions} fmt={fmt} m={m} siteUrl={siteUrl} />
            <SubList title={m.referringPages} rows={s.referringPages} total={s.sessions} fmt={fmt} m={m} external={s.key} />
          </div>
        ) : null
      }
    />
  );
}

type CampaignRow = TrafficCampaignRow & Record<string, unknown>;

function CampaignsTable({ rows, fmt, m }: { rows: TrafficCampaignRow[] } & Pick<TrafficCtx, 'fmt' | 'm'>) {
  const columns: Column<CampaignRow>[] = [
    { key: 'campaign', header: m.campaign, sortable: true, render: (c) => <span className="font-medium text-text-primary">{c.campaign || '–'}</span> },
    { key: 'source', header: m.source, sortable: true },
    { key: 'medium', header: m.medium, sortable: true, render: (c) => c.medium || '–' },
    { key: 'sessions', header: m.sessions, align: 'right', sortable: true, searchable: false, render: (c) => <span className="tabular-nums">{fmt.int(c.sessions)}</span> },
    { key: 'visitors', header: m.visitors, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (c) => <span className="tabular-nums">{fmt.int(c.visitors)}</span> },
    { key: 'conversions', header: m.conversions, align: 'right', sortable: true, searchable: false, render: (c) => <span className="tabular-nums">{fmt.int(c.conversions)}</span> },
  ];
  return (
    <DataTable<CampaignRow>
      mode="paginated"
      className="overflow-x-auto"
      caption={m.campaigns}
      columns={columns}
      rows={[...rows].sort((a, b) => b.sessions - a.sessions) as CampaignRow[]}
      rowId={(c) => `${c.source}|${c.medium}|${c.campaign}`}
      pageSize={10}
      emptyMessage={m.noData}
    />
  );
}

/** Sources: channels, AI assistants, every source with its pages, the top-5 trend and the campaigns. */
export function TrafficSourcesTab(ctx: TrafficCtx) {
  const { r, fmt, m, locale, siteUrl } = ctx;
  const sources = useMemo(() => sortedSources(r.sources) as SourceRow[], [r.sources]);
  const trend = useMemo(() => sourceTrend(r.sourceDays), [r.sourceDays]);
  const series: Series[] = trend.keys.map((k) => ({ id: k, name: k, color: trend.colors[k], data: trend.days.map((d) => ({ x: d.date, y: d.values[k] })) }));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 @5xl:grid-cols-2">
        <ChannelCard {...ctx} />
        <AiCard sources={sources} fmt={fmt} m={m} />
      </div>
      <Card title={m.sources} subtitle={m.sourcesHint}>
        <SourcesTable rows={sources} fmt={fmt} m={m} siteUrl={siteUrl} />
      </Card>
      <Card title={m.sourcesTrend}>
        {trend.keys.length ? (
          <div className="flex flex-col gap-3">
            <LineChart curve="linear" series={series} xAxis="time" locale={locale} height={260} showLegend legendValues={['total']} yFormat={fmt.int} yMin={0} ariaLabel={m.sourcesTrend} />
            <TableToggle label={m.showTable}>
              <NumbersTable caption={m.sourcesTrend} head={[m.date, ...trend.keys]} rows={trend.days.map((d) => ({ key: d.date, cells: [fmt.date(d.date), ...trend.keys.map((k) => fmt.int(d.values[k]))] }))} />
            </TableToggle>
          </div>
        ) : (
          <Muted>{m.noData}</Muted>
        )}
      </Card>
      <Card title={m.campaigns}>
        <CampaignsTable rows={r.campaigns} fmt={fmt} m={m} />
      </Card>
    </div>
  );
}
