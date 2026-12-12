import { describe, it, expect } from 'vitest'
import { SiteTrafficReportSchema } from './types'
import { demoTrafficReport } from './demo'
import {
  AI_CRAWLER_KINDS, CHANNEL_COLOR, COMPARISON_COLOR, comparisonPoints, coverageStart, hasComparison, CONTENT_GAP_RULES, CRAWLER_COLOR, CRAWLER_KINDS, TRAFFIC_CHANNELS, channelShares, contentGaps, contentGroups, gapPath, isMachinePath, reportContentGaps, contentRows, countryValues, crawlerTotals, hasTraffic, heatGrid, heatLevel,
  pageFlow, shareOf, sortedSources, sourceTrend, trafficDelta, trafficFormat, trafficLabel, trafficVitalsFormFactors, withShares,
  CHANGE_RULES, DRIVER_DIMS, campaignLabel, changeDrivers, changeGroups, driverRows, type ChangeInput,
  CHECK_ERRORS, CHECK_UNKNOWN, CHECK_WARNINGS, checkProblemText, trafficCheckState, todayProjection,
} from './trafficReport'
import { DEMO_TRAFFIC_CHECK } from './demo'
import { TrafficCheckProblemEnum } from './types'
import { DEFAULT_SITE_TRAFFIC_MESSAGES as M } from './messages'

describe('deltas and shares', () => {
  it('a change needs a previous value above 0; the bounce rate is lower-is-better', () => {
    expect(trafficDelta(120, 100)).toEqual({ change: 0.2, good: true })
    expect(trafficDelta(0.3, 0.4, true)?.good).toBe(true)
    expect(trafficDelta(10, 0)).toBeNull()
    expect(trafficDelta(10, undefined)).toBeNull()
  })

  it('shares are fractions of the list\'s own total, largest first, ties in their order', () => {
    expect(shareOf(1, 0)).toBe(0)
    const rows = withShares([{ key: 'a', visitors: 1 }, { key: 'b', visitors: 3 }, { key: 'c', visitors: 1 }], 'visitors')
    expect(rows.map((r) => [r.key, r.share])).toEqual([['b', 0.6], ['a', 0.2], ['c', 0.2]])
  })
})

describe('channels', () => {
  it('fixed order and colour whatever the rank; channels without sessions are left out; repeated keys add up', () => {
    const c = channelShares({
      channels: [
        { key: 'referral', visitors: 1, sessions: 10, views: 20, conversions: 1 },
        { key: 'ai', visitors: 1, sessions: 30, views: 40, conversions: 0 },
        { key: 'search', visitors: 1, sessions: 0, views: 0, conversions: 0 },
        { key: 'ai', visitors: 1, sessions: 10, views: 1, conversions: 2 },
      ],
    })
    expect(c.map((x) => [x.key, x.sessions, x.share, x.color])).toEqual([['ai', 40, 0.8, 'var(--chart-2)'], ['referral', 10, 0.2, 'var(--chart-7)']])
    expect(c[0].conversions).toBe(2)
  })

  it('every channel has a distinct colour; direct is the neutral grey', () => {
    expect(new Set(TRAFFIC_CHANNELS.map((k) => CHANNEL_COLOR[k])).size).toBe(8)
    expect(CHANNEL_COLOR.direct).toBe('var(--text-secondary)')
  })
})

describe('sources', () => {
  it('sorted by sessions with the change against previousSessions', () => {
    const s = sortedSources([
      { key: 'b.com', channel: 'referral', visitors: 5, sessions: 5, views: 5, bounceRate: 0, avgEngagedSeconds: 0, conversions: 0, landingPages: [], referringPages: [] },
      { key: 'a.com', channel: 'referral', visitors: 9, sessions: 10, views: 9, bounceRate: 0, avgEngagedSeconds: 0, conversions: 0, previousSessions: 20, landingPages: [], referringPages: [] },
    ])
    expect(s.map((x) => x.key)).toEqual(['a.com', 'b.com'])
    expect(s[0].delta).toEqual({ change: -0.5, good: false })
    expect(s[1].delta).toBeNull()
  })

  it('the trend keeps the top five by total sessions, each with a fixed slot, days ascending', () => {
    const t = sourceTrend([
      { date: '2026-11-02', sessions: { a: 1, b: 5, c: 1, d: 1, e: 1, f: 1 } },
      { date: '2026-11-01', sessions: { a: 9, b: 1, c: 2, d: 3, e: 4, f: 0, z: 0 } },
    ])
    expect(t.keys).toEqual(['a', 'b', 'e', 'd', 'c'])
    expect(t.colors.a).toBe('var(--chart-1)')
    expect(t.days.map((d) => d.date)).toEqual(['2026-11-01', '2026-11-02'])
    expect(t.days[0].values).toEqual({ a: 9, b: 1, e: 4, d: 3, c: 2 })
  })
})

