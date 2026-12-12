'use client';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGaugeHigh } from '@fortawesome/free-solid-svg-icons';
import { ButtonGroup } from '@/modules/ui/ButtonGroup';
import { Card } from '@/modules/ui/Card';
import { EmptyState } from '@/modules/ui/EmptyState';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { LineChart } from '@/modules/ui/Chart/charts/LineChart';
import type { Series } from '@/modules/ui/Chart/types';
import type { VitalFormFactor, VitalMetric } from '../types';
import { fillInsights } from '../insights/messages';
import { InsightsVitalTile, VITAL_RATINGS, VitalRatingIcon, type VitalRatingLabels } from '../insights/InsightsVitalTile';
import { CORE_VITALS, VITAL_ABBR, VITAL_METRICS, vitalRating, vitalsFormat, type VitalsFormat } from '../insights/vitals';
import type { TrafficContentGapRow, TrafficCrawlerKind, TrafficErrorRow, TrafficFormRow, TrafficGoalRow, TrafficVitals } from './types';
import { Chips, Muted, NumbersTable, PagePath, TableToggle, type TrafficCtx } from './parts';
import { CRAWLER_COLOR, CRAWLER_KINDS, crawlerTotals, reportContentGaps, shareOf, trafficLabel, trafficVitalsFormFactors } from './trafficReport';

/* ---------------- Goals & forms ---------------- */

type GoalRow = TrafficGoalRow & Record<string, unknown>;
type FormRow = TrafficFormRow & Record<string, unknown>;

/** Goals & forms: conversions per goal, and each form's starts, sends, abandon rate and the fields it was left at. */
export function TrafficGoalsTab({ r, fmt, m }: TrafficCtx) {
  const goalColumns: Column<GoalRow>[] = [
    { key: 'key', header: m.goal, sortable: true, sortValue: (g) => trafficLabel(m, 'goal', g.key), searchValue: (g) => `${g.key} ${trafficLabel(m, 'goal', g.key)}`, render: (g) => <span className="font-medium text-text-primary">{trafficLabel(m, 'goal', g.key)}</span> },
    { key: 'conversions', header: m.conversions, align: 'right', sortable: true, searchable: false, render: (g) => <span className="tabular-nums">{fmt.int(g.conversions)}</span> },
    { key: 'sessions', header: m.sessions, align: 'right', sortable: true, searchable: false, render: (g) => <span className="tabular-nums">{fmt.int(g.sessions)}</span> },
    { key: 'rate', header: m.rate, align: 'right', sortable: true, searchable: false, render: (g) => <span className="font-medium tabular-nums">{fmt.percent(g.rate)}</span> },
  ];
  const formColumns: Column<FormRow>[] = [
    { key: 'key', header: m.form, sortable: true, render: (f) => <span className="font-medium text-text-primary">{f.key}</span> },
    { key: 'starts', header: m.starts, align: 'right', sortable: true, searchable: false, render: (f) => <span className="tabular-nums">{fmt.int(f.starts)}</span> },
    { key: 'submits', header: m.submits, align: 'right', sortable: true, searchable: false, render: (f) => <span className="tabular-nums">{fmt.int(f.submits)}</span> },
    { key: 'abandonRate', header: m.abandonRate, align: 'right', sortable: true, searchable: false, render: (f) => <span className="tabular-nums">{fmt.percent(f.abandonRate)}</span> },
    { key: 'leftAt', header: m.leftAt, tdClass: 'min-w-[12rem]', searchValue: (f) => f.leftAt.map((x) => x.key).join(' '), render: (f) => <Chips label={m.leftAt} items={[...f.leftAt].sort((a, b) => b.sessions - a.sessions).map((x) => ({ key: x.key, text: `${x.key} · ${fmt.int(x.sessions)}` }))} /> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <Card title={m.goals}>
        {r.goals.length
          ? <DataTable<GoalRow> mode="paginated" className="overflow-x-auto" caption={m.goals} columns={goalColumns} rows={[...r.goals].sort((a, b) => b.conversions - a.conversions) as GoalRow[]} rowId={(g) => g.key} pageSize={10} emptyMessage={m.noData} />
          : <Muted>{m.goalsEmpty}</Muted>}
      </Card>
      <Card title={m.forms}>
        {r.forms.length
          ? <DataTable<FormRow> mode="paginated" className="overflow-x-auto" caption={m.forms} columns={formColumns} rows={[...r.forms].sort((a, b) => b.starts - a.starts) as FormRow[]} rowId={(f) => f.key} pageSize={10} emptyMessage={m.noData} />
          : <Muted>{m.formsEmpty}</Muted>}
      </Card>
    </div>
  );
}

/* ---------------- Crawlers ---------------- */

const KindBadge = ({ kind, m }: { kind: TrafficCrawlerKind; m: TrafficCtx['m'] }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-2 py-0.5 text-xs font-medium text-text-primary">
    <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: CRAWLER_COLOR[kind] }} />
    {trafficLabel(m, 'crawler', kind)}
  </span>
);

