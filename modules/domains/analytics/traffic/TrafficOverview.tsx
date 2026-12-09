'use client';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowTrendDown, faArrowTrendUp, faArrowsRotate, faBullseye, faCircleCheck, faEnvelope, faLinkSlash, faSatelliteDish, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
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
import { CHANNEL_COLOR, TRAFFIC_SERIES_COLOR, shareOf, trafficLabel } from './trafficReport';

/** Live: who is on the site in the last `windowMinutes`, their pages, countries and sources. */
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
      <p className="text-xs text-text-secondary">{m.liveHint}</p>
    </div>
  );
}

const ALERT_ICON = { spike: faArrowTrendUp, drop: faArrowTrendDown, notfound: faLinkSlash, stopped: faTriangleExclamation, recovered: faCircleCheck, goal: faBullseye } as const;
const ALERT_TONE = { spike: 'text-info', drop: 'text-warning', notfound: 'text-warning', stopped: 'text-warning', recovered: 'text-success', goal: 'text-warning' } as const;

/** An alert's line: its kind's own words (`alertLine_<kind>`) or the general "value against expected". */
export function alertLine(m: TrafficCtx['m'], a: TrafficAlertRow, fmt: TrafficCtx['fmt']): string {
  const own = (m as Record<string, string>)[`alertLine_${a.kind}`]
  const vars = { value: fmt.int(a.value), expected: fmt.int(a.expected), goal: trafficLabel(m, 'goal', a.subject) }
  return fillInsights(typeof own === 'string' && own !== '' ? own : m.alertLine, vars)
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
      {[...alerts].sort((a, b) => b.date.localeCompare(a.date)).map((a) => (
        <li key={`${a.date}-${a.kind}-${a.subject}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0 text-sm">
          <span className="inline-flex items-center gap-2 font-medium text-text-primary">
            <FontAwesomeIcon icon={ALERT_ICON[a.kind]} className={cn('h-3.5 w-3.5', ALERT_TONE[a.kind])} aria-hidden="true" />
            {trafficLabel(m, 'alert', a.kind)}
          </span>
          <span className="tabular-nums text-text-secondary">{fmt.date(a.date)}</span>
          <span className="tabular-nums text-text-primary">{alertLine(m, a, fmt)}</span>
          <span className="ml-auto inline-flex items-center gap-1 text-xs text-text-secondary">
            <FontAwesomeIcon icon={faEnvelope} className="h-3 w-3" aria-hidden="true" />
            {a.notified ? m.alertNotified : m.alertNotNotified}
          </span>
        </li>
      ))}
    </ul>
  );
}

type DayMetric = 'visitors' | 'sessions' | 'views';

/** Overview: KPI tiles, the daily chart, the weekday × hour heat map and the alerts. */
export function TrafficOverviewTab({ r, fmt, m, locale }: TrafficCtx) {
  const [metric, setMetric] = useState<DayMetric>('visitors');
  const t = r.totals;
  const p = r.previousTotals ?? {};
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
  const series: Series[] = [{ id: metric, name: label, color: TRAFFIC_SERIES_COLOR, data: r.days.map((d) => ({ x: d.date, y: d[metric] })) }];
  return (
    <div className="flex flex-col gap-4">
      <KpiTiles items={kpis} fmt={fmt} m={m} />
      {(t.returningShare === null || t.returningShare === undefined) && (t.sessions ?? 0) > 0 && (
        <Callout variant="info" title={null}>{r.cookieConsent ? m.returningNoData : m.returningNoConsent}</Callout>
      )}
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
            <LineChart curve="linear" series={series} xAxis="time" locale={locale} height={260} showLegend={false} yFormat={fmt.int} yMin={0} ariaLabel={title} />
            <TableToggle label={m.showTable}>
              <NumbersTable
                caption={m.perDay}
                head={[m.date, m.visitors, m.sessions, m.views]}
                rows={r.days.map((d) => ({ key: d.date, cells: [fmt.date(d.date), fmt.int(d.visitors), fmt.int(d.sessions), fmt.int(d.views)] }))}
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