describe('page flow', () => {
  it('both sides sorted with their shares; an unknown page has no flow', () => {
    const f = pageFlow([{ key: '/p/', views: 10, from: [{ key: '(entrance)', views: 1 }, { key: '/', views: 3 }], to: [{ key: '(exit)', views: 4 }] }], '/p/')
    expect(f?.from.map((x) => [x.key, x.share])).toEqual([['/', 0.75], ['(entrance)', 0.25]])
    expect(f?.to[0]).toEqual({ key: '(exit)', views: 4, share: 1 })
    expect(pageFlow([], '/p/')).toBeNull()
  })
})

describe('heat map', () => {
  it('always 7 × 24, negatives and gaps as 0, five classes of the busiest hour', () => {
    const g = heatGrid([[10, 5, -1], [2.5]])
    expect(g.values).toHaveLength(7)
    expect(g.values.every((r) => r.length === 24)).toBe(true)
    expect(g.max).toBe(10)
    expect(g.total).toBe(17.5)
    expect(g.levels[0].slice(0, 3)).toEqual([5, 3, 0])
    expect(g.levels[1][0]).toBe(2)
    expect(heatLevel(0.01, 10)).toBe(1)
    expect(heatLevel(0, 10)).toBe(0)
  })
})

describe('content, crawlers, countries, vitals', () => {
  const r = demoTrafficReport()

  it('content groups in contract order, rows by views with their change', () => {
    expect(contentGroups(r.content)).toEqual(['type', 'category', 'author', 'language'])
    const rows = contentRows(r.content, 'type')
    expect(rows[0].key).toBe('page')
    expect(rows.find((x) => x.key === 'event')?.delta).toBeNull()
    expect(rows.find((x) => x.key === 'doc')?.delta?.good).toBe(true)
  })

  it('crawler hits add up per kind', () => {
    const t = crawlerTotals({ bots: [{ key: 'a', operator: '', kind: 'ai', hits: 3, pages: 1 }, { key: 'b', operator: '', kind: 'search', hits: 2, pages: 1 }, { key: 'c', operator: '', kind: 'ai', hits: 1, pages: 1 }, { key: 'chatgpt-user', operator: '', kind: 'fetch', hits: 5, pages: 2 }] })
    expect(t).toEqual({ ai: 4, fetch: 5, search: 2, other: 0, total: 11 })
  })

  it('fetches for a person are their own crawler kind; a report from before the kind parses fetch as 0', () => {
    expect(CRAWLER_KINDS).toEqual(['ai', 'fetch', 'search', 'other'])
    expect(AI_CRAWLER_KINDS).toEqual(['ai', 'fetch'])
    expect(CRAWLER_COLOR.fetch).toBe('var(--chart-6)')
    const old = SiteTrafficReportSchema.parse({ range: { start: '2026-11-01', end: '2026-11-28', days: 28 }, crawlers: { days: [{ date: '2026-11-01', ai: 3, search: 2, other: 1 }] } })
    expect(old.crawlers.days[0]).toEqual({ date: '2026-11-01', ai: 3, fetch: 0, search: 2, other: 1 })
    const demo = demoTrafficReport()
    expect(demo.crawlers.bots.filter((b) => b.kind === 'fetch').map((b) => b.key)).toEqual(['chatgpt-user', 'claude-user', 'perplexity-user'])
    expect(demo.crawlers.days.every((d) => d.fetch > 0)).toBe(true)
  })

  it('country values for the map: lower-case keys, the chosen measure', () => {
    expect(countryValues([{ key: 'TR', visitors: 3, sessions: 4, views: 9 }, { key: '', visitors: 1, sessions: 1, views: 1 }], 'views')).toEqual({ tr: 9, '': 1 })
  })

  it('vitals form factors with site data', () => {
    expect(trafficVitalsFormFactors(r.vitals)).toEqual(['phone', 'desktop'])
    expect(trafficVitalsFormFactors({ site: {} })).toEqual([])
  })
})

