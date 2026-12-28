'use client';
import type { ShowcaseComponent } from '../showcase.types';
import { SiteInsightsView } from '@/modules/domains/analytics/insights/SiteInsightsView';
import { InsightsKpiTile } from '@/modules/domains/analytics/insights/InsightsKpiTile';
import { InsightsSourceBadge } from '@/modules/domains/analytics/insights/InsightsSourceBadge';
import { InsightsVitalTile } from '@/modules/domains/analytics/insights/InsightsVitalTile';
import { demoInsightsSnapshot } from '@/modules/domains/analytics/insights/demo';
import { useState } from 'react';
import { SecuritySummaryView } from '@/modules/domains/analytics/security/SecuritySummaryView';
import { SecurityStatusLine } from '@/modules/domains/analytics/security/SecurityStatusLine';
import { SecurityBreakdown } from '@/modules/domains/analytics/security/SecurityBreakdown';
import { demoSecuritySnapshot } from '@/modules/domains/analytics/security/demo';
import { shareRows } from '@/modules/domains/analytics/security/summary';
import { insightsFormat } from '@/modules/domains/analytics/insights/format';
import { SecurityActivityView } from '@/modules/domains/analytics/security/SecurityActivityView';
import { SecurityScansView } from '@/modules/domains/analytics/security/SecurityScansView';
import { SecurityBlockingView, type SecurityBlockingValue } from '@/modules/domains/analytics/security/SecurityBlockingView';
import { SecurityFleetView } from '@/modules/domains/analytics/security/SecurityFleetView';
import { SecurityFirewallView } from '@/modules/domains/analytics/security/SecurityFirewallView';
import { SecurityBackupsView } from '@/modules/domains/analytics/security/SecurityBackupsView';
import { demoSecurityActivity, demoSecurityBackups, demoSecurityBlocking, demoSecurityFirewall, demoSecurityFleet, demoSecurityScans } from '@/modules/domains/analytics/security/toolsDemo';

/** The summary with its range buttons wired (the demo only rebuilds the snapshot for the chosen length). */
function SecuritySummaryDemo() {
  const [days, setDays] = useState(30);
  return (
    <SecuritySummaryView
      snapshot={demoSecuritySnapshot({ days, open: 'health' })}
      locale="en-US"
      rangeOptions={[7, 30, 90]}
      onRangeChange={setDays}
    />
  );
}

/** Scan now wired: the demo pretends to scan for a moment and comes back clean. */
function SecurityScansDemo() {
  const [scanning, setScanning] = useState(false);
  const [clean, setClean] = useState(false);
  return (
    <SecurityScansView
      scans={demoSecurityScans({ findings: !clean })}
      locale="en-US"
      scanning={scanning}
      onScan={() => {
        setScanning(true);
        setTimeout(() => {
          setScanning(false);
          setClean(true);
        }, 1200);
      }}
    />
  );
}

/** Save wired: shows what the host would receive. */
function SecurityBlockingDemo() {
  const [saved, setSaved] = useState<SecurityBlockingValue | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <SecurityBlockingView blocking={demoSecurityBlocking()} locale="en-US" onSave={setSaved} />
      {saved && <pre className="overflow-x-auto rounded-md bg-surface-sunken p-3 text-xs text-text-primary">{JSON.stringify(saved, null, 2)}</pre>}
    </div>
  );
}

const VITAL_LABELS = { good: 'Good', 'needs-improvement': 'Needs improvement', poor: 'Poor' } as const;
const share = (f: number) => `${Math.round(f * 100)}%`;
import { SearchReportView } from '@/modules/domains/analytics/search/SearchReportView';
import { SearchQueryTable } from '@/modules/domains/analytics/search/SearchQueryTable';
import { demoSearchReport } from '@/modules/domains/analytics/search/demo';

/** The report with a working period picker (the host aggregates again; here the demo is rebuilt). */
function SearchReportDemo() {
  const [days, setDays] = useState(28);
  return <SearchReportView report={demoSearchReport({ days })} locale="en-US" siteUrl="https://example.com" onRangeChange={setDays} />;
}

import { SiteTrafficView, type TrafficPeriod } from '@/modules/domains/analytics/traffic/SiteTrafficView';
import { TrafficHeatmap } from '@/modules/domains/analytics/traffic/TrafficHeatmap';
import { TrafficChannelBadge } from '@/modules/domains/analytics/traffic/parts';
import { demoTrafficReport } from '@/modules/domains/analytics/traffic/demo';
import { trafficFormat, TRAFFIC_CHANNELS } from '@/modules/domains/analytics/traffic/trafficReport';
import { DEFAULT_SITE_TRAFFIC_MESSAGES } from '@/modules/domains/analytics/traffic/messages';

