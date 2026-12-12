'use client';
import { useEffect, useId, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsRotate, faChartLine } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { ButtonGroup } from '@/modules/ui/ButtonGroup';
import { DateRangePicker, type DateRange } from '@/modules/ui/DatePicker';
import { EmptyState } from '@/modules/ui/EmptyState';
import { Popover } from '@/modules/ui/Popover';
import { Select } from '@/modules/ui/Select';
import { TabGroup } from '@/modules/ui/TabGroup';
import { fillInsights } from '../insights/messages';
import type { SiteTrafficReport, TrafficCompare } from './types';
import { DEFAULT_SITE_TRAFFIC_MESSAGES, type SiteTrafficMessages } from './messages';
import type { TrafficCtx } from './parts';
import { TRAFFIC_COMPARE_MODES, TRAFFIC_MAX_DAYS, TRAFFIC_PERIOD_DAYS, hasTraffic, trafficFormat, trafficLabel, type TrafficFormat } from './trafficReport';
import { TrafficAudienceTab } from './TrafficAudience';
import { TrafficCheckCallout } from './TrafficCheck';
import { TrafficCrawlersTab, TrafficGoalsTab, TrafficPerformanceTab } from './TrafficMore';
import { TrafficLiveTab, TrafficOverviewTab } from './TrafficOverview';
import { TrafficPagesTab } from './TrafficPages';
import { TrafficSourcesTab } from './TrafficSources';

export type SiteTrafficTab = 'live' | 'overview' | 'sources' | 'pages' | 'audience' | 'goals' | 'crawlers' | 'performance';

/** The period the reader asked for: the last `days` days ending today, or a custom `start`–`end` (Y-m-d), and the comparison. */
export type TrafficPeriod = { days: number; compare: TrafficCompare } | { start: string; end: string; compare: TrafficCompare };