describe('format and words', () => {
  const f = trafficFormat('en-US')
  it('durations, shares, weekdays (Monday first) and names', () => {
    expect(f.duration(45)).toBe('45s')
    expect(f.duration(92)).toBe('1m 32s')
    expect(f.duration(120)).toBe('2m')
    expect(f.share(0.4213)).toBe('42%')
    expect(f.share(0.004)).toBe('0.4%')
    expect(f.weekdays[0]).toBe('Monday')
    expect(f.weekdaysShort[6]).toBe('Sun')
    expect(f.language('de', '?')).toBe('German')
    expect(f.country('de', '?')).toBe('Germany')
    expect(f.country('', 'Unknown')).toBe('Unknown')
    expect(f.decimal(2.345)).toBe('2.3')
  })

  it('enum words come from the messages, unknown keys print as they are', () => {
    expect(trafficLabel(M, 'channel', 'ai')).toBe('AI assistants')
    expect(trafficLabel(M, 'goal', 'video-play')).toBe('Video played')
    expect(trafficLabel(M, 'goal', 'datasheet-request')).toBe('datasheet-request')
  })
})

describe('comparison', () => {
  const day = (date: string, v: number) => ({ date, visitors: v, sessions: v * 2, views: v * 3 })
  const days = [day('2026-11-28', 10), day('2026-11-29', 11), day('2026-11-30', 12)]

  it('pairs day i with comparison day i, keeping both dates', () => {
    const prev = [day('2026-11-25', 1), day('2026-11-26', 2), day('2026-11-27', 3)]
    expect(comparisonPoints(days, prev, 'sessions')).toEqual([
      { date: '2026-11-28', prevDate: '2026-11-25', value: 2 },
      { date: '2026-11-29', prevDate: '2026-11-26', value: 4 },
      { date: '2026-11-30', prevDate: '2026-11-27', value: 6 },
    ])
  })

  it('a missing comparison day, and the days before counting began (coverage), are gaps, not zeros', () => {
    expect(comparisonPoints(days, [day('2026-11-27', 0)], 'views').map((p) => p.value)).toEqual([0, null, null])
    const prev = [day('2026-11-25', 0), day('2026-11-26', 0), day('2026-11-27', 3)]
    expect(comparisonPoints(days, prev, 'visitors', 1 / 3).map((p) => p.value)).toEqual([null, null, 3])
    expect(comparisonPoints(days, prev, 'visitors', 0).map((p) => p.value)).toEqual([null, null, null])
    expect(comparisonPoints(days, [], 'visitors').every((p) => p.value === null && p.prevDate === '')).toBe(true)
  })

  it('counting began on the first comparison day with a value, else the range start; changes need full coverage', () => {
    const r = { range: { start: '2026-11-28', end: '2026-11-30', days: 3 }, previousDays: [day('2026-11-25', 0), day('2026-11-26', 4), day('2026-11-27', 3)] }
    expect(coverageStart(r)).toBe('2026-11-26')
    expect(coverageStart({ ...r, previousDays: [] })).toBe('2026-11-28')
    expect(hasComparison({ compare: 'previous', previousCoverage: 1 })).toBe(true)
    expect(hasComparison({ compare: 'year', previousCoverage: 0.5 })).toBe(false)
    expect(hasComparison({ compare: 'none', previousCoverage: 1 })).toBe(false)
    expect(COMPARISON_COLOR).toBe('var(--text-secondary)')
  })

  it('the demo moves the comparison range by mode; none drops every previous number', () => {
    expect(demoTrafficReport({ days: 7 }).previousRange).toEqual({ start: '2026-11-17', end: '2026-11-23', days: 7 })
    expect(demoTrafficReport({ days: 90, compare: 'weekday' }).previousRange?.end).toBe('2026-08-31')
    expect(demoTrafficReport({ days: 28, compare: 'year' }).previousRange).toEqual({ start: '2025-11-03', end: '2025-11-30', days: 28 })
    const r = demoTrafficReport()
    expect(r.compare).toBe('previous')
    expect(r.previousDays).toHaveLength(28)
    expect(r.previousDays[0].date).toBe(r.previousRange?.start)
    const none = demoTrafficReport({ compare: 'none' })
    expect(SiteTrafficReportSchema.safeParse(none).success).toBe(true)
    expect(none.previousRange).toBeUndefined()
    expect(none.previousDays).toEqual([])
    expect(none.previousTotals).toEqual({})
    expect(none.sources.some((s) => s.previousSessions !== undefined)).toBe(false)
    expect(SiteTrafficReportSchema.parse({ range: r.range }).compare).toBe('previous')
    expect(SiteTrafficReportSchema.parse({ range: r.range }).previousCoverage).toBe(1)
  })
})

