'use client';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowTrendDown, faArrowTrendUp, faArrowsRotate, faBullseye, faCircleCheck, faEnvelope, faLinkSlash, faSatelliteDish, faStethoscope, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { ButtonGroup } from '@/modules/ui/ButtonGroup';
import { Callout } from '@/modules/ui/Callout';
import { Card } from '@/modules/ui/Card';
import { EmptyState } from '@/modules/ui/EmptyState';
import { LineChart } from '@/modules/ui/Chart/charts/LineChart';
import type { Series } from '@/modules/ui/Chart/types';
import { fillInsights } from '../insights/messages';
import type { TrafficAlertRow } from './types';
import { CountryName, KpiTiles, Muted, NumbersTable, PagePath, ShareBars, TableToggle, type TrafficCtx, type TrafficKpi } from './parts';
import { TrafficHeatmap } from './TrafficHeatmap';
import { TrafficVisitorsCard } from './TrafficVisitors';
import { TrafficChangeCard, driverText, signedInt } from './TrafficChange';
import { CHANNEL_COLOR, COMPARISON_COLOR, TRAFFIC_SERIES_COLOR, checkProblemText, comparisonPoints, coverageStart, hasComparison, shareOf, todayProjection, trafficLabel, vsCompare } from './trafficReport';

/** Live: who is on the site in the last `windowMinutes`, their pages, countries and sources, and the latest visitors one by one. */
export function TrafficLiveTab({ r, fmt, m, siteUrl, onLiveRefresh, refreshing }: TrafficCtx & { onLiveRefresh?: () => void; refreshing?: boolean }) {
  const live = r.live;
  if (!live) return <EmptyState icon={<FontAwesomeIcon icon={faSatelliteDish} aria-hidden="true" />} title={m.liveOff} description={m.liveOffDescription} />;
  const total = live.visitors;
  const rows = <T extends { key: string; visitors: number }>(list: T[], label: (x: T) => React.ReactNode, color?: (x: T) => string) =>
    [...list].sort((a, b) => b.visitors - a.visitors).map((x) => ({ key: x.key || '-', label: label(x), value: x.visitors, share: shareOf(x.visitors, total), color: color?.(x) }));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-raised px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="relative inline-flex h-3 w-3" aria-hidden="true">
            {total > 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />}
            <span className={cn('relative inline-flex h-3 w-3 rounded-full', total > 0 ? 'bg-success' : 'bg-text-disabled')} />
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-text-secondary">{m.liveNow}</span>
            <span className="text-3xl font-bold tabular-nums text-text-primary" aria-live="polite">{fmt.int(total)}</span>
            <span className="text-xs text-text-secondary">{fillInsights(m.liveWindow, { minutes: live.windowMinutes })}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-xs text-text-secondary">{fillInsights(m.liveUpdated, { date: fmt.dateTime(live.at) })}</span>
          {onLiveRefresh && (
            <Button variant="outline" size="xs" onClick={onLiveRefresh} loading={refreshing} disabled={refreshing} iconLeft={<FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" />}>
              {m.liveRefresh}
            </Button>
          )}
        </div>
      </div>
      {total === 0 ? (
        <Muted>{m.liveNobody}</Muted>
      ) : (
        <div className="grid gap-4 @4xl:grid-cols-3">
          <Card title={m.livePages}>
            <ShareBars rows={rows(live.pages, (x) => <PagePath path={x.key} siteUrl={siteUrl} m={m} />)} fmt={fmt} emptyText={m.noData} ariaLabel={m.livePages} />
          </Card>
          <Card title={m.liveCountries}>
            <ShareBars rows={rows(live.countries, (x) => <CountryName code={x.key} fmt={fmt} m={m} />)} fmt={fmt} emptyText={m.noData} ariaLabel={m.liveCountries} />
          </Card>
          <Card title={m.liveSources}>
            <ShareBars
              rows={rows(live.sources, (x) => <span className="flex flex-col"><span>{x.channel === 'direct' ? trafficLabel(m, 'channel', 'direct') : x.key}</span><span className="text-xs text-text-secondary">{trafficLabel(m, 'channel', x.channel)}</span></span>, (x) => CHANNEL_COLOR[x.channel])}
              fmt={fmt}
              emptyText={m.noData}
              ariaLabel={m.liveSources}
            />
          </Card>
        </div>
      )}
      {live.visits && <TrafficVisitorsCard visits={live.visits} fmt={fmt} m={m} siteUrl={siteUrl} />}
      <p className="text-xs text-text-secondary">{m.liveHint}</p>
    </div>
  );
}

const ALERT_ICON = { spike: faArrowTrendUp, drop: faArrowTrendDown, notfound: faLinkSlash, stopped: faTriangleExclamation, recovered: faCircleCheck, goal: faBullseye, check: faStethoscope } as const;
const ALERT_TONE = { spike: 'text-info', drop: 'text-warning', notfound: 'text-warning', stopped: 'text-warning', recovered: 'text-success', goal: 'text-warning', check: 'text-error' } as const;