export type SiteTrafficViewProps = {
  /** The report the host counted on the site itself. */
  report: SiteTrafficReport;
  /** Number, date, country and language formats (BCP 47). Default = the browser's. */
  locale?: string;
  /** Any subset of the view's words. */
  messages?: Partial<SiteTrafficMessages>;
  /** Shows "Refresh now"; the host counts again and passes the new report. */
  onRefresh?: () => void;
  refreshing?: boolean;
  /**
   * Polls the live block: called every `liveIntervalMs` while the Live tab is shown and the page is visible (and from
   * the Live tab's Refresh button). The host fetches `live` again and passes the new report.
   */
  onLiveRefresh?: () => void;
  /** Default 5 000 (5 s, near realtime); at least 5 000. */
  liveIntervalMs?: number;
  liveRefreshing?: boolean;
  /** The site's address, to link page paths (e.g. "https://example.com"). */
  siteUrl?: string;
  /** The tab shown first. Default `overview`. */
  defaultTab?: SiteTrafficTab;
  /** Inside another view (SiteInsightsView's Site tab): no title, the range line only. */
  embedded?: boolean;
  /**
   * Shows the period picker in the header: the ranges (`periodDays`), a custom range (at most 366 days, within the
   * report's `retentionMonths`) and the comparison. The host counts the new period and passes its report. Without it
   * the header is unchanged.
   */
  onPeriodChange?: (period: TrafficPeriod) => void;
  /** The period shown. Default = the report's own (its range's days and its `compare`). */
  period?: TrafficPeriod;
  /** The ranges offered, in days ending today. Default [1, 7, 28, 90, 365]. */
  periodDays?: number[];
  /** The site's today (Y-m-d): bounds the custom range. Default the browser's date, which can be a day off the site's. */
  today?: string;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');
/** A picker date (local midnight) as Y-m-d. */
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** A Y-m-d as a local-midnight Date (what the calendar selects). */
const localDay = (s: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

/**
 * The period a report shows, when the host passes none: its own dates when its range is not one of `days`, or (with
 * the site's `today`) does not end today; else that preset. Without `today` a preset length counts as the preset.
 */
export function reportPeriod(r: SiteTrafficReport, days: number[], today?: string): TrafficPeriod {
  const compare = r.compare ?? 'previous';
  const current = !today || r.range.end === today;
  return current && days.includes(r.range.days) ? { days: r.range.days, compare } : { start: r.range.start, end: r.range.end, compare };
}

/** The header's line: the range, and what it is compared with (`compare`). */
function rangeLine(r: SiteTrafficReport, m: SiteTrafficMessages, fmt: TrafficFormat): string {
  const vars = { start: fmt.date(r.range.start), end: fmt.date(r.range.end), days: r.range.days };
  const compare = r.compare ?? 'previous';
  if (compare === 'none' || !r.previousRange) return fillInsights(m.rangeLineNone, vars);
  if (compare === 'previous') return fillInsights(m.rangeLine, vars);
  return fillInsights(m.rangeLineCompare, { ...vars, prevStart: fmt.date(r.previousRange.start), prevEnd: fmt.date(r.previousRange.end) });
}

/** The period picker: the ranges (kui ButtonGroup), a custom range (DateRangePicker in a Popover) and the comparison. */
function PeriodPicker({ r, m, locale, period, days, today: siteToday, onChange }: {
  r: SiteTrafficReport; m: SiteTrafficMessages; locale?: string; period: TrafficPeriod; days: number[]; today?: string; onChange: (p: TrafficPeriod) => void;
}) {
  const custom = 'start' in period;
  const selectId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>({ start: null, end: null });
  const today = (siteToday && localDay(siteToday)) || new Date();
  const max = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const min = new Date(today.getFullYear(), today.getMonth() - r.retentionMonths, 1);
  // Month-end safe: Mar 31 minus one month is the last day of February.
  min.setDate(Math.min(today.getDate(), new Date(min.getFullYear(), min.getMonth() + 1, 0).getDate()));
  const openCustom = (next: boolean) => {
    if (next) setDraft({ start: localDay(custom ? period.start : r.range.start), end: localDay(custom ? period.end : r.range.end) });
    setOpen(next);
  };
  const apply = () => {
    if (!draft.start || !draft.end) return;
    let start = draft.start;
    const end = draft.end;
    // At most TRAFFIC_MAX_DAYS days: the start moves up (the host clamps the same way).
    const earliest = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (TRAFFIC_MAX_DAYS - 1));
    if (start < earliest) start = earliest;
    setOpen(false);
    onChange({ start: isoDay(start), end: isoDay(end), compare: period.compare });
  };
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div role="group" aria-label={m.range}>
        <ButtonGroup
          size="xs"
          value={custom ? '' : String(period.days)}
          onChange={(v) => onChange({ days: Number(v), compare: period.compare })}
          items={days.map((d) => ({ value: String(d), label: fillInsights(d === 1 ? m.rangeDay : m.rangeDays, { days: d }) }))}
        />
      </div>
      <Popover
        open={open}
        onOpenChange={openCustom}
        trigger={<Button variant="outline" size="xs" selected={custom} aria-haspopup="dialog">{m.customRange}</Button>}
      >
        <div className="flex flex-col gap-3 p-3">
          <DateRangePicker
            label={`${m.customFrom} – ${m.customTo}`}
            hint={fillInsights(m.customHint, { months: r.retentionMonths })}
            value={draft}
            onChange={setDraft}
            min={min}
            max={max}
            locale={locale?.toLowerCase().startsWith('tr') ? 'tr' : 'en'}
          />
          <div className="flex justify-end">
            <Button size="xs" onClick={apply} disabled={!draft.start || !draft.end}>{m.customApply}</Button>
          </div>
        </div>
      </Popover>
      <Select
        id={`${selectId}-compare`}
        label={m.compareLabel}
        className="min-w-40"
        value={period.compare}
        onChange={(e) => onChange({ ...period, compare: e.target.value as TrafficCompare })}
        options={TRAFFIC_COMPARE_MODES.map((c) => ({ value: c, label: trafficLabel(m, 'compare', c) }))}
      />
    </div>
  );
}