describe('demo report', () => {
  it('matches the contract, also empty, without consent and over 7 days', () => {
    expect(SiteTrafficReportSchema.safeParse(demoTrafficReport()).success).toBe(true)
    expect(SiteTrafficReportSchema.safeParse(demoTrafficReport({ empty: true })).success).toBe(true)
    expect(SiteTrafficReportSchema.safeParse(demoTrafficReport({ cookieConsent: false, live: false })).success).toBe(true)
    const week = demoTrafficReport({ days: 7 })
    expect(week.days).toHaveLength(7)
    expect(week.range).toEqual({ start: '2026-11-24', end: '2026-11-30', days: 7 })
  })

  it('has the countries, sources and crawlers the showcase talks about', () => {
    const r = demoTrafficReport()
    for (const k of ['tr', 'de', 'us', 'gb', 'nl']) expect(r.countries.some((c) => c.key === k)).toBe(true)
    for (const k of ['google.com', 'chatgpt.com', 'perplexity.ai', 'linkedin.com']) expect(r.sources.some((s) => s.key === k)).toBe(true)
    expect(r.sources.some((s) => s.channel === 'referral' && s.landingPages.length && s.referringPages.length)).toBe(true)
    for (const k of ['gptbot', 'claudebot', 'perplexitybot', 'googlebot', 'bingbot']) expect(r.crawlers.bots.some((b) => b.key === k)).toBe(true)
    expect(r.hours).toHaveLength(7)
    expect(hasTraffic(r)).toBe(true)
    expect(hasTraffic(demoTrafficReport({ empty: true }))).toBe(false)
    const crawlOnly = demoTrafficReport({ empty: true })
    crawlOnly.crawlers = { bots: [{ key: 'gptbot', operator: 'OpenAI', kind: 'ai', hits: 3, pages: 1 }], pages: [], days: [] }
    expect(hasTraffic(crawlOnly)).toBe(true)
    expect(r.totals.visitors).toBe(r.days.reduce((s, d) => s + d.visitors, 0))
  })
})

