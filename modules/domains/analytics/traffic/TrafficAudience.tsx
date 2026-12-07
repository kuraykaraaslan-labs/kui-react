'use client';
import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLanguage } from '@fortawesome/free-solid-svg-icons';
import { ButtonGroup } from '@/modules/ui/ButtonGroup';
import { Card } from '@/modules/ui/Card';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { WorldMap } from '@/modules/ui/WorldMap';
import { fillInsights } from '../insights/messages';
import type { TrafficShareRow } from './types';
import { Chips, CountryName, Muted, ShareBars, type TrafficCtx } from './parts';
import { TRAFFIC_SERIES_COLOR, countryValues, shareOf, trafficLabel, withShares, type ShareMeasure } from './trafficReport';

type CountryRow = TrafficShareRow & { share: number } & Record<string, unknown>;

/** The world map (visitors or page views) with the country table beside it. */
function CountriesCard({ r, fmt, m, locale }: TrafficCtx) {
  const [measure, setMeasure] = useState<Extract<ShareMeasure, 'visitors' | 'views'>>('visitors');
  const [picked, setPicked] = useState<string | null>(null);
  const values = useMemo(() => countryValues(r.countries, measure), [r.countries, measure]);
  const rows = useMemo(() => withShares(r.countries, measure) as CountryRow[], [r.countries, measure]);
  const label = measure === 'visitors' ? m.visitors : m.views;
  const columns: Column<CountryRow>[] = [
    { key: 'key', header: m.country, sortable: true, sortValue: (c) => fmt.country(c.key, m.unknown), searchValue: (c) => `${c.key} ${fmt.country(c.key, m.unknown)}`, render: (c) => <CountryName code={c.key} fmt={fmt} m={m} /> },
    { key: 'visitors', header: m.visitors, align: 'right', sortable: true, searchable: false, render: (c) => <span className="tabular-nums">{fmt.int(c.visitors)}</span> },
    { key: 'sessions', header: m.sessions, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (c) => <span className="tabular-nums">{fmt.int(c.sessions)}</span> },
    { key: 'views', header: m.views, align: 'right', sortable: true, searchable: false, render: (c) => <span className="tabular-nums">{fmt.int(c.views)}</span> },
    { key: 'share', header: m.share, align: 'right', sortable: true, searchable: false, render: (c) => <span className="font-medium tabular-nums">{fmt.share(c.share)}</span> },
  ];
  return (
    <Card
      title={m.countries}
      headerRight={
        <div role="group" aria-label={m.chooseMetric}>
          <ButtonGroup size="xs" value={measure} onChange={(v) => setMeasure(v as 'visitors' | 'views')} items={[{ value: 'visitors', label: m.visitors }, { value: 'views', label: m.views }]} />
        </div>
      }
    >
      {rows.length ? (
        <div className="grid gap-4 @6xl:grid-cols-[3fr_2fr]">
          <WorldMap
            values={values}
            locale={locale}
            label={fillInsights(m.mapLabel, { metric: label })}
            valueLabel={label}
            formatValue={fmt.int}
            formatShare={fmt.share}
            countryName={(c) => fmt.country(c, m.unknown)}
            color={TRAFFIC_SERIES_COLOR}
            selected={picked}
            onCountryClick={(c) => setPicked((p) => (p === c ? null : c))}
            fallbackTable={false}
            messages={{ noData: m.noData, share: m.share, country: m.country, less: m.less, more: m.more }}
          />
          <DataTable<CountryRow>
            mode="paginated"
            className="overflow-x-auto"
            caption={m.countries}
            columns={columns}
            rows={rows}
            rowId={(c) => c.key || '-'}
            searchable
            pageSize={10}
            searchPlaceholder={m.searchPlaceholder}
            emptyMessage={m.noData}
          />
        </div>
      ) : (
        <Muted>{m.noData}</Muted>
      )}
    </Card>
  );
}

function LanguageDemandCard({ r, fmt, m }: TrafficCtx) {
  const total = r.languageDemand.reduce((s, x) => s + x.sessions, 0);
  const rows = [...r.languageDemand].sort((a, b) => b.sessions - a.sessions);
  return (
    <Card title={m.languageDemand} subtitle={m.languageDemandHint}>
      {rows.length ? (
        <ShareBars
          fmt={fmt}
          emptyText={m.noData}
          ariaLabel={m.languageDemand}
          rows={rows.map((x) => ({
            key: x.key || '-',
            value: x.sessions,
            share: shareOf(x.sessions, total),
            color: x.available ? TRAFFIC_SERIES_COLOR : 'var(--warning)',
            label: (
              <span className="inline-flex flex-wrap items-center gap-2">
                <span className="font-medium">{fmt.language(x.key, m.unknown)}</span>
                {!x.available && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-subtle px-2 py-0.5 text-xs font-medium text-warning-fg">
                    <FontAwesomeIcon icon={faLanguage} className="h-3 w-3" aria-hidden="true" />
                    {m.noVersion}
                  </span>
                )}
              </span>
            ),
            extra: x.servedIn.length ? (
              <span className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                {m.servedIn}
                <Chips label={m.servedIn} items={[...x.servedIn].sort((a, b) => b.sessions - a.sessions).map((s) => ({ key: s.key, text: `${fmt.language(s.key, m.unknown)} · ${fmt.int(s.sessions)}` }))} />
              </span>
            ) : undefined,
          }))}
        />
      ) : (
        <Muted>{m.noData}</Muted>
      )}
    </Card>
  );
}

function BreakdownCard({ title, rows, label, fmt, m }: { title: string; rows: TrafficShareRow[]; label: (key: string) => string } & Pick<TrafficCtx, 'fmt' | 'm'>) {
  const shares = withShares(rows, 'visitors');
  return (
    <Card title={title}>
      <ShareBars fmt={fmt} emptyText={m.noData} ariaLabel={title} rows={shares.map((x) => ({ key: x.key || '-', label: label(x.key), value: x.visitors, share: x.share, color: TRAFFIC_SERIES_COLOR }))} />
    </Card>
  );
}

/** Audience: countries on the map and in a table, languages, language demand, devices, browsers and systems. */
export function TrafficAudienceTab(ctx: TrafficCtx) {
  const { r, fmt, m } = ctx;
  return (
    <div className="flex flex-col gap-4">
      <CountriesCard {...ctx} />
      <div className="grid gap-4 @5xl:grid-cols-2">
        <BreakdownCard title={m.languages} rows={r.languages} label={(k) => fmt.language(k, m.unknown)} fmt={fmt} m={m} />
        <LanguageDemandCard {...ctx} />
      </div>
      <div className="grid gap-4 @5xl:grid-cols-3">
        <BreakdownCard title={m.devices} rows={r.devices} label={(k) => trafficLabel(m, 'device', k)} fmt={fmt} m={m} />
        <BreakdownCard title={m.browsers} rows={r.browsers} label={(k) => k || m.unknown} fmt={fmt} m={m} />
        <BreakdownCard title={m.os} rows={r.os} label={(k) => k || m.unknown} fmt={fmt} m={m} />
      </div>
    </div>
  );
}