/**
 * SiteTrafficView — the site's own visitor analytics, counted on the site with no third party: who is on the site right
 * now; visitors, sessions, page views, bounce rate and active time against the previous period with a daily chart, a
 * weekday × hour heat map and alerts; the channels and every source that sent visitors (search engines, AI assistants,
 * social networks, other sites with their landing and referring pages, campaigns); pages with reading signals, page
 * flow, missing pages, content groups and decaying pages; countries on a world map, languages and the languages asked
 * for, devices, browsers and systems; goals and forms; crawlers; real-user Web Vitals and script errors. A failed
 * counting self-test (`report.check`) shows as a callout above the tabs, also before the first visit.
 * The host aggregates one `SiteTrafficReport`; this view only reads it. Every chart has its numbers in a table.
 */
export function SiteTrafficView({
  report, locale, messages, onRefresh, refreshing = false, onLiveRefresh, liveIntervalMs = 5000, liveRefreshing = false, siteUrl,
  defaultTab = 'overview', embedded = false, onPeriodChange, period, periodDays = [...TRAFFIC_PERIOD_DAYS], today, className,
}: SiteTrafficViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SITE_TRAFFIC_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => trafficFormat(locale), [locale]);
  const [active, setActive] = useState<string>(defaultTab);

  // Poll the live block only while its tab is shown and the page is visible.
  useEffect(() => {
    if (active !== 'live' || !onLiveRefresh) return;
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') onLiveRefresh();
    }, Math.max(5000, liveIntervalMs));
    return () => clearInterval(id);
  }, [active, onLiveRefresh, liveIntervalMs]);

  const ctx: TrafficCtx = { r: report, fmt, m, locale, siteUrl };
  const empty = !hasTraffic(report);
  const tabs = [
    { id: 'live', label: m.tabLive, content: <TrafficLiveTab {...ctx} onLiveRefresh={onLiveRefresh} refreshing={liveRefreshing} /> },
    { id: 'overview', label: m.tabOverview, content: <TrafficOverviewTab {...ctx} /> },
    { id: 'sources', label: m.tabSources, content: <TrafficSourcesTab {...ctx} /> },
    { id: 'pages', label: m.tabPages, content: <TrafficPagesTab {...ctx} /> },
    { id: 'audience', label: m.tabAudience, content: <TrafficAudienceTab {...ctx} /> },
    { id: 'goals', label: m.tabGoals, content: <TrafficGoalsTab {...ctx} /> },
    { id: 'crawlers', label: m.tabCrawlers, content: <TrafficCrawlersTab {...ctx} /> },
    { id: 'performance', label: m.tabPerformance, content: <TrafficPerformanceTab {...ctx} /> },
  ];
  const Heading = embedded ? 'h3' : 'h2';

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.title}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <Heading className={cn('font-bold text-text-primary', embedded ? 'sr-only' : 'text-xl')}>{m.title}</Heading>
          <p className="text-sm text-text-secondary">{rangeLine(report, m, fmt)}</p>
          <p className="text-xs text-text-secondary">
            {report.generatedAt ? fillInsights(m.updated, { date: fmt.dateTime(report.generatedAt) }) : m.neverUpdated}
          </p>
        </div>
        {(onPeriodChange || onRefresh) && (
          <div className="flex flex-wrap items-end gap-3">
            {onPeriodChange && (
              <PeriodPicker r={report} m={m} locale={locale} days={periodDays} onChange={onPeriodChange} today={today} period={period ?? reportPeriod(report, periodDays, today)} />
            )}
            {onRefresh && (
              <Button variant="outline" size="sm" onClick={onRefresh} loading={refreshing} disabled={refreshing} iconLeft={<FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" />}>
                {refreshing ? m.refreshing : m.refresh}
              </Button>
            )}
          </div>
        )}
      </header>
      <TrafficCheckCallout check={report.check} m={m} fmt={fmt} />
      {empty ? (
        <EmptyState icon={<FontAwesomeIcon icon={faChartLine} aria-hidden="true" />} title={m.emptyTitle} description={m.emptyDescription} />
      ) : (
        <TabGroup tabs={tabs} defaultTab={defaultTab} label={m.title} lazy onTabChange={setActive} />
      )}
      <p className="text-xs text-text-secondary">{fillInsights(m.privacy, { months: report.retentionMonths })}</p>
    </section>
  );
}