describe('content gaps', () => {
  it('paths match without query, fragment and trailing slash; machine files are not content', () => {
    expect(gapPath('/docs/?x=1#a')).toBe('/docs')
    expect(gapPath('/docs//')).toBe('/docs')
    expect(gapPath('/')).toBe('/')
    expect(gapPath('/?utm_source=x')).toBe('/')
    for (const p of ['/robots.txt', '/llms.txt', '/sitemap.xml', '/wp-sitemap-posts-post-1.xml', '/feed/', '/blog/feed', '/files/a.PDF']) expect(isMachinePath(p)).toBe(true)
    for (const p of ['/', '/docs/feeder-guide/', '/blog/xml-tips/']) expect(isMachinePath(p)).toBe(false)
  })

  it('AI reads, people don\'t: at least 5 AI hits and views at most a tenth of them, most AI hits first', () => {
    const g = contentGaps({
      pages: [{ key: '/a/', title: 'A', views: 3 }, { key: '/b/', views: 4 }, { key: '/c/', views: 0 }],
      crawls: [
        { key: '/a', kind: 'ai', hits: 20 }, { key: '/a/?x=1', kind: 'ai', hits: 10 }, { key: '/a/', kind: 'search', hits: 7 },
        { key: '/b/', kind: 'ai', hits: 39 }, // 4 × 10 > 39
        { key: '/c/', kind: 'ai', hits: 4 }, // under 5
        { key: '/d/', kind: 'ai', hits: 5 }, // no views at all: kept, with the crawled path
        { key: '/e/', kind: 'search', hits: 500 }, // search only: no AI hits
        { key: '/llms.txt', kind: 'ai', hits: 900 }, { key: '/gone/', kind: 'ai', hits: 80 },
      ],
      notFound: ['/gone'],
    })
    expect(g.aiOnly).toEqual([
      { key: '/a/', title: 'A', aiHits: 30, searchHits: 7, views: 3 },
      { key: '/d/', title: '', aiHits: 5, searchHits: 0, views: 0 },
    ])
  })

  it('people read, AI doesn\'t: at least 20 views and AI hits at most a fiftieth of them, most views first', () => {
    const g = contentGaps({
      pages: [{ key: '/x/', title: 'X', views: 100 }, { key: '/x', views: 10 }, { key: '/y/', views: 49 }, { key: '/z/', views: 19 }, { key: '/w/', views: 60 }],
      crawls: [{ key: '/x/', kind: 'ai', hits: 2 }, { key: '/x/', kind: 'other', hits: 50 }, { key: '/y/', kind: 'ai', hits: 1 }, { key: '/w/', kind: 'ai', hits: 2 }],
    })
    // /x/ and /x add up (110 views, the row keeps the busier path and its title); /y/ 1 × 50 > 49; /z/ under 20; /w/ 2 × 50 > 60.
    expect(g.humanOnly).toEqual([{ key: '/x/', title: 'X', aiHits: 2, searchHits: 0, views: 110 }])
    expect(g.aiOnly).toEqual([])
  })

  it('AI hits count AI crawlers and fetches for a person, not search or other crawlers', () => {
    const g = contentGaps({
      pages: [{ key: '/f/', title: 'F', views: 0 }, { key: '/h/', title: 'H', views: 100 }],
      crawls: [{ key: '/f/', kind: 'fetch', hits: 3 }, { key: '/f/', kind: 'ai', hits: 2 }, { key: '/f/', kind: 'other', hits: 9 }, { key: '/h/', kind: 'fetch', hits: 3 }],
    })
    // /f/: 3 fetches + 2 crawls = 5 AI hits; /h/: 3 fetches × 50 > 100 views, so people and AI both read it.
    expect(g.aiOnly).toEqual([{ key: '/f/', title: 'F', aiHits: 5, searchHits: 0, views: 0 }])
    expect(g.humanOnly).toEqual([])
  })

  it('each list keeps 25 rows; a report without gaps reads as two empty lists', () => {
    const pages = Array.from({ length: 30 }, (_, i) => ({ key: `/p${i}/`, views: 100 + i }))
    expect(contentGaps({ pages, crawls: [] }).humanOnly).toHaveLength(CONTENT_GAP_RULES.limit)
    expect(contentGaps({ pages, crawls: [] }).humanOnly[0].key).toBe('/p29/')
    expect(reportContentGaps({})).toEqual({ aiOnly: [], humanOnly: [] })
  })

  it('the demo has both lists, built by the rule', () => {
    const g = demoTrafficReport().contentGaps
    expect(g.aiOnly.map((x) => x.key)).toEqual(['/blog/opc-ua-basics/', '/docs/api/v1-deprecated/', '/glossary/rs-485/', '/docs/modbus-gateway/register-map/'])
    expect(g.humanOnly.map((x) => x.key)).toEqual(['/contact/', '/careers/', '/events/spring-fair/'])
    expect(SiteTrafficReportSchema.parse(demoTrafficReport()).contentGaps.aiOnly).toHaveLength(4)
    expect(SiteTrafficReportSchema.parse({ range: { start: '2026-11-01', end: '2026-11-28', days: 28 } }).contentGaps).toEqual({ aiOnly: [], humanOnly: [] })
  })
})

