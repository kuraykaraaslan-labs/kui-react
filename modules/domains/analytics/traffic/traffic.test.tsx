import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { demoTrafficReport } from './demo';
import { SiteTrafficView } from './SiteTrafficView';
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
    expect(screen.getByText(/kept 36 months/)).toBeTruthy();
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
    expect(screen.getByText('chatgpt.com')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(20000); });
    expect(poll).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(poll).toHaveBeenCalledTimes(3);
    openTab('Overview');
    act(() => { vi.advanceTimersByTime(30000); });
    expect(poll).toHaveBeenCalledTimes(3);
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
