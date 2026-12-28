import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { demoTrafficReport } from './demo';
import { SiteTrafficView, reportPeriod } from './SiteTrafficView';
import { alertMostly } from './TrafficOverview';
import { TrafficHeatmap } from './TrafficHeatmap';
import { trafficFormat } from './trafficReport';
import { DEFAULT_SITE_TRAFFIC_MESSAGES } from './messages';
import { SiteInsightsView } from '../insights/SiteInsightsView';
import { demoInsightsSnapshot } from '../insights/demo';

const openTab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));

afterEach(() => vi.useRealTimers());

describe('SiteTrafficView', () => {
  it('header, tabs and the overview: KPIs, returning visitors, chart, heat map, alerts and the privacy line', () => {
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" />);
    expect(screen.getByRole('heading', { name: 'Site traffic' })).toBeTruthy();
    for (const t of ['Live', 'Overview', 'Sources', 'Pages', 'Audience', 'Goals & forms', 'Crawlers', 'Performance']) expect(screen.getByRole('tab', { name: t })).toBeTruthy();
    expect(screen.getAllByText('Bounce rate').length).toBeGreaterThan(0);
    expect(screen.getByText('(lower is better)')).toBeTruthy();
    expect(screen.getAllByText('Returning visitors').length).toBeGreaterThan(0);
    expect(screen.getByText('Visitors per day')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Page views by weekday and hour' })).toBeTruthy();
    expect(screen.getByText('Sessions spiked')).toBeTruthy();
    expect(screen.getByText('Goal went quiet')).toBeTruthy();
    expect(screen.getByText(/none in the last 14 days, 9 in the four weeks before/)).toBeTruthy();
    expect(screen.getByText(/^mostly AI assistants \+\d+, chatgpt\.com \+\d+, \/docs\/modbus-gateway\/ \+\d+$/)).toBeTruthy();
    expect(screen.getAllByText(/^mostly /)).toHaveLength(1);
    expect(screen.getByText(/kept 36 months/)).toBeTruthy();
  });

  it('an alert says what moved it: signed counts in words, nothing without drivers', () => {
    const fmt = trafficFormat('en-US');
    const m = DEFAULT_SITE_TRAFFIC_MESSAGES;
    const drop = { drivers: [{ dim: 'channel' as const, key: 'search', delta: -60 }, { dim: 'campaign' as const, key: 'newsletter|email|nov', delta: -1200 }, { dim: 'device' as const, key: 'phone', delta: -4 }] };
    expect(alertMostly(m, drop, fmt)).toBe('mostly Search −60, nov (newsletter / email) −1,200, Phone −4');
    expect(alertMostly(m, { drivers: [] }, fmt)).toBe('');
    expect(alertMostly(m, {}, fmt)).toBe('');
    const report = demoTrafficReport();
    report.alerts = [{ date: report.range.end, kind: 'drop', value: 40, expected: 120, subject: '', notified: false, drivers: [{ dim: 'source', key: '<b>x</b>', delta: -50 }], blocker: '' }];
    render(<SiteTrafficView report={report} locale="en-US" />);
    expect(screen.getByText('mostly <b>x</b> −50')).toBeTruthy();
    expect(screen.getByText('Sessions dropped')).toBeTruthy();
  });

  it('without the analytics cookie the returning-visitors tile is replaced by an explanation', () => {
    render(<SiteTrafficView report={demoTrafficReport({ cookieConsent: false })} locale="en-US" />);
    expect(screen.queryByText('Returning visitors')).toBeNull();
    expect(screen.getByText(/does not ask for analytics cookies/)).toBeTruthy();
  });

  it('live: visitors right now, pages, countries and sources; it polls while shown', () => {
    vi.useFakeTimers();
    const poll = vi.fn();
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" defaultTab="live" onLiveRefresh={poll} liveIntervalMs={10000} />);
    expect(screen.getByText('Visitors right now')).toBeTruthy();
    expect(screen.getByText('14')).toBeTruthy();
    expect(screen.getByText('active in the last 5 minutes')).toBeTruthy();
    expect(screen.getAllByText('Germany').length).toBeGreaterThan(0);
    expect(screen.getAllByText('chatgpt.com').length).toBeGreaterThan(0);
    act(() => { vi.advanceTimersByTime(20000); });
    expect(poll).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(poll).toHaveBeenCalledTimes(3);
    openTab('Overview');
    act(() => { vi.advanceTimersByTime(30000); });
    expect(poll).toHaveBeenCalledTimes(3);
  });

  it('live: a row per visitor (source, entry, exit or current page) that opens on a click and stays open on a refresh', () => {
    const report = demoTrafficReport();
    const view = (r = report) => <SiteTrafficView report={r} locale="en-US" defaultTab="live" siteUrl="https://example.com" />;
    const { rerender } = render(view());
    const table = screen.getByRole('table', { name: 'Visitors one by one' });
    expect(within(table).getAllByRole('button', { name: 'Expand row' })).toHaveLength(4);
    expect(within(table).getByText('went on to github.com')).toBeTruthy();
    expect(within(table).getByText('Visits: 2')).toBeTruthy();
    expect(within(table).queryByText(/here now/)).toBeNull();
    fireEvent.click(within(table).getByText('Desktop · Chrome · Windows'));
    expect(within(table).getAllByRole('list', { name: 'Pages of this visit, in order' })).toHaveLength(2);
    expect(within(table).getByText(/here now/)).toBeTruthy();
    const live = report.live!;
    rerender(view({ ...report, live: { ...live, visits: live.visits!.map((v) => ({ ...v })) } }));
    expect(within(screen.getByRole('table', { name: 'Visitors one by one' })).getByText(/here now/)).toBeTruthy();
  });

  it('live: no visitor table from a host that does not send visits, a line when there were none', () => {
    const report = demoTrafficReport();
    const { rerender } = render(<SiteTrafficView report={{ ...report, live: { ...report.live!, visits: undefined } }} locale="en-US" defaultTab="live" />);
    expect(screen.queryByText('Visitors one by one')).toBeNull();
    rerender(<SiteTrafficView report={{ ...report, live: { ...report.live!, visits: [] } }} locale="en-US" defaultTab="live" />);
    expect(screen.getByText('No visit in the past 24 hours.')).toBeTruthy();
  });

  it('live without a live block says so', () => {
    render(<SiteTrafficView report={demoTrafficReport({ live: false })} locale="en-US" defaultTab="live" />);
    expect(screen.getByText('Live numbers are not available')).toBeTruthy();
  });

  it('sources: channels, AI assistants, the sources table whose rows open to their pages, the trend and campaigns', () => {
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" siteUrl="https://example.com" defaultTab="sources" />);
    expect(screen.getAllByText('AI assistants').length).toBeGreaterThan(1);
    expect(screen.getAllByText('perplexity.ai').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sessions per day of the top sources').length).toBeGreaterThan(0);
    expect(screen.getAllByText('november-digest').length).toBeGreaterThan(0);
    const table = screen.getByRole('table', { name: 'Sources' });
    const row = within(table).getAllByRole('row').find((r) => r.textContent?.includes('automation-weekly.example'))!;
    fireEvent.click(within(row).getByRole('button'));
    expect(screen.getByText('automation-weekly.example/2026/11/lpwan-roundup/')).toBeTruthy();
    expect(screen.getAllByText('Landing pages').length).toBeGreaterThan(0);
  });

  it('pages: the table, the flow of a picked page, missing pages, content groups and decaying pages', () => {
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" defaultTab="pages" />);
    expect(screen.getByRole('table', { name: 'Pages' })).toBeTruthy();
    expect(screen.getAllByText('Entered the site here').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Page'), { target: { value: '/' } });
    expect(screen.getAllByText('/blog/scada-in-the-browser/').length).toBeGreaterThan(0);
    expect(screen.getByText('/docs/modbus-gateway-old/')).toBeTruthy();
    expect(screen.getAllByText('Direct or internal').length).toBeGreaterThan(0);
    fireEvent.click(within(screen.getByRole('group', { name: 'Group by' })).getByRole('button', { name: 'Author' }));
    expect(screen.getByText('Deniz A.')).toBeTruthy();
    expect(screen.getAllByText('Edge gateways in 2023').length).toBeGreaterThan(0);
  });

  it('audience: the map with its tooltip, the country table, language demand and devices', () => {
    const { container } = render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" defaultTab="audience" />);
    expect(screen.getByRole('group', { name: 'Visitors by country' })).toBeTruthy();
    fireEvent.mouseMove(container.querySelector('[data-country="de"]')!, { clientX: 5, clientY: 5 });
    expect(screen.getByRole('tooltip').textContent).toContain('Germany');
    fireEvent.click(within(screen.getByRole('group', { name: 'Metric shown' })).getByRole('button', { name: 'Page views' }));
    expect(screen.getByRole('group', { name: 'Page views by country' })).toBeTruthy();
    expect(screen.getAllByText('No version in this language').length).toBe(4);
    expect(screen.getAllByText('Phone').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Samsung Internet').length).toBeGreaterThan(0);
  });

  it('goals, crawlers and performance', () => {
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" defaultTab="goals" />);
    expect(screen.getByText('Video watched to the end')).toBeTruthy();
    expect(screen.getByText('datasheet-request')).toBeTruthy();
    expect(screen.getAllByText('device-count · ', { exact: false }).length).toBeGreaterThan(0);
    openTab('Crawlers');
    expect(screen.getAllByText('gptbot').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Anthropic').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Crawler hits per day').length).toBeGreaterThan(0);
    const fetchTile = document.querySelector(`[title="${DEFAULT_SITE_TRAFFIC_MESSAGES.crawlerFetchHint}"]`)!;
    expect(within(fetchTile as HTMLElement).getByText('AI on request')).toBeTruthy();
    expect(fetchTile.parentElement!.className).toContain('@3xl:grid-cols-5');
    expect(fetchTile.parentElement!.children).toHaveLength(5);
    expect(screen.getAllByText('chatgpt-user').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'AI reads, people don\'t' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'People read, AI doesn\'t' })).toBeTruthy();
    expect(screen.getAllByText('REST API v1 (deprecated)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Meet us at the spring fair').length).toBeGreaterThan(0);
    openTab('Performance');
    expect(screen.getByText('Core Web Vitals of real visitors')).toBeTruthy();
    fireEvent.click(within(screen.getByRole('group', { name: 'Device' })).getByRole('button', { name: 'Desktop' }));
    expect(screen.getAllByText('1.7 s').length).toBeGreaterThan(0);
    expect(screen.getByText(/Cannot read properties of undefined/)).toBeTruthy();
  });

  it('crawlers but no visit yet: the tabs show, with no returning-visitors note and no flat chart', () => {
    const r = demoTrafficReport({ empty: true })
    r.crawlers = { bots: [{ key: 'gptbot', operator: 'OpenAI', kind: 'ai', hits: 3, pages: 1 }], pages: [], days: [] }
    render(<SiteTrafficView report={r} locale="en-US" />)
    expect(screen.getByRole('tab', { name: 'Crawlers' })).toBeTruthy()
    expect(screen.queryByText(DEFAULT_SITE_TRAFFIC_MESSAGES.returningNoData)).toBeNull()
    expect(screen.queryByText(DEFAULT_SITE_TRAFFIC_MESSAGES.returningNoConsent)).toBeNull()
    expect(screen.queryByText('Show the numbers as a table')).toBeNull()
  });

  it('insights with no external source set up: the Site tab under a title only', () => {
    const snap = demoInsightsSnapshot()
    snap.sources = snap.sources.map((s) => ({ ...s, state: 'off' as const }))
    render(<SiteInsightsView snapshot={snap} traffic={demoTrafficReport()} locale="en-US" onRefresh={() => {}} />)
    expect(screen.queryByRole('button', { name: /Refresh now/ })).toBeNull()
    expect(screen.getByRole('tab', { name: 'Site' })).toBeTruthy()
  });

  it('nobody visited yet: an empty state instead of tabs; messages translate the words', () => {
    render(<SiteTrafficView report={demoTrafficReport({ empty: true })} locale="de-DE" messages={{ title: 'Website-Besuche', emptyTitle: 'Noch keine Besuche' }} />);
    expect(screen.getByRole('heading', { name: 'Website-Besuche' })).toBeTruthy();
    expect(screen.getByText('Noch keine Besuche')).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('content gaps: each list says when it is empty, also when the host sent none', () => {
    const r = { ...demoTrafficReport(), contentGaps: undefined } as unknown as ReturnType<typeof demoTrafficReport>;
    render(<SiteTrafficView report={r} locale="en-US" defaultTab="crawlers" />);
    expect(screen.getByText('No page is read by AI crawlers far more often than by visitors.')).toBeTruthy();
    expect(screen.getByText('AI crawlers read every popular page too.')).toBeTruthy();
  });

  it('empty sections say so', () => {
    const r = { ...demoTrafficReport(), sources: [], sourceDays: [], campaigns: [], goals: [], forms: [], errors: [], crawlers: { bots: [], pages: [], days: [] }, vitals: { samples: 0, site: {}, pages: [] } };
    render(<SiteTrafficView report={r} locale="en-US" defaultTab="sources" />);
    expect(screen.getByText('No visitor came from an AI assistant in this period.')).toBeTruthy();
    openTab('Goals & forms');
    expect(screen.getByText('No goal was reached in this period.')).toBeTruthy();
    openTab('Crawlers');
    expect(screen.getByText('No crawler was counted in this period.')).toBeTruthy();
    openTab('Performance');
    expect(screen.getByText('No page view has reported its Web Vitals yet.')).toBeTruthy();
    expect(screen.getByText('No script error was reported in this period.')).toBeTruthy();
  });
});

describe('counting self-test', () => {
  const failed = { at: '2026-11-30T06:01:00Z', state: 'error' as const, problems: ['delayed' as const, 'beaconBlocked' as const], cached: true, fast: false, beaconMs: 120, code: 403, blocker: 'wordfence' };

  it('a failed check is a red callout above the tabs, errors first, with when it ran', () => {
    render(<SiteTrafficView report={demoTrafficReport({ check: failed })} locale="en-US" />);
    const callout = screen.getByRole('complementary', { name: 'Counting may not work' });
    const items = within(callout).getAllByRole('listitem').map((li) => li.textContent);
    expect(items[0]).toBe('Visits are refused by Wordfence (403): allow POST requests to the counting address.');
    expect(items[1]).toMatch(/^An optimiser delays the counting script/);
    expect(within(callout).getByText(/^Checked .* · home page from the page cache$/)).toBeTruthy();
    expect(callout.compareDocumentPosition(screen.getAllByRole('tab')[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('a warning is amber; nothing for ok, unknown or no check', () => {
    const { container, unmount } = render(<SiteTrafficView report={demoTrafficReport({ check: { ...failed, state: 'warning', problems: ['noScript'], cached: null } })} locale="en-US" />);
    expect(container.querySelector('[data-traffic-check="warning"]')).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Counting needs a look' })).toBeTruthy();
    expect(screen.getByText(/home page cache not known$/)).toBeTruthy();
    unmount();
    for (const check of [null, { ...failed, state: 'ok' as const, problems: [] }, { ...failed, state: 'unknown' as const, problems: ['unreachable' as const] }]) {
      const v = render(<SiteTrafficView report={demoTrafficReport({ check })} locale="en-US" />);
      expect(v.container.querySelector('[data-traffic-check]')).toBeNull();
      v.unmount();
    }
  });

  it('the callout shows in the empty state too, where a broken counter is most likely', () => {
    render(<SiteTrafficView report={demoTrafficReport({ empty: true, check: { ...failed, problems: ['noConfig'] } })} locale="en-US" />);
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getByText(/has no counting settings: the page cache may hold pages from before counting was on/)).toBeTruthy();
  });

  it('a check alert says what failed', () => {
    const r = demoTrafficReport();
    r.alerts = [{ date: '2026-11-29', kind: 'check', value: 404, expected: 0, subject: 'beaconHidden', notified: true, drivers: [], blocker: '' }];
    render(<SiteTrafficView report={r} locale="en-US" />);
    expect(screen.getByText('Counting check failed')).toBeTruthy();
    expect(screen.getByText(/^The counting address does not exist for visitors/)).toBeTruthy();
  });

  it('a check alert names the firewall the check found', () => {
    const r = demoTrafficReport();
    r.alerts = [{ date: '2026-11-29', kind: 'check', value: 403, expected: 0, subject: 'beaconBlocked', notified: true, drivers: [], blocker: 'wordfence' }];
    render(<SiteTrafficView report={r} locale="en-US" />);
    expect(screen.getByText(/^Visits are refused by Wordfence \(403\)/)).toBeTruthy();
  });
});

describe('period and comparison', () => {
  it('today is drawn dashed to its estimate, and its table row says so far', () => {
    const r = demoTrafficReport();
    const last = r.days[r.days.length - 1];
    render(<SiteTrafficView report={r} locale="en-US" />);
    expect(screen.getAllByText('Today (estimate)').length).toBeGreaterThan(0);
    expect(screen.getByText(new RegExp(`\\(so far\\)$`))).toBeTruthy();
    expect(screen.getAllByText(String(r.today!.visitors)).length).toBeGreaterThan(0);
    expect(last.visitors).toBeLessThan(r.today!.visitors);
  });

  it('a finished range draws no estimate; a running one adds one dashed line', () => {
    layout();
    const { unmount } = render(<SiteTrafficView report={demoTrafficReport({ compare: 'none', today: false })} locale="en-US" />);
    expect(screen.queryByText('Today (estimate)')).toBeNull();
    unmount();
    const run = render(<SiteTrafficView report={demoTrafficReport({ compare: 'none' })} locale="en-US" />);
    expect(run.container.querySelectorAll('path[data-line]')).toHaveLength(2);
    expect(run.container.querySelectorAll('path[data-line][stroke-dasharray]')).toHaveLength(1);
  });

  it('without a period, a report of other dates shows as Custom', () => {
    const r = demoTrafficReport();
    expect(reportPeriod(r, [1, 7, 28], r.range.end)).toEqual({ days: r.range.days, compare: 'previous' });
    expect(reportPeriod(r, [1, 7, 28], '2099-01-01')).toEqual({ start: r.range.start, end: r.range.end, compare: 'previous' });
    expect(reportPeriod({ ...r, range: { ...r.range, days: 12 } }, [1, 7, 28])).toMatchObject({ start: r.range.start });
    expect(reportPeriod(r, [1, 7, 28])).toEqual({ days: r.range.days, compare: 'previous' });
  });

  it('the KPI captions follow the comparison', () => {
    render(<SiteTrafficView report={demoTrafficReport({ compare: 'year' })} locale="en-US" />);
    expect(screen.getAllByText('vs a year earlier').length).toBeGreaterThan(0);
    expect(screen.queryByText('vs previous period')).toBeNull();
  });

  it('the picker shows only with onPeriodChange', () => {
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" />);
    expect(screen.queryByLabelText('Compare with')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Custom…' })).toBeNull();
    expect(screen.getByText(/compared with the previous 28 days/)).toBeTruthy();
  });

  it('ranges, the comparison and a custom range call onPeriodChange', () => {
    const change = vi.fn();
    render(<SiteTrafficView report={demoTrafficReport()} locale="en-US" onPeriodChange={change} />);
    const ranges = screen.getByRole('group', { name: 'Range' });
    for (const label of ['1 day', '7 days', '28 days', '90 days', '365 days']) expect(within(ranges).getByRole('button', { name: label })).toBeTruthy();
    fireEvent.click(within(ranges).getByRole('button', { name: '90 days' }));
    expect(change).toHaveBeenLastCalledWith({ days: 90, compare: 'previous' });
    const select = screen.getByLabelText('Compare with') as HTMLSelectElement;
    expect([...select.options].map((o) => o.text)).toEqual(['Previous period', 'Same weekdays earlier', 'A year earlier', 'No comparison']);
    fireEvent.change(select, { target: { value: 'year' } });
    expect(change).toHaveBeenLastCalledWith({ days: 28, compare: 'year' });
    fireEvent.click(screen.getByRole('button', { name: 'Custom…' }));
    expect(screen.getByText('Up to 366 days, within the last 36 months.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(change).toHaveBeenLastCalledWith({ start: '2026-11-03', end: '2026-11-30', compare: 'previous' });
  });

  it('a custom period marks Custom, not a range; the comparison keeps the custom dates', () => {
    const change = vi.fn();
    const period = { start: '2026-10-01', end: '2026-10-20', compare: 'weekday' as const };
    render(<SiteTrafficView report={demoTrafficReport({ compare: 'weekday' })} locale="en-US" period={period} onPeriodChange={change} />);
    for (const b of within(screen.getByRole('group', { name: 'Range' })).getAllByRole('button')) expect(b.className).not.toContain('font-semibold');
    expect(screen.getByRole('button', { name: 'Custom…' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('Compare with'), { target: { value: 'none' } });
    expect(change).toHaveBeenLastCalledWith({ start: '2026-10-01', end: '2026-10-20', compare: 'none' });
  });

  it('the range line names the comparison dates for weekday and year, and none of them without a comparison', () => {
    const { unmount } = render(<SiteTrafficView report={demoTrafficReport({ compare: 'year' })} locale="en-US" />);
    expect(screen.getByText('Nov 3, 2026 – Nov 30, 2026 · compared with Nov 3, 2025 – Nov 30, 2025')).toBeTruthy();
    unmount();
    render(<SiteTrafficView report={demoTrafficReport({ compare: 'none' })} locale="en-US" />);
    expect(screen.getByText('Nov 3, 2026 – Nov 30, 2026')).toBeTruthy();
  });

  // jsdom has no layout: give the chart a width so it draws.
  const layout = () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 480, height: 240, x: 0, y: 0, top: 0, left: 0, right: 480, bottom: 240, toJSON() {} });
  };
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('the chart draws the comparison period dashed, with a legend and a table column', () => {
    layout();
    const { container } = render(<SiteTrafficView report={demoTrafficReport({ today: false })} locale="en-US" />);
    expect(container.querySelectorAll('path[data-line]')).toHaveLength(2);
    expect(container.querySelector('path[data-line][stroke-dasharray]')).toBeTruthy();
    expect(screen.getAllByText('Comparison period').length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'Comparison period (Visitors)' })).toBeTruthy();
  });

  it('no comparison: no dashed line, no legend, no changes and no "no earlier data"', () => {
    layout();
    const { container } = render(<SiteTrafficView report={demoTrafficReport({ compare: 'none', today: false })} locale="en-US" />);
    expect(container.querySelectorAll('path[data-line]')).toHaveLength(1);
    expect(container.querySelector('path[data-line][stroke-dasharray]')).toBeNull();
    expect(screen.queryByText('Comparison period')).toBeNull();
    expect(screen.queryByText('vs previous period')).toBeNull();
    expect(screen.queryByText('no earlier data')).toBeNull();
  });

  it('a comparison period from before counting began: a note, no changes, the line only where there is data', () => {
    const r = demoTrafficReport();
    r.previousCoverage = 0.5;
    r.previousTotals = {};
    r.previousDays = r.previousDays.map((d, i) => (i < 14 ? { ...d, visitors: 0, sessions: 0, views: 0 } : d));
    render(<SiteTrafficView report={r} locale="en-US" />);
    expect(screen.getByText(`The comparison period reaches back before counting began (${trafficFormat('en-US').date(r.previousDays[14].date)}), so changes are not shown.`)).toBeTruthy();
    expect(screen.queryByText('vs previous period')).toBeNull();
    expect(screen.getAllByText('no earlier data').length).toBeGreaterThan(0);
  });
});

describe('why it changed', () => {
  it('the Overview explains a notable rise: four columns, sources under their channel, the share of the change, offsets', () => {
    const r = demoTrafficReport();
    render(<SiteTrafficView report={r} locale="en-US" siteUrl="https://example.com" />);
    expect(screen.getByRole('heading', { name: 'Why sessions rose' })).toBeTruthy();
    const fmt = trafficFormat('en-US');
    expect(screen.getByText(`+${fmt.int(r.change!.delta)} sessions (${fmt.signedPercent(r.change!.change)}) against ${fmt.date(r.previousRange!.start)} – ${fmt.date(r.previousRange!.end)}`)).toBeTruthy();
    for (const h of ['Channels', 'Landing pages', 'Campaigns', 'Countries and devices']) expect(screen.getAllByRole('heading', { name: h }).length).toBeGreaterThan(0);
    const channels = screen.getByRole('list', { name: 'Channels' });
    expect(within(channels).getByText('AI assistants')).toBeTruthy();
    expect(within(channels).getByText('chatgpt.com')).toBeTruthy();
    expect(within(channels).getAllByText('new').length).toBeGreaterThan(0);
    const ai = r.change!.drivers.find((d) => d.dim === 'channel' && d.key === 'ai')!;
    expect(within(channels).getByText(`${fmt.share(ai.contribution)} of the change`)).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Landing pages' })).getByRole('link', { name: /Pricing/ })).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Countries and devices' })).getByText('Germany')).toBeTruthy();
    expect(screen.getByText('Partly offset by')).toBeTruthy();
    const off = r.change!.offsets[0];
    expect(within(screen.getByRole('list', { name: 'Partly offset by' })).getByText(`Other sites −${fmt.int(Math.abs(off.delta))}`)).toBeTruthy();
  });

  it('a fall says so; no card without a notable change, without a comparison or before counting began', () => {
    const fall = demoTrafficReport();
    fall.change = { ...fall.change!, delta: -200, change: -0.15 };
    const { unmount } = render(<SiteTrafficView report={fall} locale="en-US" />);
    expect(screen.getByRole('heading', { name: 'Why sessions fell' })).toBeTruthy();
    unmount();
    const quiet = demoTrafficReport();
    quiet.change = { ...quiet.change!, notable: false, drivers: [], offsets: [] };
    const q = render(<SiteTrafficView report={quiet} locale="en-US" />);
    expect(screen.queryByRole('heading', { name: /Why sessions/ })).toBeNull();
    q.unmount();
    const n = render(<SiteTrafficView report={demoTrafficReport({ compare: 'none' })} locale="en-US" />);
    expect(screen.queryByRole('heading', { name: /Why sessions/ })).toBeNull();
    n.unmount();
    const part = demoTrafficReport();
    part.previousCoverage = 0.5;
    render(<SiteTrafficView report={part} locale="en-US" />);
    expect(screen.queryByRole('heading', { name: /Why sessions/ })).toBeNull();
  });
});

describe('TrafficHeatmap', () => {
  it('a 7 × 24 table with weekday rows and every value for screen readers', () => {
    const hours = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => (d === 2 && h === 14 ? 99 : 1)));
    render(<TrafficHeatmap hours={hours} fmt={trafficFormat('en-US')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(8);
    const cell = within(table).getByTitle('Wednesday 2 PM · 99');
    expect(cell.getAttribute('style')).toContain('var(--chart-1)');
  });
});

describe('SiteInsightsView with traffic', () => {
  it('adds the Site tab first and opens it', () => {
    render(<SiteInsightsView snapshot={demoInsightsSnapshot()} traffic={demoTrafficReport()} locale="en-US" />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs[0].textContent).toBe('Site');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Sources' })).toBeTruthy();
  });

  it('without traffic nothing changes', () => {
    render(<SiteInsightsView snapshot={demoInsightsSnapshot()} locale="en-US" />);
    expect(screen.queryByRole('tab', { name: 'Site' })).toBeNull();
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');
  });
});