type BotRow = TrafficCtx['r']['crawlers']['bots'][number] & Record<string, unknown>;
type CrawledRow = TrafficCtx['r']['crawlers']['pages'][number] & Record<string, unknown>;

type GapRow = TrafficContentGapRow & Record<string, unknown>;

/** One content-gap list: what it holds (subtitle), what to do about it, and its pages (or why there are none). */
function ContentGapCard({ title, hint, todo, empty, rows, fmt, m, siteUrl }: { title: string; hint: string; todo: string; empty: string; rows: TrafficContentGapRow[] } & Pick<TrafficCtx, 'fmt' | 'm' | 'siteUrl'>) {
  const columns: Column<GapRow>[] = [
    { key: 'key', header: m.page, sortable: true, tdClass: 'min-w-[12rem]', searchValue: (p) => `${p.title} ${p.key}`, sortValue: (p) => (p.title || p.key).toLowerCase(), render: (p) => <PagePath path={p.key} title={p.title} siteUrl={siteUrl} m={m} /> },
    { key: 'aiHits', header: m.aiHits, align: 'right', sortable: true, searchable: false, render: (p) => <span className="tabular-nums">{fmt.int(p.aiHits)}</span> },
    { key: 'searchHits', header: m.searchHits, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (p) => <span className="tabular-nums">{fmt.int(p.searchHits)}</span> },
    { key: 'views', header: m.views, align: 'right', sortable: true, searchable: false, render: (p) => <span className="tabular-nums">{fmt.int(p.views)}</span> },
  ];
  return (
    <Card title={title} subtitle={hint}>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-text-secondary">{todo}</p>
        {rows.length
          ? <DataTable<GapRow> mode="paginated" className="overflow-x-auto" caption={title} columns={columns} rows={rows as GapRow[]} rowId={(p) => p.key} pageSize={10} emptyMessage={m.noData} />
          : <Muted>{empty}</Muted>}
      </div>
    </Card>
  );
}

/**
 * Content gaps: pages AI crawlers read that people don't open, and popular pages AI crawlers miss. On the Crawlers tab
 * because both lists are read against crawler hits: without crawler counts the second list would hold every popular page.
 */
function ContentGapCards({ r, fmt, m, siteUrl }: TrafficCtx) {
  const g = reportContentGaps(r);
  return (
    <div className="grid gap-4 @6xl:grid-cols-2">
      <ContentGapCard title={m.gapAiOnly} hint={m.gapAiOnlyHint} todo={m.gapAiOnlyTodo} empty={m.gapAiOnlyEmpty} rows={g.aiOnly} fmt={fmt} m={m} siteUrl={siteUrl} />
      <ContentGapCard title={m.gapHumanOnly} hint={m.gapHumanOnlyHint} todo={m.gapHumanOnlyTodo} empty={m.gapHumanOnlyEmpty} rows={g.humanOnly} fmt={fmt} m={m} siteUrl={siteUrl} />
    </div>
  );
}