/** The traffic view with a working live refresh (the demo moves the live count a little on every poll). */
function SiteTrafficDemo() {
  const [tick, setTick] = useState(0);
  const base = demoTrafficReport();
  const report = base.live ? { ...base, live: { ...base.live, visitors: base.live.visitors + (tick % 4) - 1, at: new Date(Date.UTC(2026, 10, 30, 17, 44, 30) + tick * 30000).toISOString() } } : base;
  return <SiteTrafficView report={report} locale="en-US" siteUrl="https://example.com" onRefresh={() => {}} onLiveRefresh={() => setTick((t) => t + 1)} />;
}

/** The period picker wired: ranges and the comparison rebuild the demo (a custom range keeps the 28 demo days). */
function SiteTrafficPeriodDemo() {
  const [period, setPeriod] = useState<TrafficPeriod>({ days: 28, compare: 'previous' });
  const report = demoTrafficReport({ days: 'days' in period ? period.days : 28, compare: period.compare });
  return <SiteTrafficView report={report} locale="en-US" period={period} onPeriodChange={setPeriod} />;
}

export function buildAnalyticsDomainData(): ShowcaseComponent[] {
  return [
    {
      id: 'analytics-site-insights-view',
      title: 'SiteInsightsView',
      category: 'Domain',
      abbr: 'IV',
      description:
        'A site\'s analytics and search data in one place: an Overview combining every connected search engine (Google, Bing, Yandex) beside Google Analytics, and a tab per source. KPIs against the previous period, one measure per chart axis, every number also in a table; sources that are not connected or failing say so. The Core Web Vitals tab shows real-user data from the Chrome UX Report per device: a tile per metric (p75, rating, distribution), the weekly p75 history with the good and poor thresholds, and the top pages.',
      filePath: 'modules/domains/analytics/insights/SiteInsightsView.tsx',
      sourceCode: `import { SiteInsightsView } from '@/modules/domains/analytics';
<SiteInsightsView snapshot={snapshot} locale="en-US" siteUrl="https://example.com" onRefresh={refresh} />`,
      variants: [
        {
          title: 'Overview (Google Analytics, Google Search and Bing connected; Yandex not)',
          layout: 'stack',
          preview: <SiteInsightsView snapshot={demoInsightsSnapshot()} locale="en-US" siteUrl="https://example.com" onRefresh={() => {}} />,
          code: `<SiteInsightsView snapshot={snapshot} locale="en-US" siteUrl="https://example.com" onRefresh={refresh} />`,
        },
        {
          title: 'One engine failing (its last data kept), all four connected',
          layout: 'stack',
          preview: <SiteInsightsView snapshot={demoInsightsSnapshot({ yandex: 'ok', bing: 'error' })} locale="en-US" defaultTab="bing" />,
          code: `<SiteInsightsView snapshot={snapshot} defaultTab="bing" />`,
        },
        {
          title: 'With the site\'s own visitor analytics (the Site tab opens first)',
          layout: 'stack',
          preview: <SiteInsightsView snapshot={demoInsightsSnapshot()} traffic={demoTrafficReport()} locale="en-US" siteUrl="https://example.com" />,
          code: `<SiteInsightsView snapshot={snapshot} traffic={trafficReport} locale="en-US" siteUrl="https://example.com" onTrafficLiveRefresh={pollLive} />`,
        },
        {
          title: 'Core Web Vitals tab (Chrome UX Report: phones fail on LCP, desktops pass)',
          layout: 'stack',
          preview: <SiteInsightsView snapshot={demoInsightsSnapshot()} locale="en-US" defaultTab="crux" />,
          code: `<SiteInsightsView snapshot={snapshot} locale="en-US" defaultTab="crux" />`,
        },
      ],
    },
    {
      id: 'analytics-vital-tile',
      title: 'InsightsVitalTile',
      category: 'Domain',
      abbr: 'WV',
      description:
        'One Web Vital of real users (Chrome UX Report): the 75th percentile, its rating as a status pill (icon + words) and the share of page loads rated good, needs improvement and poor as a thin status-coloured segmented bar, each share printed beside its rating icon.',
      filePath: 'modules/domains/analytics/insights/InsightsVitalTile.tsx',
      sourceCode: `<InsightsVitalTile abbr="LCP" name="Largest Contentful Paint" value="2.9 s" rating="needs-improvement"
  shares={{ good: 0.68, needsImprovement: 0.21, poor: 0.11 }} labels={labels} formatShare={pct} caption="75th percentile" coreLabel="Core Web Vital" />`,
      variants: [
        {
          title: 'Good, needs improvement, poor',
          layout: 'stack',
          preview: (
            <div className="grid gap-3 md:grid-cols-3">
              <InsightsVitalTile abbr="INP" name="Interaction to Next Paint" value="168 ms" rating="good" shares={{ good: 0.81, needsImprovement: 0.14, poor: 0.05 }} labels={VITAL_LABELS} formatShare={share} caption="75th percentile" coreLabel="Core Web Vital" />
              <InsightsVitalTile abbr="LCP" name="Largest Contentful Paint" value="2.9 s" rating="needs-improvement" shares={{ good: 0.68, needsImprovement: 0.21, poor: 0.11 }} labels={VITAL_LABELS} formatShare={share} caption="75th percentile" coreLabel="Core Web Vital" />
              <InsightsVitalTile abbr="TTFB" name="Time to First Byte" value="2.1 s" rating="poor" shares={{ good: 0.31, needsImprovement: 0.3, poor: 0.39 }} labels={VITAL_LABELS} formatShare={share} caption="75th percentile" />
            </div>
          ),
          code: `<InsightsVitalTile abbr="TTFB" name="Time to First Byte" value="2.1 s" rating="poor" shares={{ good: 0.31, needsImprovement: 0.3, poor: 0.39 }} labels={labels} formatShare={pct} />`,
        },
        {
          title: 'Not enough data; a unitless metric with no poor loads',
          layout: 'stack',
          preview: (
            <div className="grid max-w-xl gap-3 md:grid-cols-2">
              <InsightsVitalTile abbr="INP" name="Interaction to Next Paint" labels={VITAL_LABELS} formatShare={share} coreLabel="Core Web Vital" notEnoughData="Not enough data" />
              <InsightsVitalTile abbr="CLS" name="Cumulative Layout Shift" value="0.02" rating="good" shares={{ good: 0.96, needsImprovement: 0.04, poor: 0 }} labels={VITAL_LABELS} formatShare={share} caption="75th percentile" coreLabel="Core Web Vital" />
            </div>
          ),
          code: `<InsightsVitalTile abbr="INP" name="Interaction to Next Paint" labels={labels} formatShare={pct} notEnoughData="Not enough data" />`,
        },
      ],
    },
    {
      id: 'analytics-kpi-tile',
      title: 'InsightsKpiTile',
      category: 'Domain',
      abbr: 'IK',
      description: 'A headline number with its change against the previous period: arrow for direction, colour for good or bad (flipped for lower-is-better metrics such as average position).',
      filePath: 'modules/domains/analytics/insights/InsightsKpiTile.tsx',
      sourceCode: `<InsightsKpiTile label="Clicks" value="1,912" delta={{ change: 0.18, good: true }} deltaText="+18%" caption="vs previous period" />`,
      variants: [
        {
          title: 'Up, down, lower is better, nothing to compare',
          layout: 'stack',
          preview: (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <InsightsKpiTile label="Clicks" value="1,912" delta={{ change: 0.18, good: true }} deltaText="+18%" caption="vs previous period" />
              <InsightsKpiTile label="CTR" value="3.9%" delta={{ change: -0.04, good: false }} deltaText="-4%" caption="vs previous period" />
              <InsightsKpiTile label="Avg. position" value="12.4" delta={{ change: -0.06, good: true }} deltaText="-6%" caption="vs previous period" hint="lower is better" />
              <InsightsKpiTile label="Visitors" value="3,048" caption="no earlier data" />
            </div>
          ),
          code: `<InsightsKpiTile label="Avg. position" value="12.4" delta={{ change: -0.06, good: true }} deltaText="-6%" caption="vs previous period" hint="lower is better" />`,
        },
        {
          title: 'Unchanged',
          layout: 'stack',
          preview: (
            <div className="grid max-w-xs">
              <InsightsKpiTile label="Sessions" value="5,120" delta={{ change: 0, good: null }} deltaText="0%" caption="vs previous period" />
            </div>
          ),
          code: `<InsightsKpiTile label="Sessions" value="5,120" delta={{ change: 0, good: null }} deltaText="0%" caption="vs previous period" />`,
        },
      ],
    },
    {
      id: 'analytics-source-badge',
      title: 'InsightsSourceBadge',
      category: 'Domain',
      abbr: 'IB',
      description: 'A data source and its state (connected, not connected, last fetch failed) with an icon and words, never colour alone.',
      filePath: 'modules/domains/analytics/insights/InsightsSourceBadge.tsx',
      sourceCode: `<InsightsSourceBadge label="Bing" state="error" stateLabel="Last fetch failed" detail="The API answered 401" />`,
      variants: [
        {
          title: 'States',
          layout: 'stack',
          preview: (
            <div className="flex flex-wrap gap-2">
              <InsightsSourceBadge label="Google Search" state="ok" stateLabel="Connected" />
              <InsightsSourceBadge label="Yandex" state="off" stateLabel="Not connected" />
              <InsightsSourceBadge label="Bing" state="error" stateLabel="Last fetch failed" detail="The API answered 401" />
            </div>
          ),
          code: `<InsightsSourceBadge label="Google Search" state="ok" stateLabel="Connected" />
<InsightsSourceBadge label="Yandex" state="off" stateLabel="Not connected" />
<InsightsSourceBadge label="Bing" state="error" stateLabel="Last fetch failed" detail="The API answered 401" />`,
        },
        {
          title: 'Translated state words',
          layout: 'stack',
          preview: (
            <div className="flex flex-wrap gap-2">
              <InsightsSourceBadge label="Google Analytics" state="ok" stateLabel="Verbunden" />
              <InsightsSourceBadge label="Yandex" state="off" stateLabel="Nicht verbunden" />
            </div>
          ),
          code: `<InsightsSourceBadge label="Google Analytics" state="ok" stateLabel="Verbunden" />`,
        },
      ],
    },
    {
      id: 'analytics-security-summary-view',
      title: 'SecuritySummaryView',
      category: 'Domain',
      abbr: 'YS',
      description:
        'What a site\'s protections refused, blocked and noticed over a range of days: a status line (open file-integrity and health alerts, icon and words), headline counts against the previous period, and tabs for geo-IP refusals (by action, reason, country), sign-in security, spam the forms caught, the server (fail2ban bans per jail, alerts) and the short recent-refusals list, the only part that holds IP addresses. One measure per chart axis, every number also in a table.',
      filePath: 'modules/domains/analytics/security/SecuritySummaryView.tsx',
      sourceCode: `import { SecuritySummaryView } from '@/modules/domains/analytics';
<SecuritySummaryView snapshot={snapshot} locale="en-US" rangeOptions={[7, 30, 90, 365]} onRangeChange={load} />`,
      variants: [
        {
          title: 'Overview with a health alert open, range buttons',
          layout: 'stack',
          preview: <SecuritySummaryDemo />,
          code: `<SecuritySummaryView snapshot={snapshot} locale="en-US" rangeOptions={[7, 30, 90]} onRangeChange={setDays} />`,
        },
        {
          title: 'Integrity alert open, Server tab',
          layout: 'stack',
          preview: <SecuritySummaryView snapshot={demoSecuritySnapshot({ open: 'integrity' })} locale="en-US" defaultTab="server" />,
          code: `<SecuritySummaryView snapshot={snapshot} defaultTab="server" />`,
        },
        {
          title: 'Server not reporting yet, quiet site, recent refusals (holds IP addresses)',
          layout: 'stack',
          preview: <SecuritySummaryView snapshot={demoSecuritySnapshot({ server: 'off', quiet: true })} locale="en-US" defaultTab="recent" />,
          code: `<SecuritySummaryView snapshot={snapshot} defaultTab="recent" />`,
        },
      ],
    },
    {
      id: 'analytics-security-activity-view',
      title: 'SecurityActivityView',
      category: 'Domain',
      abbr: 'YA',
      description:
        'The activity log beside the security summary: who changed what that matters for security (staff sign-ins, locked accounts, accounts and roles, two-step sign-in, plugins, themes, updates, key settings), newest first, filtered by group and searchable by person, object or address. The lines hold IP addresses; the note says how long they are kept.',
      filePath: 'modules/domains/analytics/security/SecurityActivityView.tsx',
      sourceCode: `import { SecurityActivityView } from '@/modules/domains/analytics';
<SecurityActivityView activity={activity} locale="en-US" />`,
      variants: [
        {
          title: 'A week of changes',
          layout: 'stack',
          preview: <SecurityActivityView activity={demoSecurityActivity()} locale="en-US" />,
          code: `<SecurityActivityView activity={activity} locale="en-US" />`,
        },
        {
          title: 'Nothing logged yet',
          layout: 'stack',
          preview: <SecurityActivityView activity={{ keepDays: 90, items: [] }} locale="en-US" />,
          code: `<SecurityActivityView activity={{ keepDays: 90, items: [] }} />`,
        },
      ],
    },
    {
      id: 'analytics-security-scans-view',
      title: 'SecurityScansView',
      category: 'Domain',
      abbr: 'YN',
      description:
        'The daily scans: a card per scan (files against web-shell signatures and the official releases, the database for injected scripts and spam, updates, vulnerabilities and weak settings) with its state in words and an icon, when it ran and how much it checked; every finding in one searchable table with its rule in words. "Scan now" when the host can run them on demand.',
      filePath: 'modules/domains/analytics/security/SecurityScansView.tsx',
      sourceCode: `import { SecurityScansView } from '@/modules/domains/analytics';
<SecurityScansView scans={scans} locale="en-US" onScan={runScans} scanning={busy} />`,
      variants: [
        {
          title: 'Findings, Scan now (the demo comes back clean)',
          layout: 'stack',
          preview: <SecurityScansDemo />,
          code: `<SecurityScansView scans={scans} onScan={runScans} scanning={busy} />`,
        },
        {
          title: 'Clean, one scan not run yet, read-only',
          layout: 'stack',
          preview: <SecurityScansView scans={{ runs: demoSecurityScans({ findings: false }).runs.slice(0, 2) }} locale="en-US" />,
          code: `<SecurityScansView scans={scans} />`,
        },
      ],
    },
    {
      id: 'analytics-security-blocking-view',
      title: 'SecurityBlockingView',
      category: 'Domain',
      abbr: 'YK',
      description:
        'Manual blocking: blocked addresses and ranges (checked as typed; a list with the viewer\'s own address cannot be saved), user-agent patterns cleaned the way the host stores them, and the fake search engine crawler check, with what each refused today.',
      filePath: 'modules/domains/analytics/security/SecurityBlockingView.tsx',
      sourceCode: `import { SecurityBlockingView } from '@/modules/domains/analytics';
<SecurityBlockingView blocking={blocking} locale="en-US" onSave={save} saving={busy} />`,
      variants: [
        {
          title: 'Editable (try adding 203.0.113.0/24: your own address in the demo)',
          layout: 'stack',
          preview: <SecurityBlockingDemo />,
          code: `<SecurityBlockingView blocking={blocking} onSave={save} />`,
        },
        {
          title: 'Read-only (no onSave)',
          layout: 'stack',
          preview: <SecurityBlockingView blocking={demoSecurityBlocking()} locale="en-US" />,
          code: `<SecurityBlockingView blocking={blocking} />`,
        },
      ],
    },
    {
      id: 'analytics-security-fleet-view',
      title: 'SecurityFleetView',
      category: 'Domain',
      abbr: 'YF',
      description:
        'Every site one person looks after on one screen: its state in words and an icon (not answering, integrity alert, needs a look, server not reporting, no alerts), open alerts, the last 7 days\' refusals, failed sign-ins, bans and blocked requests, each scan\'s findings and the version; the sites that need attention first, a count per state on top, each line opening that site\'s own security screens. No IP addresses.',
      filePath: 'modules/domains/analytics/security/SecurityFleetView.tsx',
      sourceCode: `import { SecurityFleetView } from '@/modules/domains/analytics';
<SecurityFleetView fleet={fleet} locale="en-US" />`,
      variants: [
        {
          title: 'Five sites, one in each state',
          layout: 'stack',
          preview: <SecurityFleetView fleet={demoSecurityFleet()} locale="en-US" />,
          code: `<SecurityFleetView fleet={fleet} locale="en-US" />`,
        },
        {
          title: 'No sites added yet',
          layout: 'stack',
          preview: <SecurityFleetView fleet={{ generatedAt: null, sites: [] }} locale="en-US" />,
          code: `<SecurityFleetView fleet={{ generatedAt: null, sites: [] }} />`,
        },
      ],
    },
    {
      id: 'analytics-security-firewall-view',
      title: 'SecurityFirewallView',
      category: 'Domain',
      abbr: 'YW',
      description:
        'The PHP firewall\'s screen: its mode in words and an icon (off, learning with the day it starts blocking, blocking), early protection and today\'s counts; rate limits and the sign-in challenge, with a note when the site cannot count requests cheaply; what it noticed (outcome, rules, request, field, excerpt, address, the reference a refused visitor can quote) with Allow; the exceptions. Read-only without its callbacks.',
      filePath: 'modules/domains/analytics/security/SecurityFirewallView.tsx',
      sourceCode: `import { SecurityFirewallView } from '@/modules/domains/analytics';
<SecurityFirewallView firewall={firewall} locale="en-US" onModeChange={setMode} onRateSave={saveRate} onAllow={allow} onRemoveAllow={unallow} />`,
      variants: [
        {
          title: 'Learning: what it would have refused, with Allow',
          layout: 'stack',
          preview: <SecurityFirewallView firewall={demoSecurityFirewall()} locale="en-US" onModeChange={() => {}} onEarlyChange={() => {}} onRateSave={() => {}} onAllow={() => {}} />,
          code: `<SecurityFirewallView firewall={firewall} onModeChange={setMode} onAllow={allow} />`,
        },
        {
          title: 'Blocking with an exception; read-only',
          layout: 'stack',
          preview: <SecurityFirewallView firewall={demoSecurityFirewall({ mode: 'block' })} locale="en-US" />,
          code: `<SecurityFirewallView firewall={firewall} />`,
        },
      ],
    },
    {
      id: 'analytics-security-backups-view',
      title: 'SecurityBackupsView',
      category: 'Domain',
      abbr: 'YU',
      description:
        'Off-site backups: the state (not set up, storage error, off, on with the next run, last backup failed); the storage form for any S3-compatible bucket, with a secret that is never shown back; the current run or Back up now; the recovery key behind a disclosure, and a field to use another site\'s key; the snapshots (restore files, download or restore the database, the last only once the snapshot\'s date is typed); the last runs. Read-only without its callbacks.',
      filePath: 'modules/domains/analytics/security/SecurityBackupsView.tsx',
      sourceCode: `import { SecurityBackupsView } from '@/modules/domains/analytics';
<SecurityBackupsView backups={backups} locale="en-US" onSave={save} onBackupNow={start} onRestoreFiles={restoreFiles} onRestoreDatabase={restoreDb} onDownloadDatabase={download} onUseRecoveryKey={useKey} />`,
      variants: [
        {
          title: 'On: snapshots with their restore actions, the last runs',
          layout: 'stack',
          preview: <SecurityBackupsView backups={demoSecurityBackups()} locale="en-US" onSave={() => {}} onBackupNow={() => {}} onRestoreFiles={() => {}} onRestoreDatabase={() => {}} onDownloadDatabase={() => {}} onUseRecoveryKey={() => {}} />,
          code: `<SecurityBackupsView backups={backups} onSave={save} onRestoreFiles={restoreFiles} onRestoreDatabase={restoreDb} />`,
        },
        {
          title: 'A backup in progress',
          layout: 'stack',
          preview: <SecurityBackupsView backups={demoSecurityBackups({ state: 'running' })} locale="en-US" />,
          code: `<SecurityBackupsView backups={backups} />`,
        },
        {
          title: 'Not set up yet',
          layout: 'stack',
          preview: <SecurityBackupsView backups={demoSecurityBackups({ state: 'empty' })} locale="en-US" onSave={() => {}} />,
          code: `<SecurityBackupsView backups={backups} onSave={save} />`,
        },
      ],
    },
    {
      id: 'analytics-search-report-view',
      title: 'SearchReportView',
      category: 'Domain',
      abbr: 'SQ',
      description:
        'What visitors search for on the site itself: searches, searchers, the share that found nothing and the click-through against the previous period, searches per day (all and those that found nothing, one axis), the top searches, the searches that found nothing (content gaps), the results opened most and the search languages. Every number is also in a table; queries arrive masked.',
      filePath: 'modules/domains/analytics/search/SearchReportView.tsx',
      sourceCode: `import { SearchReportView } from '@/modules/domains/analytics';
<SearchReportView report={report} locale="en-US" siteUrl="https://example.com" onRangeChange={(days) => load(days)} />`,
      variants: [
        {
          title: '28 days with the period picker (English, German, Turkish and French searches)',
          layout: 'stack',
          preview: <SearchReportDemo />,
          code: `<SearchReportView report={report} locale="en-US" siteUrl="https://example.com" onRangeChange={(days) => load(days)} />`,
        },
        {
          title: 'Nobody searched yet',
          layout: 'stack',
          preview: <SearchReportView report={demoSearchReport({ empty: true })} locale="en-US" />,
          code: `<SearchReportView report={emptyReport} />`,
        },
        {
          title: 'Translated (German words and formats), 7 days',
          layout: 'stack',
          preview: (
            <SearchReportView
              report={demoSearchReport({ days: 7 })}
              locale="de-DE"
              messages={{
                title: 'Website-Suche', searches: 'Suchen', searchers: 'Suchende', noResultsRate: 'Ohne Treffer', clickThrough: 'Klickrate',
                vsPrevious: 'ggü. Vorzeitraum', lowerIsBetter: 'niedriger ist besser', perDay: 'Suchen pro Tag', seriesSearches: 'Suchen', seriesNoResults: 'Ohne Treffer',
                topQueries: 'Häufigste Suchen', zeroQueries: 'Suchen ohne Treffer', topClicked: 'Am häufigsten geöffnet', languages: 'Suchsprachen',
                rangeLine: '{start} – {end} · verglichen mit den vorherigen {days} Tagen',
              }}
            />
          ),
          code: `<SearchReportView report={report} locale="de-DE" messages={{ title: 'Website-Suche', searches: 'Suchen' }} />`,
        },
      ],
    },
    {
      id: 'analytics-security-status-line',
      title: 'SecurityStatusLine',
      category: 'Domain',
      abbr: 'YL',
      description: 'The one-line verdict of the security summary: an icon and words for the state (no alerts, a health alert, an integrity alert, the server not reporting), never colour alone; a live region.',
      filePath: 'modules/domains/analytics/security/SecurityStatusLine.tsx',
      sourceCode: `<SecurityStatusLine tone="critical" text="1 integrity alert open" label="Status" />`,
      variants: [
        {
          title: 'Tones',
          layout: 'stack',
          preview: (
            <div className="flex flex-col gap-2">
              <SecurityStatusLine tone="ok" text="No alerts open" label="Status" detail="Last server report Nov 22, 2026, 12:10 AM" />
              <SecurityStatusLine tone="warning" text="1 health alert open" label="Status" />
              <SecurityStatusLine tone="critical" text="1 integrity alert open · 2 health alerts open" label="Status" />
              <SecurityStatusLine tone="off" text="No alerts open on this site; the server has not reported yet" label="Status" />
            </div>
          ),
          code: `<SecurityStatusLine tone="warning" text="1 health alert open" label="Status" />`,
        },
        {
          title: 'Translated words',
          layout: 'stack',
          preview: <SecurityStatusLine tone="ok" text="Keine offenen Warnungen" label="Status" />,
          code: `<SecurityStatusLine tone="ok" text="Keine offenen Warnungen" label="Status" />`,
        },
      ],
    },
    {
      id: 'analytics-security-breakdown',
      title: 'SecurityBreakdown',
      category: 'Domain',
      abbr: 'YB',
      description: 'Counts of one period split by a key (action, reason, spam kind, jail, country): words, count, share and the previous period\'s count, with a bar to scale. Every number printed, so the list is its own table.',
      filePath: 'modules/domains/analytics/security/SecurityBreakdown.tsx',
      sourceCode: `<SecurityBreakdown rows={shareRows(snapshot.refusals.byReason)} label={reasonLabel} fmt={fmt} previousLabel="Previous period" emptyText="Nothing recorded." ariaLabel="By reason" />`,
      variants: [
        {
          title: 'Refusals by reason',
          layout: 'stack',
          preview: (
            <div className="max-w-md">
              <SecurityBreakdown
                rows={shareRows(demoSecuritySnapshot().refusals.byReason, ['country', 'address-limit', 'country-cap', 'staff-country'])}
                label={(k) => ({ country: 'Country rule', 'address-limit': 'Address limit', 'country-cap': 'Country cap', 'staff-country': 'Staff country' } as Record<string, string>)[k] ?? k}
                fmt={insightsFormat('en-US')}
                previousLabel="Previous period"
                emptyText="Nothing recorded in this period."
                ariaLabel="By reason"
              />
            </div>
          ),
          code: `<SecurityBreakdown rows={shareRows(byReason, REFUSAL_REASONS)} label={reasonLabel} fmt={insightsFormat('en-US')} previousLabel="Previous period" emptyText="Nothing recorded in this period." ariaLabel="By reason" />`,
        },
        {
          title: 'Empty',
          layout: 'stack',
          preview: <SecurityBreakdown rows={[]} label={(k) => k} fmt={insightsFormat('en-US')} previousLabel="Previous period" emptyText="Nothing recorded in this period." ariaLabel="By kind" />,
          code: `<SecurityBreakdown rows={[]} label={(k) => k} fmt={fmt} previousLabel="Previous period" emptyText="Nothing recorded in this period." ariaLabel="By kind" />`,
        },
      ],
    },
    {
      id: 'analytics-search-query-table',
      title: 'SearchQueryTable',
      category: 'Domain',
      abbr: 'QT',
      description: 'Site search queries in a sortable, searchable table: searches, how often each found nothing, clicks, CTR, language and when last searched. A query that never found anything carries a "nothing found" tag (icon and words); the zero-result list keeps only searches, language and date.',
      filePath: 'modules/domains/analytics/search/SearchQueryTable.tsx',
      sourceCode: `<SearchQueryTable kind="top" rows={report.topQueries} locale="en-US" />`,
      variants: [
        {
          title: 'Top searches',
          layout: 'stack',
          preview: <SearchQueryTable kind="top" rows={demoSearchReport().topQueries} locale="en-US" />,
          code: `<SearchQueryTable kind="top" rows={report.topQueries} locale="en-US" />`,
        },
        {
          title: 'Searches that found nothing',
          layout: 'stack',
          preview: <SearchQueryTable kind="zero" rows={demoSearchReport().zeroResultQueries} locale="en-US" />,
          code: `<SearchQueryTable kind="zero" rows={report.zeroResultQueries} locale="en-US" />`,
        },
      ],
    },
    {
      id: 'analytics-site-traffic-view',
      title: 'SiteTrafficView',
      category: 'Domain',
      abbr: 'ST',
      since: '2026-12',
      description:
        'The site\'s own visitor analytics, counted on the site with no third party (a self-hosted, GA-like screen). Live: who is on the site right now, their pages, countries and sources (polled while shown), and the latest visitors as a table, a row per person (source, entry page, exit or current page) that opens to their pages in order. Overview: visitors, sessions, page views, views per session, bounce rate (lower is better), active time and returning visitors against the previous period, a daily chart, a weekday × hour heat map and alerts. Sources: channels in fixed colours, AI assistants on their own, every source with sessions against the previous period whose row opens to its landing and referring pages, the top-five trend and campaigns. Pages: reading signals, page flow, missing pages, content groups and decaying pages. Audience: a world map and country table, languages and the languages asked for with no version, devices, browsers and systems. Goals & forms, crawlers (AI, search, other) and real-user Web Vitals with script errors. Every chart has its numbers in a table.',
      filePath: 'modules/domains/analytics/traffic/SiteTrafficView.tsx',
      sourceCode: `import { SiteTrafficView } from '@/modules/domains/analytics';
<SiteTrafficView report={report} locale="en-US" siteUrl="https://example.com" onRefresh={refresh} onLiveRefresh={pollLive} />`,
      variants: [
        {
          title: 'Overview (28 days, live polling wired)',
          layout: 'stack',
          preview: <SiteTrafficDemo />,
          code: `<SiteTrafficView report={report} locale="en-US" siteUrl="https://example.com" onRefresh={refresh} onLiveRefresh={pollLive} liveIntervalMs={30000} />`,
        },
        {
          title: 'Period picker: ranges, a custom range and the comparison (previous period, same weekdays, a year earlier, none)',
          layout: 'stack',
          preview: <SiteTrafficPeriodDemo />,
          code: `<SiteTrafficView report={report} period={period} onPeriodChange={(p) => { setPeriod(p); load(p); }} />`,
        },
        {
          title: 'Live: visitors one by one (click a row for their pages)',
          layout: 'stack',
          preview: <SiteTrafficView report={demoTrafficReport()} locale="en-US" siteUrl="https://example.com" defaultTab="live" />,
          code: `<SiteTrafficView report={report} defaultTab="live" onLiveRefresh={pollLive} />`,
        },
        {
          title: 'Sources: channels, AI assistants and every referring site (open a row for its pages)',
          layout: 'stack',
          preview: <SiteTrafficView report={demoTrafficReport()} locale="en-US" siteUrl="https://example.com" defaultTab="sources" />,
          code: `<SiteTrafficView report={report} defaultTab="sources" />`,
        },
        {
          title: 'Audience: the world map, languages asked for and devices',
          layout: 'stack',
          preview: <SiteTrafficView report={demoTrafficReport()} locale="en-US" defaultTab="audience" />,
          code: `<SiteTrafficView report={report} defaultTab="audience" />`,
        },
        {
          title: 'No analytics cookie (returning visitors explained), 7 days, German formats',
          layout: 'stack',
          preview: <SiteTrafficView report={demoTrafficReport({ days: 7, cookieConsent: false })} locale="de-DE" messages={{ title: 'Website-Besuche', visitors: 'Besucher', sessions: 'Sitzungen', views: 'Seitenaufrufe', rangeLine: '{start} – {end} · verglichen mit den vorherigen {days} Tagen' }} />,
          code: `<SiteTrafficView report={report} locale="de-DE" messages={{ title: 'Website-Besuche', visitors: 'Besucher' }} />`,
        },
        {
          title: 'Nobody visited yet',
          layout: 'stack',
          preview: <SiteTrafficView report={demoTrafficReport({ empty: true })} locale="en-US" />,
          code: `<SiteTrafficView report={emptyReport} />`,
        },
        {
          title: 'Counting check failed: an optimiser delays the script and a firewall refuses visits (shown in the empty state too)',
          layout: 'stack',
          preview: <SiteTrafficView report={demoTrafficReport({ empty: true, check: { at: '2026-11-30T06:01:00Z', state: 'error', problems: ['beaconBlocked', 'delayed'], cached: true, fast: false, beaconMs: 120, code: 403, blocker: 'wordfence' } })} locale="en-US" />,
          code: `<SiteTrafficView report={{ ...report, check: { at, state: 'error', problems: ['beaconBlocked', 'delayed'], cached: true, code: 403, blocker: 'wordfence' } }} />`,
        },
      ],
    },
    {
      id: 'analytics-traffic-heatmap',
      title: 'TrafficHeatmap',
      category: 'Domain',
      abbr: 'TH',
      since: '2026-12',
      description:
        'Page views by weekday (Monday first) and hour as a plain, server-renderable table: five classes of the busiest hour on the one-hue ramp of the world map, an hour without views neutral, every value in the cell title and for screen readers, weekday and hour names from Intl.',
      filePath: 'modules/domains/analytics/traffic/TrafficHeatmap.tsx',
      sourceCode: `<TrafficHeatmap hours={report.hours} fmt={trafficFormat('en-US')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />`,
      variants: [
        {
          title: 'Office hours with an evening hump',
          layout: 'stack',
          preview: <TrafficHeatmap hours={demoTrafficReport().hours} fmt={trafficFormat('en-US')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />,
          code: `<TrafficHeatmap hours={report.hours} fmt={trafficFormat('en-US')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />`,
        },
        {
          title: 'German weekday and hour names',
          layout: 'stack',
          preview: <TrafficHeatmap hours={demoTrafficReport().hours} fmt={trafficFormat('de-DE')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />,
          code: `<TrafficHeatmap hours={report.hours} fmt={trafficFormat('de-DE')} m={messages} />`,
        },
      ],
    },
    {
      id: 'analytics-traffic-channel-badge',
      title: 'TrafficChannelBadge',
      category: 'Domain',
      abbr: 'An',
      since: '2026-12',
      description: 'A traffic channel as its fixed colour swatch and its name (direct grey, then --chart-1..7 for search, AI assistants, social, e-mail, paid, campaign and other sites), so identity is never colour alone.',
      filePath: 'modules/domains/analytics/traffic/parts.tsx',
      sourceCode: `<TrafficChannelBadge channel="ai" m={DEFAULT_SITE_TRAFFIC_MESSAGES} />`,
      variants: [
        {
          title: 'Every channel',
          preview: <div className="flex flex-wrap gap-2">{TRAFFIC_CHANNELS.map((c) => <TrafficChannelBadge key={c} channel={c} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />)}</div>,
          code: `{TRAFFIC_CHANNELS.map((c) => <TrafficChannelBadge key={c} channel={c} m={messages} />)}`,
        },
        {
          title: 'Translated',
          preview: <div className="flex flex-wrap gap-2"><TrafficChannelBadge channel="ai" m={{ ...DEFAULT_SITE_TRAFFIC_MESSAGES, channel_ai: 'KI-Assistenten' }} /><TrafficChannelBadge channel="referral" m={{ ...DEFAULT_SITE_TRAFFIC_MESSAGES, channel_referral: 'Andere Websites' }} /></div>,
          code: `<TrafficChannelBadge channel="ai" m={{ ...messages, channel_ai: 'KI-Assistenten' }} />`,
        },
      ],
    },
  ];
}