// The same numeric fixtures as tests/traffic-test.php in kui-wordpress-saas (Aggregate::change).
const RISE: ChangeInput = {
  days: 28,
  current: {
    total: 1200,
    rows: {
      channel: [{ key: 'search', sessions: 700 }, { key: 'direct', sessions: 300 }, { key: 'ai', sessions: 200 }],
      source: [
        { key: 'google.com', channel: 'search', sessions: 600 }, { key: 'bing.com', channel: 'search', sessions: 100 },
        { key: 'chatgpt.com', channel: 'ai', sessions: 200 }, { key: '', channel: 'referral', sessions: 90 },
      ],
      landing: [{ key: '/pricing/', label: 'Pricing', sessions: 300 }, { key: '/', label: 'Home', sessions: 400 }, { key: '', sessions: 80 }],
      country: [{ key: 'tr', sessions: 800 }, { key: 'de', sessions: 200 }],
      device: [{ key: 'desktop', sessions: 700 }, { key: 'phone', sessions: 480 }, { key: 'tv', sessions: 100 }],
    },
  },
  previous: {
    total: 1000,
    rows: {
      channel: [{ key: 'search', sessions: 500 }, { key: 'direct', sessions: 340 }, { key: 'ai', sessions: 160 }],
      source: [{ key: 'google.com', channel: 'search', sessions: 420 }, { key: 'bing.com', channel: 'search', sessions: 80 }, { key: 'chatgpt.com', channel: 'ai', sessions: 160 }],
      landing: [{ key: '/pricing/', label: 'Pricing (old title)', sessions: 200 }, { key: '/', label: 'Home', sessions: 380 }, { key: '/old/', label: 'Old page', sessions: 30 }],
      country: [{ key: 'tr', sessions: 700 }, { key: 'de', sessions: 198 }],
      device: [{ key: 'desktop', sessions: 600 }, { key: 'phone', sessions: 400 }],
    },
  },
}