/** Crawlers: every bot with its kind, operator, hits and pages; hits per day by kind; the pages crawled most; content gaps. */
export function TrafficCrawlersTab({ r, fmt, m, locale, siteUrl }: TrafficCtx) {
  const c = r.crawlers;
  if (!c.bots.length && !c.days.some((d) => CRAWLER_KINDS.some((k) => d[k] > 0))) {
    return <Muted>{m.crawlersEmpty}</Muted>;
  }
  const totals = crawlerTotals(c);
  const series: Series[] = CRAWLER_KINDS.map((k) => ({ id: k, name: trafficLabel(m, 'crawler', k), color: CRAWLER_COLOR[k], data: c.days.map((d) => ({ x: d.date, y: d[k] })) }));
  const botColumns: Column<BotRow>[] = [
    { key: 'key', header: m.bot, sortable: true, render: (b) => <span className="font-medium text-text-primary">{b.key}</span> },
    { key: 'kind', header: m.kind, sortable: true, searchValue: (b) => trafficLabel(m, 'crawler', b.kind), render: (b) => <KindBadge kind={b.kind} m={m} /> },
    { key: 'operator', header: m.operator, sortable: true, hideBelow: 'md', render: (b) => b.operator || '–' },
    { key: 'hits', header: m.hits, align: 'right', sortable: true, searchable: false, render: (b) => <span className="tabular-nums">{fmt.int(b.hits)}</span> },
    { key: 'share', header: m.share, align: 'right', sortable: true, searchable: false, sortValue: (b) => b.hits, hideBelow: 'md', render: (b) => <span className="tabular-nums">{fmt.share(shareOf(b.hits, totals.total))}</span> },
    { key: 'pages', header: m.pagesCount, align: 'right', sortable: true, searchable: false, render: (b) => <span className="tabular-nums">{fmt.int(b.pages)}</span> },
  ];
  const pageColumns: Column<CrawledRow>[] = [
    { key: 'key', header: m.page, sortable: true, tdClass: 'min-w-[12rem]', render: (p) => <PagePath path={p.key} siteUrl={siteUrl} m={m} /> },
    { key: 'hits', header: m.hits, align: 'right', sortable: true, searchable: false, render: (p) => <span className="tabular-nums">{fmt.int(p.hits)}</span> },
    { key: 'bots', header: m.crawledBy, tdClass: 'min-w-[12rem]', searchValue: (p) => p.bots.map((b) => b.key).join(' '), render: (p) => <Chips label={m.crawledBy} items={[...p.bots].sort((a, b) => b.hits - a.hits).map((b) => ({ key: b.key, text: `${b.key} · ${fmt.int(b.hits)}` }))} /> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-secondary">{m.crawlersHint}</p>
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-5">
        {(['total', ...CRAWLER_KINDS] as const).map((k) => (
          <div key={k} className="flex flex-col gap-1 rounded-xl border border-border bg-surface-raised px-4 py-3" title={k === 'fetch' ? m.crawlerFetchHint : undefined}>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
              {k !== 'total' && <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: CRAWLER_COLOR[k] }} />}
              {k === 'total' ? m.hits : trafficLabel(m, 'crawler', k)}
              {k === 'fetch' && <span className="sr-only">{m.crawlerFetchHint}</span>}
            </span>
            <span className="text-2xl font-bold tabular-nums text-text-primary">{fmt.int(totals[k])}</span>
          </div>
        ))}
      </div>
      <Card title={m.crawlersPerDay}>
        {c.days.length ? (
          <div className="flex flex-col gap-3">
            <LineChart curve="linear" series={series} xAxis="time" locale={locale} height={240} showLegend legendValues={['total']} yFormat={fmt.int} yMin={0} ariaLabel={m.crawlersPerDay} />
            <TableToggle label={m.showTable}>
              <NumbersTable caption={m.crawlersPerDay} head={[m.date, ...CRAWLER_KINDS.map((k) => trafficLabel(m, 'crawler', k))]} rows={c.days.map((d) => ({ key: d.date, cells: [fmt.date(d.date), ...CRAWLER_KINDS.map((k) => fmt.int(d[k]))] }))} />
            </TableToggle>
          </div>
        ) : <Muted>{m.noData}</Muted>}
      </Card>
      <div className="grid gap-4 @6xl:grid-cols-2">
        <Card title={m.crawlers}>
          <DataTable<BotRow> mode="paginated" className="overflow-x-auto" caption={m.crawlers} columns={botColumns} rows={[...c.bots].sort((a, b) => b.hits - a.hits) as BotRow[]} rowId={(b) => b.key} searchable pageSize={10} searchPlaceholder={m.searchPlaceholder} emptyMessage={m.noData} />
        </Card>
        <Card title={m.crawledPages}>
          <DataTable<CrawledRow> mode="paginated" className="overflow-x-auto" caption={m.crawledPages} columns={pageColumns} rows={[...c.pages].sort((a, b) => b.hits - a.hits) as CrawledRow[]} rowId={(p) => p.key} pageSize={10} emptyMessage={m.noData} />
        </Card>
      </div>
      <ContentGapCards r={r} fmt={fmt} m={m} locale={locale} siteUrl={siteUrl} />
    </div>
  );
}

