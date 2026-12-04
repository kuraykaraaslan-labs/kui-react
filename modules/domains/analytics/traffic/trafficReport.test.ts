import { describe, it, expect } from 'vitest'
import { SiteTrafficReportSchema } from './types'
import { demoTrafficReport } from './demo'
import {
  CHANNEL_COLOR, CONTENT_GAP_RULES, TRAFFIC_CHANNELS, channelShares, contentGaps, contentGroups, gapPath, isMachinePath, reportContentGaps, contentRows, countryValues, crawlerTotals, hasTraffic, heatGrid, heatLevel,
  pageFlow, shareOf, sortedSources, sourceTrend, trafficDelta, trafficFormat, trafficLabel, trafficVitalsFormFactors, withShares,
} from './trafficReport'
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
    const t = crawlerTotals({ bots: [{ key: 'a', operator: '', kind: 'ai', hits: 3, pages: 1 }, { key: 'b', operator: '', kind: 'search', hits: 2, pages: 1 }, { key: 'c', operator: '', kind: 'ai', hits: 1, pages: 1 }] })
    expect(t).toEqual({ ai: 4, search: 2, other: 0, total: 6 })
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