/**
 * An alert's line: its kind's own words (`alertLine_<kind>`) or the general "value against expected". A failed counting
 * check fills `{problem}` with the problem's sentence (its `value` is the counting address's HTTP status).
 */
export function alertLine(m: TrafficCtx['m'], a: TrafficAlertRow, fmt: TrafficCtx['fmt']): string {
  const own = (m as Record<string, string>)[`alertLine_${a.kind}`]
  const vars = {
    value: fmt.int(a.value), expected: fmt.int(a.expected), goal: trafficLabel(m, 'goal', a.subject),
    problem: a.kind === 'check' ? checkProblemText(m, { code: a.value, blocker: a.blocker }, a.subject) : '',
  }
  return fillInsights(typeof own === 'string' && own !== '' ? own : m.alertLine, vars)
}

/**
 * What moved an alert's sessions ("mostly Search +60, google.com +58, /pricing/ +45"), '' without drivers (an older
 * host may send none).
 */
export function alertMostly(m: TrafficCtx['m'], a: Partial<Pick<TrafficAlertRow, 'drivers'>>, fmt: TrafficCtx['fmt']): string {
  const list = (a.drivers ?? []).map((d) => `${driverText({ ...d, label: '' }, m, fmt)} ${signedInt(fmt, d.delta)}`)
  return list.length ? fillInsights(m.alertMostly, { list: list.join(', ') }) : ''
}