/* ---------------- Performance ---------------- */

const ratingLabels = (m: TrafficCtx['m']): VitalRatingLabels => ({ good: m.ratingGood, 'needs-improvement': m.ratingNeedsImprovement, poor: m.ratingPoor });
const formFactorLabel = (ff: VitalFormFactor, m: TrafficCtx['m']) => (ff === 'phone' ? m.phone : ff === 'desktop' ? m.desktop : m.allDevices);

function VitalCell({ metric, p75, vf, labels }: { metric: VitalMetric; p75: number | undefined; vf: VitalsFormat; labels: VitalRatingLabels }) {
  const rating = vitalRating(metric, p75);
  if (rating === null || p75 === undefined) return <span className="text-text-secondary">–</span>;
  return (
    <span className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap tabular-nums text-text-primary">
      <VitalRatingIcon rating={rating} label={labels[rating]} className="h-3 w-3" />
      {vf.value(metric, p75)}
    </span>
  );
}

type VitalPageRow = TrafficVitals['pages'][number] & Record<string, unknown>;
type ErrorRow = TrafficErrorRow & Record<string, unknown>;

/** Performance: the site's real-user Web Vitals per device (tiles), per page (table) and the script errors. */
export function TrafficPerformanceTab({ r, fmt, m, locale, siteUrl }: TrafficCtx) {
  const v = r.vitals;
  const formFactors = trafficVitalsFormFactors(v);
  const [chosen, setChosen] = useState<VitalFormFactor | null>(null);
  const ff = chosen && formFactors.includes(chosen) ? chosen : formFactors[0];
  const vf = vitalsFormat(locale);
  const labels = ratingLabels(m);
  const metrics = ff ? v.site[ff] : undefined;
  const pageColumns: Column<VitalPageRow>[] = [
    { key: 'key', header: m.page, sortable: true, tdClass: 'min-w-[12rem]', render: (p) => <PagePath path={p.key} siteUrl={siteUrl} m={m} /> },
    { key: 'samples', header: m.samples, align: 'right', sortable: true, searchable: false, render: (p) => <span className="tabular-nums">{fmt.int(p.samples)}</span> },
    ...VITAL_METRICS.map((k): Column<VitalPageRow> => ({
      key: k,
      header: <abbr title={m[k]} className="no-underline">{VITAL_ABBR[k]}</abbr>,
      align: 'right',
      sortable: true,
      searchable: false,
      hideBelow: CORE_VITALS.includes(k) ? undefined : 'md',
      sortValue: (p) => p.metrics?.[k]?.p75 ?? null,
      render: (p) => <VitalCell metric={k} p75={p.metrics?.[k]?.p75} vf={vf} labels={labels} />,
    })),
  ];
  const errorColumns: Column<ErrorRow>[] = [
    { key: 'key', header: m.message, sortable: true, tdClass: 'min-w-[14rem]', render: (e) => <code className="break-words font-mono text-xs text-text-primary">{e.key}</code> },
    { key: 'count', header: m.count, align: 'right', sortable: true, searchable: false, render: (e) => <span className="tabular-nums">{fmt.int(e.count)}</span> },
    { key: 'pages', header: m.onPages, tdClass: 'min-w-[10rem]', searchValue: (e) => e.pages.map((p) => p.key).join(' '), render: (e) => <Chips label={m.onPages} items={[...e.pages].sort((a, b) => b.count - a.count).map((p) => ({ key: p.key, text: `${p.key} · ${fmt.int(p.count)}` }))} /> },
  ];
  return (
    <div className="flex flex-col gap-4">
      {ff ? (
        <Card
          title={m.vitalsTitle}
          subtitle={fillInsights(m.vitalsHint, { count: fmt.int(v.samples) })}
          headerRight={formFactors.length > 1 ? (
            <div role="group" aria-label={m.formFactor}>
              <ButtonGroup size="xs" value={ff} onChange={(x) => setChosen(x as VitalFormFactor)} items={formFactors.map((f) => ({ value: f, label: formFactorLabel(f, m) }))} />
            </div>
          ) : undefined}
        >
          <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-5">
            {VITAL_METRICS.map((k) => {
              const x = metrics?.[k];
              return (
                <InsightsVitalTile
                  key={k}
                  abbr={VITAL_ABBR[k]}
                  name={m[k]}
                  value={x ? vf.value(k, x.p75) : undefined}
                  rating={x ? vitalRating(k, x.p75) : null}
                  shares={x}
                  labels={labels}
                  formatShare={vf.share}
                  caption={m.p75}
                  coreLabel={CORE_VITALS.includes(k) ? m.coreVital : undefined}
                  notEnoughData={m.notEnoughData}
                />
              );
            })}
          </div>
        </Card>
      ) : (
        <EmptyState icon={<FontAwesomeIcon icon={faGaugeHigh} aria-hidden="true" />} title={m.notEnoughData} description={m.vitalsEmpty} />
      )}
      {v.pages.length > 0 && (
        <Card title={m.vitalsPages}>
          <div className="flex flex-col gap-3">
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary" aria-label={m.ratingLegend}>
              {VITAL_RATINGS.map((x) => <li key={x} className="inline-flex items-center gap-1.5"><VitalRatingIcon rating={x} className="h-3 w-3" />{labels[x]}</li>)}
            </ul>
            <DataTable<VitalPageRow> mode="paginated" className="overflow-x-auto" caption={m.vitalsPages} columns={pageColumns} rows={[...v.pages].sort((a, b) => b.samples - a.samples) as VitalPageRow[]} rowId={(p) => p.key} searchable pageSize={10} searchPlaceholder={m.searchPlaceholder} emptyMessage={m.noData} />
          </div>
        </Card>
      )}
      <Card title={m.scriptErrors}>
        {r.errors.length
          ? <DataTable<ErrorRow> mode="paginated" className="overflow-x-auto" caption={m.scriptErrors} columns={errorColumns} rows={[...r.errors].sort((a, b) => b.count - a.count) as ErrorRow[]} rowId={(e) => e.key} pageSize={10} emptyMessage={m.noData} />
          : <Muted>{m.scriptErrorsEmpty}</Muted>}
      </Card>
    </div>
  );
}
