'use client';
import { useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsRotate, faChartLine } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { EmptyState } from '@/modules/ui/EmptyState';
import { TabGroup } from '@/modules/ui/TabGroup';
import { fillInsights } from '../insights/messages';
import type { SiteTrafficReport } from './types';
import { DEFAULT_SITE_TRAFFIC_MESSAGES, type SiteTrafficMessages } from './messages';
import type { TrafficCtx } from './parts';
import { hasTraffic, trafficFormat } from './trafficReport';
import { TrafficAudienceTab } from './TrafficAudience';
import { TrafficCrawlersTab, TrafficGoalsTab, TrafficPerformanceTab } from './TrafficMore';
import { TrafficLiveTab, TrafficOverviewTab } from './TrafficOverview';
import { TrafficPagesTab } from './TrafficPages';
import { TrafficSourcesTab } from './TrafficSources';

export type SiteTrafficTab = 'live' | 'overview' | 'sources' | 'pages' | 'audience' | 'goals' | 'crawlers' | 'performance';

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
  className?: string;
};

/**
 * SiteTrafficView — the site's own visitor analytics, counted on the site with no third party: who is on the site right
 * now; visitors, sessions, page views, bounce rate and active time against the previous period with a daily chart, a
 * weekday × hour heat map and alerts; the channels and every source that sent visitors (search engines, AI assistants,
 * social networks, other sites with their landing and referring pages, campaigns); pages with reading signals, page
 * flow, missing pages, content groups and decaying pages; countries on a world map, languages and the languages asked
 * for, devices, browsers and systems; goals and forms; crawlers; real-user Web Vitals and script errors.
 * The host aggregates one `SiteTrafficReport`; this view only reads it. Every chart has its numbers in a table.
 */
export function SiteTrafficView({
  report, locale, messages, onRefresh, refreshing = false, onLiveRefresh, liveIntervalMs = 5000, liveRefreshing = false, siteUrl,
  defaultTab = 'overview', embedded = false, className,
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
          <p className="text-sm text-text-secondary">
            {fillInsights(m.rangeLine, { start: fmt.date(report.range.start), end: fmt.date(report.range.end), days: report.range.days })}
          </p>
          <p className="text-xs text-text-secondary">
            {report.generatedAt ? fillInsights(m.updated, { date: fmt.dateTime(report.generatedAt) }) : m.neverUpdated}
          </p>
        </div>
        {onRefresh && (
          <Button variant="outline" size="sm" onClick={onRefresh} loading={refreshing} disabled={refreshing} iconLeft={<FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" />}>
            {refreshing ? m.refreshing : m.refresh}
          </Button>
        )}
      </header>
      {empty ? (
        <EmptyState icon={<FontAwesomeIcon icon={faChartLine} aria-hidden="true" />} title={m.emptyTitle} description={m.emptyDescription} />
      ) : (
        <TabGroup tabs={tabs} defaultTab={defaultTab} label={m.title} lazy onTabChange={setActive} />
      )}
      <p className="text-xs text-text-secondary">{fillInsights(m.privacy, { months: report.retentionMonths })}</p>
    </section>
  );
}