describe('why it changed', () => {
  const pick = (rows: Array<{ dim: string; key: string; contribution: number }>) => rows.map((d) => [d.dim, d.key, Math.round(d.contribution * 1000) / 1000])

  it('is null without previous sessions; not notable on a short range, a small base, a small change or few sessions', () => {
    expect(changeDrivers({ ...RISE, previous: { total: 0, rows: {} } })).toBeNull()
    const short = changeDrivers({ ...RISE, days: 1 })
    expect(short).toMatchObject({ current: 1200, previous: 1000, delta: 200, notable: false, drivers: [], offsets: [] })
    expect(short?.change).toBeCloseTo(0.2)
    expect(changeDrivers({ days: 28, current: { total: 60, rows: {} }, previous: { total: 40, rows: {} } })?.notable).toBe(false)
    expect(changeDrivers({ days: 28, current: { total: 1050, rows: {} }, previous: { total: 1000, rows: {} } })?.notable).toBe(false)
    expect(changeDrivers({ days: 28, current: { total: 58, rows: {} }, previous: { total: 50, rows: {} } })?.notable).toBe(false)
    expect(changeDrivers({ days: 7, current: { total: 60, rows: {} }, previous: { total: 50, rows: {} } })?.notable).toBe(true)
    expect(CHANGE_RULES.minDays).toBe(7)
    expect(DRIVER_DIMS).toEqual(['channel', 'source', 'landing', 'campaign', 'country', 'device'])
  })

  it('a rise driven by search, google.com and /pricing, with what offset it', () => {
    const c = changeDrivers(RISE)!
    expect(c.notable).toBe(true)
    expect(pick(c.drivers)).toEqual([
      ['channel', 'search', 1], ['channel', 'ai', 0.2],
      ['source', 'google.com', 0.9], ['source', 'chatgpt.com', 0.2], ['source', 'bing.com', 0.1],
      ['landing', '/pricing/', 0.5], ['landing', '/', 0.1],
      ['country', 'tr', 0.5],
      ['device', 'desktop', 0.5], ['device', 'phone', 0.4],
    ])
    expect(c.drivers.find((d) => d.key === 'google.com')).toMatchObject({ current: 600, previous: 420, delta: 180, channel: 'search', label: '' })
    expect(c.drivers.find((d) => d.key === '/pricing/')?.label).toBe('Pricing')
    // de moved by 2 (under rowMin and 5 % of the change); the empty source and landing keys and the tv device are not rows.
    expect(c.drivers.some((d) => d.key === 'de' || d.key === '' || d.key === 'tv')).toBe(false)
    expect(pick(c.offsets)).toEqual([['channel', 'direct', -0.2], ['landing', '/old/', -0.15]])
    expect(c.offsets[1]).toMatchObject({ label: 'Old page', current: 0, previous: 30, delta: -30 })
  })

  it('channel contributions sum to 1 when nothing moved the other way; a fall mirrors a rise', () => {
    const rows = (search: number, ai: number) => ({ channel: [{ key: 'search', sessions: search }, { key: 'ai', sessions: ai }, { key: 'direct', sessions: 300 }] })
    const up = changeDrivers({ days: 28, current: { total: 1200, rows: rows(700, 200) }, previous: { total: 960, rows: rows(500, 160) } })!
    expect(up.drivers.reduce((s, d) => s + d.contribution, 0)).toBeCloseTo(1)
    expect(up.offsets).toEqual([])
    const down = changeDrivers({ days: 28, current: { total: 960, rows: rows(500, 160) }, previous: { total: 1200, rows: rows(700, 200) } })!
    expect(down.delta).toBe(-240)
    expect(pick(down.drivers)).toEqual([['channel', 'search', 0.833], ['channel', 'ai', 0.167]])
  })

  it('a new key, ties broken by key, at most three per dimension and three offsets', () => {
    const src = (keys: Array<[string, number]>) => keys.map(([key, sessions]) => ({ key, sessions, channel: 'referral' as const }))
    const { drivers, offsets } = driverRows({
      days: 28,
      current: { total: 1200, rows: { source: src([['b.example', 20], ['a.example', 20], ['c.example', 20], ['d.example', 19]]), landing: [{ key: '/x/', sessions: 0 }, { key: '/y/', sessions: 0 }, { key: '/z/', sessions: 0 }, { key: '/w/', sessions: 0 }] } },
      previous: { total: 1000, rows: { landing: [{ key: '/x/', sessions: 25 }, { key: '/y/', sessions: 25 }, { key: '/z/', sessions: 30 }, { key: '/w/', sessions: 21 }] } },
    }, 200)
    expect(drivers.map((d) => [d.key, d.previous])).toEqual([['a.example', 0], ['b.example', 0], ['c.example', 0]])
    expect(offsets.map((d) => d.key)).toEqual(['/z/', '/x/', '/y/'])
    expect(driverRows(RISE, 0)).toEqual({ drivers: [], offsets: [] })
  })

  it('groups: sources under their channel, a source whose channel is not a driver on its own, countries and devices together', () => {
    const c = changeDrivers({
      ...RISE,
      current: { ...RISE.current, rows: { ...RISE.current.rows, source: [...(RISE.current.rows.source ?? []), { key: 'news.example', channel: 'referral', sessions: 30 }], campaign: [{ key: 'newsletter|email|nov', sessions: 40 }] } },
    })!
    const g = changeGroups(c)
    expect(g.map((x) => x.dim)).toEqual(['channel', 'landing', 'campaign', 'place'])
    expect(g[0].rows.map((r) => [r.key, r.children.map((x) => x.key)])).toEqual([['search', ['google.com']], ['ai', ['chatgpt.com']], ['news.example', []]])
    // news.example (+30) took bing.com's (+20) place among the three sources.
    expect(c.drivers.some((d) => d.key === 'bing.com')).toBe(false)
    expect(g[3].rows.map((r) => r.key)).toEqual(['tr', 'desktop', 'phone'])
    expect(changeGroups(null)).toEqual([])
    expect(changeGroups({ drivers: [{ dim: 'landing', key: '/', label: '', current: 9, previous: 0, delta: 9, contribution: 1 }] }).map((x) => x.dim)).toEqual(['landing'])
    expect(campaignLabel('newsletter|email|nov')).toBe('nov (newsletter / email)')
    expect(campaignLabel('partner||')).toBe('partner')
    expect(campaignLabel('fair|qr|')).toBe('fair / qr')
  })

  it('the demo explains its rise; none and a short range carry no lists', () => {
    const r = demoTrafficReport()
    expect(SiteTrafficReportSchema.parse(r).change?.notable).toBe(true)
    expect(r.change?.previous).toBe(r.previousTotals.sessions)
    expect(r.change?.drivers.some((d) => d.dim === 'source' && d.key === 'chatgpt.com')).toBe(true)
    expect(r.change?.offsets.length).toBeGreaterThan(0)
    expect(demoTrafficReport({ compare: 'none' }).change).toBeNull()
    expect(demoTrafficReport({ days: 1 }).change?.notable).toBe(false)
    expect(SiteTrafficReportSchema.parse({ range: r.range }).change).toBeNull()
  })
})