function AlertList({ alerts, fmt, m }: { alerts: TrafficAlertRow[]; fmt: TrafficCtx['fmt']; m: TrafficCtx['m'] }) {
  if (!alerts.length) {
    return (
      <p className="flex items-center gap-2 text-sm text-text-secondary">
        <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 text-success" aria-hidden="true" />
        {m.alertsEmpty}
      </p>
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-border">
      {[...alerts].sort((a, b) => b.date.localeCompare(a.date)).map((a) => {
        const mostly = alertMostly(m, a, fmt);
        return (
          <li key={`${a.date}-${a.kind}-${a.subject}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0 text-sm">
            <span className="inline-flex items-center gap-2 font-medium text-text-primary">
              <FontAwesomeIcon icon={ALERT_ICON[a.kind]} className={cn('h-3.5 w-3.5', ALERT_TONE[a.kind])} aria-hidden="true" />
              {trafficLabel(m, 'alert', a.kind)}
            </span>
            <span className="tabular-nums text-text-secondary">{fmt.date(a.date)}</span>
            <span className="tabular-nums text-text-primary">{alertLine(m, a, fmt)}</span>
            {mostly !== '' && <span className="text-text-secondary">{mostly}</span>}
            <span className="ms-auto inline-flex items-center gap-1 text-xs text-text-secondary">
              <FontAwesomeIcon icon={faEnvelope} className="h-3 w-3" aria-hidden="true" />
              {a.notified ? m.alertNotified : m.alertNotNotified}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

type DayMetric = 'visitors' | 'sessions' | 'views';

/**
 * Overview: KPI tiles, "Why sessions rose / fell" for a notable change (`TrafficChangeCard`), the daily chart (with the comparison period's line, dashed), the weekday × hour heat map and the
 * alerts. Without a comparison (`compare` none) the tiles carry no change; when the comparison period reaches back
 * before counting began (`previousCoverage` below 1) a note says why there is none.
 */
export function TrafficOverviewTab({ r, fmt, m, locale, siteUrl }: TrafficCtx) {
  const [metric, setMetric] = useState<DayMetric>('visitors');
  const t = r.totals;
  const compare = r.compare ?? 'previous';
  const noCompare = compare === 'none';
  const p = noCompare ? {} : r.previousTotals ?? {};
  const kpis: TrafficKpi[] = [
    { key: 'visitors', label: m.visitors, value: fmt.int(t.visitors), current: t.visitors, previous: p.visitors },
    { key: 'sessions', label: m.sessions, value: fmt.int(t.sessions), current: t.sessions, previous: p.sessions },
    { key: 'views', label: m.views, value: fmt.int(t.views), current: t.views, previous: p.views },
    { key: 'vps', label: m.viewsPerSession, value: fmt.decimal(t.viewsPerSession), current: t.viewsPerSession, previous: p.viewsPerSession },
    { key: 'bounce', label: m.bounceRate, value: fmt.percent(t.bounceRate), current: t.bounceRate, previous: p.bounceRate, lowerIsBetter: true },
    { key: 'time', label: m.avgTime, value: fmt.duration(t.avgEngagedSeconds), current: t.avgEngagedSeconds, previous: p.avgEngagedSeconds },
  ];
  if (t.returningShare !== null && t.returningShare !== undefined) {
    kpis.push({ key: 'returning', label: m.returningShare, value: fmt.percent(t.returningShare), current: t.returningShare, previous: p.returningShare ?? undefined });
  }
  const label = { visitors: m.visitors, sessions: m.sessions, views: m.views }[metric];
  const title = fillInsights(m.metricPerDay, { metric: label });
  // Today is not over: the solid line ends on the last full day and a dashed one runs on to today's estimate.
  const est = todayProjection(r.days, r.today, metric);
  const solidDays = est ? r.days.slice(0, -1) : r.days;
  const series: Series[] = [{ id: metric, name: label, color: TRAFFIC_SERIES_COLOR, data: solidDays.map((d) => ({ x: d.date, y: d[metric] })) }];
  const prevDays = noCompare ? [] : r.previousDays ?? [];
  const points = prevDays.length ? comparisonPoints(r.days, prevDays, metric, r.previousCoverage ?? 1) : [];
  if (points.length) {
    series.push({
      id: `${metric}-prev`,
      name: m.comparisonSeries,
      color: COMPARISON_COLOR,
      lineStyle: 'dashed',
      data: points.map((pt) => ({ x: pt.date, y: pt.value, label: pt.value === null ? undefined : `${fmt.int(pt.value)} · ${fmt.date(pt.prevDate)}` })),
    });
  }
  if (est) {
    series.push({
      id: `${metric}-today`,
      name: m.todayEstimate,
      color: TRAFFIC_SERIES_COLOR,
      lineStyle: 'dashed',
      showPoints: !est.from,
      data: [
        ...(est.from ? [{ x: est.from.date, y: est.from.value, tooltip: false }] : []),
        { x: est.date, y: est.value, label: fillInsights(m.todayEstimateValue, { estimate: fmt.int(est.value), soFar: fmt.int(est.soFar) }) },
      ],
    });
  }
  const prevAt = new Map(points.map((pt) => [pt.date, pt]));
  return (
    <div className="flex flex-col gap-4">
      <KpiTiles items={kpis} fmt={fmt} m={{ ...m, vsPrevious: vsCompare(m, compare) }} noCompare={noCompare} />
      {!noCompare && (r.previousCoverage ?? 1) < 1 && (
        <Callout variant="info" title={null}>{fillInsights(m.coveragePartial, { date: fmt.date(coverageStart(r)) })}</Callout>
      )}
      {(t.returningShare === null || t.returningShare === undefined) && (t.sessions ?? 0) > 0 && (
        <Callout variant="info" title={null}>{r.cookieConsent ? m.returningNoData : m.returningNoConsent}</Callout>
      )}
      {hasComparison(r) && r.change?.notable && <TrafficChangeCard change={r.change} r={r} fmt={fmt} m={m} locale={locale} siteUrl={siteUrl} />}
      <Card
        title={title}
        headerRight={
          <div role="group" aria-label={m.chooseMetric}>
            <ButtonGroup size="xs" value={metric} onChange={(v) => setMetric(v as DayMetric)} items={[{ value: 'visitors', label: m.visitors }, { value: 'sessions', label: m.sessions }, { value: 'views', label: m.views }]} />
          </div>
        }
      >
        {r.days.some((d) => (d.visitors ?? 0) > 0 || (d.sessions ?? 0) > 0 || (d.views ?? 0) > 0) ? (
          <div className="flex flex-col gap-3">
            <LineChart curve="linear" series={series} xAxis="time" locale={locale} height={260} showLegend={points.length > 0 || est !== null} yFormat={fmt.int} yMin={0} ariaLabel={title} />
            <TableToggle label={m.showTable}>
              <NumbersTable
                caption={m.perDay}
                head={[m.date, m.visitors, m.sessions, m.views, ...(points.length ? [`${m.comparisonSeries} (${label})`] : []), ...(est ? [`${m.todayEstimate} (${label})`] : [])]}
                rows={r.days.map((d) => {
                  const pt = prevAt.get(d.date);
                  const cmp = pt ? [pt.value === null ? '–' : `${fmt.int(pt.value)} · ${fmt.date(pt.prevDate)}`] : points.length ? ['–'] : [];
                  const today = est ? [d.date === est.date ? fmt.int(est.value) : '–'] : [];
                  const day = est && d.date === est.date ? `${fmt.date(d.date)} (${m.todaySoFar})` : fmt.date(d.date);
                  return { key: d.date, cells: [day, fmt.int(d.visitors), fmt.int(d.sessions), fmt.int(d.views), ...cmp, ...today] };
                })}
              />
            </TableToggle>
          </div>
        ) : (
          <Muted>{m.noData}</Muted>
        )}
      </Card>
      <div className="grid gap-4 @6xl:grid-cols-[3fr_2fr]">
        <Card title={m.hoursTitle}>
          {r.hours.some((row) => row.some((v) => v > 0)) ? <TrafficHeatmap hours={r.hours} fmt={fmt} m={m} /> : <Muted>{m.noData}</Muted>}
        </Card>
        <Card title={m.alerts}>
          <AlertList alerts={r.alerts} fmt={fmt} m={m} />
        </Card>
      </div>
    </div>
  );
}