describe('counting self-test', () => {
  it('an older report (no check) parses with check null; a check fills its defaults', () => {
    const r = demoTrafficReport()
    const { check: _c, ...old } = r
    expect(SiteTrafficReportSchema.parse(old).check).toBeNull()
    const c = SiteTrafficReportSchema.parse({ range: r.range, check: { at: '2026-11-30T00:01:00Z', state: 'error', problems: ['noConfig'] } }).check
    expect(c).toEqual({ at: '2026-11-30T00:01:00Z', state: 'error', problems: ['noConfig'], cached: null, fast: false, beaconMs: null, code: 0, blocker: '' })
    expect(() => SiteTrafficReportSchema.parse({ range: r.range, check: { at: 'x', state: 'ok', problems: ['nope'] } })).toThrow()
    expect(SiteTrafficReportSchema.parse({ range: r.range, alerts: [{ date: '2026-11-30', kind: 'check', value: 403, expected: 0, subject: 'beaconBlocked' }] }).alerts[0].kind).toBe('check')
    expect(r.check).toEqual(DEMO_TRAFFIC_CHECK)
    expect(demoTrafficReport({ check: null }).check).toBeNull()
  })

  it('every problem is in exactly one severity group; the state table is the one the WordPress port uses (Probe::state)', () => {
    const all = [...CHECK_ERRORS, ...CHECK_WARNINGS, ...CHECK_UNKNOWN]
    expect([...all].sort()).toEqual([...TrafficCheckProblemEnum.options].sort())
    // The same cases as tests/traffic-probe-test.php.
    const table: Array<[string[], string]> = [
      [[], 'ok'],
      [['unreachable'], 'unknown'],
      [['excluded'], 'unknown'],
      [['delayed'], 'warning'],
      [['unreachable', 'beaconUnreachable'], 'warning'],
      [['noScript', 'badSignature'], 'warning'],
      [['delayed', 'beaconBlocked'], 'error'],
      [['unreachable', 'beaconHidden'], 'error'],
      [['staleRoute'], 'error'],
      [['fastFailed'], 'warning'],
    ]
    for (const [problems, state] of table) expect(trafficCheckState(problems)).toBe(state)
  })

  it('a problem in words fills the status and the blocker\'s name; the id without a sentence', () => {
    expect(checkProblemText(M, { code: 403, blocker: 'wordfence' }, 'beaconBlocked')).toBe('Visits are refused by Wordfence (403): allow POST requests to the counting address.')
    expect(checkProblemText(M, { code: 403, blocker: 'acme-waf' }, 'beaconBlocked')).toBe('Visits are refused by acme-waf (403): allow POST requests to the counting address.')
    expect(checkProblemText(M, { code: 403 }, 'beaconBlocked')).toBe('Visits are refused by a firewall (403): allow POST requests to the counting address.')
    expect(checkProblemText(M, null, 'noConfig')).toMatch(/^The home page, as visitors get it, has no counting settings/)
    expect(checkProblemText(M, null, 'somethingNew')).toBe('somethingNew')
    for (const p of TrafficCheckProblemEnum.options) expect(checkProblemText(M, null, p)).not.toBe(p)
  })
})

describe('today while it runs', () => {
  const days = [
    { date: '2026-12-10', visitors: 50, sessions: 60, views: 90 },
    { date: '2026-12-11', visitors: 55, sessions: 64, views: 100 },
    { date: '2026-12-12', visitors: 20, sessions: 24, views: 40 },
  ]
  const today = { date: '2026-12-12', share: 0.4, visitors: 52, sessions: 61, views: 98 }

  it('leaves the last full day and ends on the estimate, with the count so far', () => {
    expect(todayProjection(days, today, 'views')).toEqual({ from: { date: '2026-12-11', value: 100 }, date: '2026-12-12', value: 98, soFar: 40 })
  })

  it('no estimate, or days that do not end today: none', () => {
    expect(todayProjection(days, null, 'views')).toBeNull()
    expect(todayProjection(days.slice(0, 2), today, 'views')).toBeNull()
  })

  it('never below the count so far; a one-day range has no line to leave', () => {
    expect(todayProjection(days, { ...today, views: 10 }, 'views')!.value).toBe(40)
    expect(todayProjection(days.slice(2), today, 'sessions')).toEqual({ from: null, date: '2026-12-12', value: 61, soFar: 24 })
  })

  it('the schema defaults it to null for older hosts', () => {
    const { today: _drop, ...old } = demoTrafficReport()
    expect(SiteTrafficReportSchema.parse(old).today).toBeNull()
    expect(demoTrafficReport({ today: false }).today).toBeNull()
  })
})
