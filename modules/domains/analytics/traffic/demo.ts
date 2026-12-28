import type { SiteTrafficReport, TrafficChannel, TrafficCheck, TrafficCompare, TrafficCrawlerKind, TrafficSourceRow, TrafficVisit } from './types'
import { changeDrivers, contentGaps, type DriverInputRow } from './trafficReport'

/** A deterministic 0..1 wobble (no Math.random, so the showcase and tests are stable). */
const wob = (i: number, salt = 1) => {
  const x = Math.sin(i * 12.9898 * salt + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const r = (v: number) => Math.round(v)

type SourceSeed = readonly [key: string, channel: TrafficChannel, weight: number, bounce: number, avg: number, conv: number, prevFactor: number,
  landing: ReadonlyArray<readonly [string, number]>, referring: ReadonlyArray<readonly [string, number]>]

const SOURCES: readonly SourceSeed[] = [
  ['google.com', 'search', 0.31, 0.38, 74, 0.021, 0.92, [['/', 0.22], ['/docs/modbus-gateway/', 0.18], ['/blog/lorawan-vs-nb-iot/', 0.15], ['/pricing/', 0.08]], []],
  ['bing.com', 'search', 0.05, 0.41, 69, 0.018, 1.1, [['/', 0.3], ['/docs/modbus-gateway/', 0.2]], []],
  ['duckduckgo.com', 'search', 0.02, 0.36, 81, 0.02, 0.8, [['/blog/lorawan-vs-nb-iot/', 0.4]], []],
  ['chatgpt.com', 'ai', 0.045, 0.29, 112, 0.034, 0.55, [['/docs/modbus-gateway/', 0.34], ['/pricing/', 0.21], ['/docs/api/', 0.16]], []],
  ['perplexity.ai', 'ai', 0.018, 0.31, 98, 0.029, 0.6, [['/blog/lorawan-vs-nb-iot/', 0.45], ['/docs/api/', 0.2]], [['/search/new', 0.3]]],
  ['gemini.google.com', 'ai', 0.009, 0.34, 88, 0.02, 0.7, [['/', 0.5]], []],
  ['copilot.microsoft.com', 'ai', 0.006, 0.33, 92, 0.025, 0.8, [['/docs/api/', 0.6]], []],
  ['claude.ai', 'ai', 0.005, 0.27, 121, 0.04, 0.5, [['/docs/modbus-gateway/', 0.55]], []],
  ['linkedin.com', 'social', 0.04, 0.52, 48, 0.012, 1.3, [['/blog/scada-in-the-browser/', 0.48], ['/careers/', 0.2]], [['/feed/', 0.6], ['/company/example-industrial/', 0.15]]],
  ['x.com', 'social', 0.012, 0.61, 35, 0.004, 0.9, [['/blog/scada-in-the-browser/', 0.6]], []],
  ['facebook.com', 'social', 0.008, 0.66, 30, 0.003, 1, [['/', 0.5]], []],
  ['newsletter', 'email', 0.025, 0.33, 95, 0.03, 1.2, [['/blog/scada-in-the-browser/', 0.5], ['/pricing/', 0.2]], []],
  ['googleads', 'paid', 0.02, 0.48, 52, 0.026, 1.05, [['/pricing/', 0.7], ['/', 0.2]], []],
  ['spring-fair', 'campaign', 0.008, 0.4, 70, 0.02, 0, [['/events/spring-fair/', 0.9]], []],
  ['github.com', 'referral', 0.022, 0.35, 102, 0.008, 0.95, [['/docs/api/', 0.5], ['/docs/sdk/', 0.3]], [['/example-industrial/sdk-js', 0.4], ['/example-industrial/sdk-js/issues/112', 0.1]]],
  ['stackoverflow.com', 'referral', 0.011, 0.44, 77, 0.004, 1.2, [['/docs/modbus-gateway/', 0.7]], [['/questions/7712045/modbus-rtu-over-tcp-gateway', 0.6]]],
  ['automation-weekly.example', 'referral', 0.014, 0.37, 88, 0.016, 2.4, [['/blog/lorawan-vs-nb-iot/', 0.8]], [['/2026/11/lpwan-roundup/', 0.75]]],
  ['partner-integrator.example', 'referral', 0.007, 0.3, 131, 0.05, 0.9, [['/partners/', 0.5], ['/pricing/', 0.3]], [['/solutions/remote-monitoring/', 0.6]]],
  ['wikipedia.org', 'referral', 0.004, 0.5, 61, 0, 1, [['/blog/lorawan-vs-nb-iot/', 1]], []],
]

const PAGES: ReadonlyArray<readonly [key: string, title: string, weight: number, avg: number, scroll: number, read: number, copies: number, rage: number, errors: number]> = [
  ['/', 'Home', 0.2, 41, 0.52, 0.12, 0, 4, 0],
  ['/docs/modbus-gateway/', 'Modbus gateway setup', 0.12, 164, 0.71, 0.46, 88, 1, 0],
  ['/blog/lorawan-vs-nb-iot/', 'LoRaWAN or NB-IoT: which one when', 0.1, 192, 0.78, 0.51, 23, 0, 0],
  ['/pricing/', 'Pricing', 0.09, 76, 0.64, 0.3, 5, 11, 2],
  ['/docs/api/', 'REST API reference', 0.07, 143, 0.58, 0.34, 140, 0, 0],
  ['/blog/scada-in-the-browser/', 'SCADA in the browser', 0.06, 171, 0.74, 0.44, 12, 0, 0],
  ['/docs/sdk/', 'JavaScript SDK', 0.04, 120, 0.62, 0.38, 61, 0, 0],
  ['/contact/', 'Contact', 0.035, 58, 0.81, 0.2, 2, 3, 0],
  ['/partners/', 'Partners', 0.02, 66, 0.55, 0.21, 0, 0, 0],
  ['/careers/', 'Careers', 0.02, 54, 0.6, 0.25, 0, 0, 0],
  ['/events/spring-fair/', 'Meet us at the spring fair', 0.012, 47, 0.69, 0.27, 0, 0, 0],
  ['/blog/edge-gateways-2023/', 'Edge gateways in 2023', 0.01, 88, 0.48, 0.18, 1, 0, 0],
]

const COUNTRIES: ReadonlyArray<readonly [string, number]> = [
  ['tr', 0.46], ['de', 0.14], ['us', 0.1], ['gb', 0.06], ['nl', 0.05], ['fr', 0.03], ['az', 0.025], ['ru', 0.02], ['in', 0.018], ['it', 0.015],
  ['pl', 0.012], ['br', 0.01], ['ae', 0.009], ['jp', 0.006], ['sg', 0.005], ['ca', 0.005], ['au', 0.004], ['', 0.012],
]

/**
 * "Why it changed": each landing page's, country's, device's and campaign's sessions in the comparison period as a
 * factor of the current ones (any other: `PREV_FACTOR`). Pricing and the Modbus docs drew more entries, Germany and
 * phones grew, the spring-fair campaign is new, the newsletter and the US fell back.
 */
const PREV_FACTOR = 0.9
const PREV_LANDING: Readonly<Record<string, number>> = { '/pricing/': 0.62, '/docs/modbus-gateway/': 0.8, '/events/spring-fair/': 0, '/blog/scada-in-the-browser/': 1.2 }
const PREV_COUNTRY: Readonly<Record<string, number>> = { de: 0.7, us: 1.12 }
const PREV_DEVICE: Readonly<Record<string, number>> = { desktop: 0.94, phone: 0.8, tablet: 0.95, other: 1 }
const PREV_CAMPAIGN: Readonly<Record<string, number>> = { 'november-digest': 1.3, 'modbus-gateway': 0.8, 'booth-b12': 0, '': 1 }

/** The demo's counting self-test: it passed early that morning, the home page came from the page cache. */
export const DEMO_TRAFFIC_CHECK: TrafficCheck = { at: '2026-11-30T00:01:00Z', state: 'ok', problems: [], cached: true, fast: false, beaconMs: 84, code: 204, blocker: '' }

/** The latest visitors of the demo's Live tab: one with two visits, one who went on to another site. */
const DEMO_VISITS: TrafficVisit[] = [
  { id: 6, active: true, startedAt: '2026-11-30T17:37:40Z', lastAt: '2026-11-30T17:44:20Z', country: 'tr', device: 'desktop', browser: 'chrome', os: 'windows', returning: false, source: 'google.com', channel: 'search', refPath: '/', campaign: '', landing: '/blog/lorawan-vs-nb-iot/', page: '/docs/modbus-gateway/', onPageSeconds: 250, engagedSeconds: 140, views: 2, pages: [
      { at: '2026-11-30T17:37:40Z', path: '/blog/lorawan-vs-nb-iot/', notFound: false, engagedSeconds: 140, scroll: 85, leftTo: '' },
      { at: '2026-11-30T17:40:20Z', path: '/docs/modbus-gateway/', notFound: false, engagedSeconds: 0, scroll: 0, leftTo: '' },
    ], person: 2 },
  { id: 5, active: true, startedAt: '2026-11-30T17:42:55Z', lastAt: '2026-11-30T17:44:05Z', country: 'de', device: 'phone', browser: 'safari', os: 'ios', returning: false, source: 'chatgpt.com', channel: 'ai', refPath: '/', campaign: '', landing: '/pricing/', page: '/pricing/', onPageSeconds: 95, engagedSeconds: 0, views: 1, pages: [
      { at: '2026-11-30T17:42:55Z', path: '/pricing/', notFound: false, engagedSeconds: 0, scroll: 0, leftTo: '' },
    ], person: 5 },
  { id: 4, active: true, startedAt: '2026-11-30T17:32:50Z', lastAt: '2026-11-30T17:43:30Z', country: 'us', device: 'desktop', browser: 'firefox', os: 'macos', returning: true, source: '', channel: 'direct', refPath: '', campaign: '', landing: '/', page: '/contact/', onPageSeconds: 290, engagedSeconds: 340, views: 3, pages: [
      { at: '2026-11-30T17:32:50Z', path: '/', notFound: false, engagedSeconds: 30, scroll: 40, leftTo: '' },
      { at: '2026-11-30T17:33:50Z', path: '/docs/api/', notFound: false, engagedSeconds: 310, scroll: 95, leftTo: '' },
      { at: '2026-11-30T17:39:40Z', path: '/contact/', notFound: false, engagedSeconds: 0, scroll: 0, leftTo: '' },
    ], person: 4 },
  { id: 3, active: false, startedAt: '2026-11-30T17:01:10Z', lastAt: '2026-11-30T17:04:30Z', country: 'tr', device: 'phone', browser: 'chrome', os: 'android', returning: false, source: 'linkedin.com', channel: 'social', refPath: '/feed/', campaign: 'spring-launch', landing: '/', page: '/pricing/', onPageSeconds: 0, engagedSeconds: 101, views: 3, pages: [
      { at: '2026-11-30T17:01:10Z', path: '/', notFound: false, engagedSeconds: 22, scroll: 35, leftTo: '' },
      { at: '2026-11-30T17:02:10Z', path: '/old-page/', notFound: true, engagedSeconds: 4, scroll: 100, leftTo: '' },
      { at: '2026-11-30T17:02:30Z', path: '/pricing/', notFound: false, engagedSeconds: 75, scroll: 70, leftTo: 'github.com' },
    ], person: 3 },
  { id: 2, active: false, startedAt: '2026-11-30T12:10:00Z', lastAt: '2026-11-30T12:11:00Z', country: 'tr', device: 'desktop', browser: 'chrome', os: 'windows', returning: false, source: '', channel: 'direct', refPath: '/', campaign: '', landing: '/', page: '/', onPageSeconds: 0, engagedSeconds: 35, views: 1, pages: [
      { at: '2026-11-30T12:10:00Z', path: '/', notFound: false, engagedSeconds: 35, scroll: 60, leftTo: '' },
    ], person: 2 },
]

/**
 * A deterministic demo report (showcase and tests): 28 days ending 2026-11-30 (or `days`) of a small industrial-IoT
 * vendor's site — Turkey first, then Germany, the US, the UK and the Netherlands; search, AI assistants (ChatGPT,
 * Perplexity, Gemini, Copilot, Claude), LinkedIn and a few referring sites with their landing and referring pages;
 * crawlers (GPTBot, ClaudeBot, PerplexityBot, Googlebot, Bingbot), AI assistants that fetched pages for a person
 * (ChatGPT-User, Claude-User, Perplexity-User) and the content gaps they show, real-user Web Vitals and three alerts (a spike with what drove it, missing pages, a goal that went quiet).
 * Sessions rose about 12 % against the comparison period, so the Overview explains why (`change`).
 * `empty`: a site nobody visited yet. `cookieConsent`: returning visitors recognised (default true). `live`: false drops
 * the live block. `compare`: what the range is compared with (default `previous`; `weekday` and `year` move the
 * comparison range, `none` drops it with every change). `check`: the counting self-test (default a passing one,
 * `DEMO_TRAFFIC_CHECK`; null: none ran).
 */
export function demoTrafficReport(opts: { days?: number; empty?: boolean; cookieConsent?: boolean; live?: boolean; compare?: TrafficCompare; check?: TrafficCheck | null; today?: boolean } = {}): SiteTrafficReport {
  const days = Math.max(1, Math.round(opts.days ?? 28))
  const compare = opts.compare ?? 'previous'
  const end = Date.UTC(2026, 10, 30)
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  const dates = Array.from({ length: days }, (_, i) => iso(end - (days - 1 - i) * 86400000))
  const range = { start: dates[0], end: dates[days - 1], days }
  // The comparison range's last day: right before the range, whole weeks back, or the same date a year earlier.
  const prevEnd = compare === 'weekday' ? end - 7 * Math.ceil(days / 7) * 86400000 : compare === 'year' ? Date.UTC(2025, 10, 30) : end - days * 86400000
  const prevDates = Array.from({ length: days }, (_, i) => iso(prevEnd - (days - 1 - i) * 86400000))
  const previousRange = compare === 'none' ? undefined : { start: prevDates[0], end: prevDates[days - 1], days }
  const generatedAt = '2026-11-30T17:45:00Z'
  const consent = opts.cookieConsent ?? true
  const base = {
    generatedAt, range, previousRange, compare, previousCoverage: 1, retentionMonths: 36, cookieConsent: consent,
    previousTotals: {}, change: null, previousDays: [], hours: [], pages: [], notFound: [], channels: [], sources: [], sourceDays: [], campaigns: [], countries: [], languages: [],
    devices: [], browsers: [], os: [], goals: [], flow: [], content: [], decay: [], forms: [], languageDemand: [], errors: [], alerts: [],
    crawlers: { bots: [], pages: [], days: [] }, contentGaps: { aiOnly: [], humanOnly: [] }, vitals: { samples: 0, site: {}, pages: [] },
    check: opts.check === undefined ? DEMO_TRAFFIC_CHECK : opts.check,
    today: null,
  }
  if (opts.empty) {
    return {
      ...base,
      totals: { visitors: 0, sessions: 0, views: 0, bounceRate: 0, avgEngagedSeconds: 0, viewsPerSession: 0, returningShare: null },
      days: dates.map((date) => ({ date, visitors: 0, sessions: 0, views: 0 })),
      live: opts.live === false ? undefined : { at: generatedAt, windowMinutes: 5, visitors: 0, pages: [], countries: [], sources: [], visits: [] },
    }
  }

  const dayRows = dates.map((date, i) => {
    const wd = new Date(`${date}T00:00:00Z`).getUTCDay()
    const weekend = wd === 0 || wd === 6 ? 0.58 : 1
    const visitors = r((360 + 60 * wob(i, 3) + i * 2.2) * weekend)
    const sessions = r(visitors * (1.17 + 0.05 * wob(i, 5)))
    return { date, visitors, sessions, views: r(sessions * (2.35 + 0.3 * wob(i, 7))) }
  })
  const sum = (k: 'visitors' | 'sessions' | 'views') => dayRows.reduce((s, d) => s + d[k], 0)
  const visitors = sum('visitors')
  const sessions = sum('sessions')
  const views = sum('views')
  const totals = { visitors, sessions, views, bounceRate: 0.412, avgEngagedSeconds: 96, viewsPerSession: views / sessions, returningShare: consent ? 0.27 : null }
  // The comparison days: a little quieter, the same weekly rhythm.
  const previousDays = compare === 'none' ? [] : prevDates.map((date, i) => {
    const wd = new Date(`${date}T00:00:00Z`).getUTCDay()
    const weekend = wd === 0 || wd === 6 ? 0.58 : 1
    const visitors = r((330 + 60 * wob(i, 31) + i * 1.6) * weekend)
    const sessions = r(visitors * (1.17 + 0.05 * wob(i, 37)))
    return { date, visitors, sessions, views: r(sessions * (2.35 + 0.3 * wob(i, 41))) }
  })
  const previousTotals = { visitors: r(visitors * 0.91), sessions: r(sessions * 0.89), views: r(views * 0.95), bounceRate: 0.437, avgEngagedSeconds: 89, viewsPerSession: (views * 0.95) / (sessions * 0.89), ...(consent ? { returningShare: 0.25 } : {}) }

  // Page views by weekday (Monday first) and hour: office hours in Turkey and Europe, a smaller evening hump.
  const hours = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => {
    const office = Math.exp(-((h - 11) ** 2) / 12) + 0.8 * Math.exp(-((h - 15) ** 2) / 8)
    const evening = 0.35 * Math.exp(-((h - 21) ** 2) / 6)
    const night = h < 6 ? 0.04 : 0
    const weekend = d >= 5 ? 0.45 : 1
    return r((office * weekend + evening + night) * 160 * (0.9 + 0.2 * wob(d * 24 + h, 11)))
  }))

  const pages = PAGES.map(([key, title, w, avg, scroll, read, copies, rage, errors], i) => {
    const v = r(views * w)
    return { key, title, views: v, visitors: r(v * 0.71), entries: r(v * (key === '/' ? 0.62 : 0.38)), exits: r(v * (key === '/contact/' ? 0.55 : 0.34)), avgEngagedSeconds: avg, avgScroll: scroll, readRate: read, copies: r(copies * days / 28), rageClicks: rage, errors: errors + (i === 3 ? 1 : 0) }
  })

  const sources: TrafficSourceRow[] = SOURCES.map(([key, channel, w, bounce, avg, conv, prevFactor, landing, referring]) => {
    const s = r(sessions * w)
    return {
      key, channel, sessions: s, visitors: r(s * 0.86), views: r(s * (2.1 + avg / 120)), bounceRate: bounce, avgEngagedSeconds: avg, conversions: r(s * conv),
      ...(prevFactor > 0 ? { previousSessions: r(s * prevFactor) } : {}),
      landingPages: landing.map(([k, f]) => ({ key: k, sessions: r(s * f) })),
      referringPages: referring.map(([k, f]) => ({ key: k, sessions: r(s * f) })),
    }
  })
  const channelSum = (c: TrafficChannel, k: 'sessions' | 'visitors' | 'views' | 'conversions') => sources.filter((x) => x.channel === c).reduce((a, x) => a + x[k], 0)
  const known = sources.reduce((a, x) => a + x.sessions, 0)
  const direct = Math.max(0, sessions - known)
  const channels = (['direct', 'search', 'ai', 'social', 'email', 'paid', 'campaign', 'referral'] as TrafficChannel[]).map((c) => c === 'direct'
    ? { key: c, sessions: direct, visitors: r(direct * 0.8), views: r(direct * 2.2), conversions: r(direct * 0.015) }
    : { key: c, sessions: channelSum(c, 'sessions'), visitors: channelSum(c, 'visitors'), views: channelSum(c, 'views'), conversions: channelSum(c, 'conversions') })

  const trendKeys = ['google.com', 'chatgpt.com', 'linkedin.com', 'bing.com', 'newsletter']
  const sourceDays = dayRows.map((d, i) => ({
    date: d.date,
    sessions: Object.fromEntries(trendKeys.map((k, j) => {
      const s = sources.find((x) => x.key === k)!
      const grow = k === 'chatgpt.com' ? 0.6 + (0.8 * i) / Math.max(1, days - 1) : 1
      const burst = k === 'newsletter' && i % 7 === 2 ? 3.2 : k === 'newsletter' ? 0.6 : 1
      return [k, r((s.sessions / days) * grow * burst * (d.sessions / (sessions / days)) * (0.85 + 0.3 * wob(i, 13 + j)))]
    })),
  }))

  const countries = COUNTRIES.map(([key, w]) => ({ key, visitors: r(visitors * w), sessions: r(sessions * w), views: r(views * w * (key === 'tr' ? 0.95 : 1.05)) }))
  const languages = ([['tr', 0.5], ['en', 0.29], ['de', 0.12], ['nl', 0.03], ['fr', 0.025], ['ru', 0.02], ['az', 0.015]] as const)
    .map(([key, w]) => ({ key, visitors: r(visitors * w), sessions: r(sessions * w), views: r(views * w) }))
  const languageDemand = [
    { key: 'tr', sessions: r(sessions * 0.5), available: true, servedIn: [{ key: 'tr', sessions: r(sessions * 0.49) }, { key: 'en', sessions: r(sessions * 0.01) }] },
    { key: 'en', sessions: r(sessions * 0.29), available: true, servedIn: [{ key: 'en', sessions: r(sessions * 0.29) }] },
    { key: 'de', sessions: r(sessions * 0.12), available: true, servedIn: [{ key: 'de', sessions: r(sessions * 0.1) }, { key: 'en', sessions: r(sessions * 0.02) }] },
    { key: 'nl', sessions: r(sessions * 0.03), available: false, servedIn: [{ key: 'en', sessions: r(sessions * 0.03) }] },
    { key: 'fr', sessions: r(sessions * 0.025), available: false, servedIn: [{ key: 'en', sessions: r(sessions * 0.025) }] },
    { key: 'ru', sessions: r(sessions * 0.02), available: false, servedIn: [{ key: 'en', sessions: r(sessions * 0.012) }, { key: 'tr', sessions: r(sessions * 0.008) }] },
    { key: 'az', sessions: r(sessions * 0.015), available: false, servedIn: [{ key: 'tr', sessions: r(sessions * 0.015) }] },
  ]
  const share = (w: number) => ({ visitors: r(visitors * w), sessions: r(sessions * w), views: r(views * w) })
  const devices = [{ key: 'desktop' as const, ...share(0.58) }, { key: 'phone' as const, ...share(0.38) }, { key: 'tablet' as const, ...share(0.035) }, { key: 'other' as const, ...share(0.005) }]
  const browsers = [{ key: 'Chrome', ...share(0.63) }, { key: 'Safari', ...share(0.17) }, { key: 'Edge', ...share(0.1) }, { key: 'Firefox', ...share(0.06) }, { key: 'Samsung Internet', ...share(0.03) }, { key: 'Other', ...share(0.01) }]
  const os = [{ key: 'Windows', ...share(0.46) }, { key: 'Android', ...share(0.24) }, { key: 'iOS', ...share(0.15) }, { key: 'macOS', ...share(0.09) }, { key: 'Linux', ...share(0.05) }, { key: 'Other', ...share(0.01) }]

  const goal = (key: string, rate: number, per = 1.15) => ({ key, sessions: r(sessions * rate), conversions: r(sessions * rate * per), rate })
  const goals = [goal('form', 0.012), goal('contact', 0.018, 1.05), goal('download', 0.031, 1.4), goal('outbound', 0.064, 1.3), goal('signup', 0.007, 1), goal('video-play', 0.022, 1.2), goal('video-complete', 0.006, 1), goal('chat-open', 0.015, 1), goal('chat-message', 0.009, 2.6), goal('datasheet-request', 0.004, 1)]

  const flow = [
    { key: '/pricing/', views: pages[3].views, from: [{ key: '(entrance)', views: r(pages[3].views * 0.34) }, { key: '/', views: r(pages[3].views * 0.28) }, { key: '/docs/modbus-gateway/', views: r(pages[3].views * 0.14) }, { key: '/docs/api/', views: r(pages[3].views * 0.09) }], to: [{ key: '(exit)', views: r(pages[3].views * 0.38) }, { key: '/contact/', views: r(pages[3].views * 0.24) }, { key: '/docs/modbus-gateway/', views: r(pages[3].views * 0.12) }, { key: '/partners/', views: r(pages[3].views * 0.05) }] },
    { key: '/', views: pages[0].views, from: [{ key: '(entrance)', views: r(pages[0].views * 0.62) }, { key: '/blog/lorawan-vs-nb-iot/', views: r(pages[0].views * 0.08) }, { key: '/pricing/', views: r(pages[0].views * 0.06) }], to: [{ key: '/pricing/', views: r(pages[0].views * 0.21) }, { key: '(exit)', views: r(pages[0].views * 0.33) }, { key: '/docs/modbus-gateway/', views: r(pages[0].views * 0.13) }, { key: '/blog/scada-in-the-browser/', views: r(pages[0].views * 0.07) }] },
    { key: '/docs/modbus-gateway/', views: pages[1].views, from: [{ key: '(entrance)', views: r(pages[1].views * 0.58) }, { key: '/', views: r(pages[1].views * 0.17) }, { key: '/docs/api/', views: r(pages[1].views * 0.06) }], to: [{ key: '(exit)', views: r(pages[1].views * 0.41) }, { key: '/docs/api/', views: r(pages[1].views * 0.16) }, { key: '/pricing/', views: r(pages[1].views * 0.1) }] },
  ]
  const content = [
    { group: 'type' as const, key: 'doc', label: 'Docs', views: r(views * 0.27), visitors: r(visitors * 0.3), avgEngagedSeconds: 148, readRate: 0.41, previousViews: r(views * 0.24) },
    { group: 'type' as const, key: 'post', label: 'Posts', views: r(views * 0.22), visitors: r(visitors * 0.26), avgEngagedSeconds: 176, readRate: 0.46, previousViews: r(views * 0.23) },
    { group: 'type' as const, key: 'page', label: 'Pages', views: r(views * 0.47), visitors: r(visitors * 0.58), avgEngagedSeconds: 58, readRate: 0.19, previousViews: r(views * 0.45) },
    { group: 'type' as const, key: 'event', label: 'Events', views: r(views * 0.012), visitors: r(visitors * 0.015), avgEngagedSeconds: 47, readRate: 0.27 },
    { group: 'category' as const, key: 'lpwan', label: 'LPWAN', views: r(views * 0.11), visitors: r(visitors * 0.12), avgEngagedSeconds: 181, readRate: 0.49, previousViews: r(views * 0.08) },
    { group: 'category' as const, key: 'scada', label: 'SCADA', views: r(views * 0.07), visitors: r(visitors * 0.08), avgEngagedSeconds: 166, readRate: 0.43, previousViews: r(views * 0.075) },
    { group: 'category' as const, key: 'edge', label: 'Edge computing', views: r(views * 0.02), visitors: r(visitors * 0.025), avgEngagedSeconds: 90, readRate: 0.2, previousViews: r(views * 0.04) },
    { group: 'author' as const, key: 'deniz', label: 'Deniz A.', views: r(views * 0.12), visitors: r(visitors * 0.14), avgEngagedSeconds: 184, readRate: 0.5, previousViews: r(views * 0.1) },
    { group: 'author' as const, key: 'jonas', label: 'Jonas B.', views: r(views * 0.08), visitors: r(visitors * 0.09), avgEngagedSeconds: 160, readRate: 0.4, previousViews: r(views * 0.09) },
    { group: 'language' as const, key: 'tr', label: 'Turkish', views: r(views * 0.5), visitors: r(visitors * 0.5), avgEngagedSeconds: 92, readRate: 0.3, previousViews: r(views * 0.47) },
    { group: 'language' as const, key: 'en', label: 'English', views: r(views * 0.36), visitors: r(visitors * 0.35), avgEngagedSeconds: 104, readRate: 0.33, previousViews: r(views * 0.35) },
    { group: 'language' as const, key: 'de', label: 'German', views: r(views * 0.14), visitors: r(visitors * 0.15), avgEngagedSeconds: 88, readRate: 0.29, previousViews: r(views * 0.13) },
  ]
  const decay = [
    { key: '/blog/edge-gateways-2023/', title: 'Edge gateways in 2023', views: pages[11].views, earlierViews: r(pages[11].views / 0.42), change: 0.58 },
    { key: '/careers/', title: 'Careers', views: pages[9].views, earlierViews: r(pages[9].views / 0.7), change: 0.3 },
    { key: '/blog/opc-ua-basics/', title: 'OPC UA basics', views: r(views * 0.006), earlierViews: r(views * 0.006 / 0.76), change: 0.24 },
  ]
  const forms = [
    { key: 'contact', starts: r(sessions * 0.03), submits: r(sessions * 0.012), abandonRate: 0.6, leftAt: [{ key: 'phone', sessions: r(sessions * 0.008) }, { key: 'company', sessions: r(sessions * 0.006) }, { key: 'message', sessions: r(sessions * 0.004) }] },
    { key: 'quote', starts: r(sessions * 0.011), submits: r(sessions * 0.004), abandonRate: 0.64, leftAt: [{ key: 'device-count', sessions: r(sessions * 0.004) }, { key: 'tax-id', sessions: r(sessions * 0.002) }] },
    { key: 'newsletter', starts: r(sessions * 0.009), submits: r(sessions * 0.007), abandonRate: 0.22, leftAt: [{ key: 'email', sessions: r(sessions * 0.002) }] },
  ]
  const bot = (key: string, operator: string, kind: TrafficCrawlerKind, hits: number, pagesN: number) => ({ key, operator, kind, hits: r(hits * days / 28), pages: pagesN })
  const crawlers = {
    bots: [bot('googlebot', 'Google', 'search', 9400, 412), bot('gptbot', 'OpenAI', 'ai', 6100, 388), bot('bingbot', 'Microsoft', 'search', 4300, 351), bot('claudebot', 'Anthropic', 'ai', 3200, 296), bot('perplexitybot', 'Perplexity', 'ai', 1900, 174), bot('oai-searchbot', 'OpenAI', 'ai', 1200, 140), bot('chatgpt-user', 'OpenAI', 'fetch', 640, 96), bot('claude-user', 'Anthropic', 'fetch', 310, 58), bot('perplexity-user', 'Perplexity', 'fetch', 230, 47), bot('yandexbot', 'Yandex', 'search', 800, 120), bot('ahrefsbot', 'Ahrefs', 'other', 2600, 401), bot('semrushbot', 'Semrush', 'other', 1300, 233)],
    pages: [
      { key: '/docs/api/', hits: r(2100 * days / 28), bots: [{ key: 'gptbot', hits: r(700 * days / 28) }, { key: 'googlebot', hits: r(520 * days / 28) }, { key: 'claudebot', hits: r(410 * days / 28) }] },
      { key: '/docs/modbus-gateway/', hits: r(1800 * days / 28), bots: [{ key: 'googlebot', hits: r(610 * days / 28) }, { key: 'gptbot', hits: r(500 * days / 28) }, { key: 'perplexitybot', hits: r(240 * days / 28) }] },
      { key: '/pricing/', hits: r(1250 * days / 28), bots: [{ key: 'googlebot', hits: r(400 * days / 28) }, { key: 'bingbot', hits: r(300 * days / 28) }, { key: 'claudebot', hits: r(190 * days / 28) }] },
      { key: '/blog/lorawan-vs-nb-iot/', hits: r(990 * days / 28), bots: [{ key: 'perplexitybot', hits: r(300 * days / 28) }, { key: 'gptbot', hits: r(280 * days / 28) }] },
      { key: '/sitemap.xml', hits: r(760 * days / 28), bots: [{ key: 'googlebot', hits: r(420 * days / 28) }, { key: 'bingbot', hits: r(300 * days / 28) }] },
    ],
    days: dates.map((date, i) => ({ date, ai: r((390 + 120 * wob(i, 17)) * (0.75 + (0.5 * i) / Math.max(1, days - 1))), fetch: r((30 + 12 * wob(i, 29)) * (0.6 + (0.8 * i) / Math.max(1, days - 1))), search: r(520 + 90 * wob(i, 19)), other: r(140 + 60 * wob(i, 23)) })),
  }
  // Content gaps: AI and search crawler hits per path over 28 days (scaled to the range), read against the page views.
  // A few pages people rarely open (old API docs, a glossary entry, a register map) and machine files and a missing page
  // that the rule leaves out.
  const quiet = [
    { key: '/docs/api/v1-deprecated/', title: 'REST API v1 (deprecated)', views: r(12 * days / 28) },
    { key: '/glossary/rs-485/', title: 'RS-485', views: r(31 * days / 28) },
    { key: '/docs/modbus-gateway/register-map/', title: 'Modbus register map', views: r(22 * days / 28) },
    { key: '/blog/opc-ua-basics/', title: 'OPC UA basics', views: decay[2].views },
  ]
  const CRAWLS: ReadonlyArray<readonly [path: string, ai: number, search: number]> = [
    ['/', 420, 1900], ['/docs/modbus-gateway/', 740, 610], ['/blog/lorawan-vs-nb-iot/', 580, 260], ['/pricing/', 190, 700], ['/docs/api/', 1110, 520],
    ['/blog/scada-in-the-browser/', 230, 180], ['/docs/sdk/', 260, 140], ['/contact/', 9, 90], ['/partners/', 40, 60], ['/careers/', 0, 75],
    ['/events/spring-fair/', 2, 40], ['/blog/edge-gateways-2023/', 310, 55], ['/docs/api/v1-deprecated/', 640, 35], ['/glossary/rs-485/?ref=nav', 410, 70],
    ['/docs/modbus-gateway/register-map', 380, 25], ['/blog/opc-ua-basics/', 1950, 120], ['/llms.txt', 520, 0], ['/datasheets/gw-200.pdf', 300, 80],
    ['/docs/modbus-gateway-old/', 220, 40],
  ]
  const gaps = contentGaps({
    pages: [...pages, ...quiet],
    crawls: CRAWLS.flatMap(([key, ai, search]) => [{ key, kind: 'ai' as TrafficCrawlerKind, hits: r(ai * days / 28) }, { key, kind: 'search' as TrafficCrawlerKind, hits: r(search * days / 28) }]),
    notFound: ['/docs/modbus-gateway-old/'],
  })
  const vital = (p75: number, good: number, ni: number) => ({ p75, good, needsImprovement: ni, poor: Math.max(0, Math.round((1 - good - ni) * 100) / 100) })
  const vitals = {
    samples: r(views * 0.38),
    site: {
      phone: { lcp: vital(2900, 0.68, 0.22), inp: vital(240, 0.71, 0.21), cls: vital(0.06, 0.88, 0.08), fcp: vital(1900, 0.7, 0.21), ttfb: vital(720, 0.8, 0.15) },
      desktop: { lcp: vital(1700, 0.88, 0.09), inp: vital(110, 0.92, 0.06), cls: vital(0.03, 0.94, 0.04), fcp: vital(1100, 0.9, 0.08), ttfb: vital(410, 0.91, 0.07) },
    },
    pages: [
      { key: '/', samples: r(pages[0].views * 0.4), metrics: { lcp: vital(2400, 0.78, 0.15), inp: vital(150, 0.85, 0.11), cls: vital(0.04, 0.92, 0.06), fcp: vital(1400, 0.82, 0.13), ttfb: vital(520, 0.86, 0.1) } },
      { key: '/pricing/', samples: r(pages[3].views * 0.4), metrics: { lcp: vital(3300, 0.58, 0.27), inp: vital(310, 0.6, 0.28), cls: vital(0.14, 0.7, 0.2), fcp: vital(1900, 0.66, 0.24), ttfb: vital(640, 0.82, 0.13) } },
      { key: '/docs/modbus-gateway/', samples: r(pages[1].views * 0.4), metrics: { lcp: vital(2100, 0.81, 0.13), inp: vital(120, 0.9, 0.08), cls: vital(0.02, 0.96, 0.03) } },
      { key: '/docs/api/', samples: r(pages[4].views * 0.4), metrics: { lcp: vital(4600, 0.38, 0.32), inp: vital(560, 0.41, 0.33), cls: vital(0.05, 0.9, 0.07), ttfb: vital(1900, 0.4, 0.35) } },
    ],
  }
  const errors = [
    { key: "TypeError: Cannot read properties of undefined (reading 'price')", count: r(31 * days / 28), pages: [{ key: '/pricing/', count: r(29 * days / 28) }, { key: '/', count: r(2 * days / 28) }] },
    { key: 'ResizeObserver loop completed with undelivered notifications.', count: r(12 * days / 28), pages: [{ key: '/docs/api/', count: r(12 * days / 28) }] },
  ]
  // The spike came mostly from one AI answer linking the gateway docs (the drivers are signed counts against the
  // same weekdays, so they need not add up to the rise).
  const spikeDay = dayRows[Math.max(0, days - 3)].sessions
  const spikeUp = r(spikeDay * 1.6) - spikeDay
  const alerts = [
    {
      date: dates[Math.max(0, days - 3)], kind: 'spike' as const, value: r(spikeDay * 1.6), expected: spikeDay, subject: '', notified: true, blocker: '',
      drivers: [
        { dim: 'channel' as const, key: 'ai', delta: r(spikeUp * 0.62) },
        { dim: 'source' as const, key: 'chatgpt.com', delta: r(spikeUp * 0.55) },
        { dim: 'landing' as const, key: '/docs/modbus-gateway/', delta: r(spikeUp * 0.48) },
      ],
    },
    { date: dates[Math.max(0, days - 11)], kind: 'notfound' as const, value: 46, expected: 12, subject: '', notified: true, drivers: [], blocker: '' },
    { date: dates[Math.max(0, days - 6)], kind: 'goal' as const, value: 9, expected: 0, subject: 'download', notified: true, drivers: [], blocker: '' },
  ]
  const live = opts.live === false ? undefined : {
    at: '2026-11-30T17:44:30Z', windowMinutes: 5, visitors: 14,
    pages: [{ key: '/docs/modbus-gateway/', visitors: 4 }, { key: '/pricing/', visitors: 3 }, { key: '/', visitors: 3 }, { key: '/blog/lorawan-vs-nb-iot/', visitors: 2 }, { key: '/contact/', visitors: 1 }, { key: '/docs/api/', visitors: 1 }],
    countries: [{ key: 'tr', visitors: 7 }, { key: 'de', visitors: 3 }, { key: 'us', visitors: 2 }, { key: 'nl', visitors: 1 }, { key: '', visitors: 1 }],
    sources: [{ key: 'google.com', channel: 'search' as const, visitors: 5 }, { key: '(direct)', channel: 'direct' as const, visitors: 4 }, { key: 'chatgpt.com', channel: 'ai' as const, visitors: 2 }, { key: 'linkedin.com', channel: 'social' as const, visitors: 2 }, { key: 'github.com', channel: 'referral' as const, visitors: 1 }],
    visits: DEMO_VISITS,
  }

  const campaigns = [
    { source: 'newsletter', medium: 'email', campaign: 'november-digest', sessions: r(sessions * 0.02), visitors: r(sessions * 0.017), conversions: r(sessions * 0.0007) },
    { source: 'googleads', medium: 'cpc', campaign: 'modbus-gateway', sessions: r(sessions * 0.016), visitors: r(sessions * 0.014), conversions: r(sessions * 0.0005) },
    { source: 'spring-fair', medium: 'qr', campaign: 'booth-b12', sessions: r(sessions * 0.008), visitors: r(sessions * 0.007), conversions: r(sessions * 0.0002) },
    { source: 'partner-integrator', medium: '', campaign: '', sessions: r(sessions * 0.004), visitors: r(sessions * 0.004), conversions: r(sessions * 0.0002) },
  ]
  // "Why it changed", by the rule the hosts apply: the sessions of each channel, source, landing page, campaign, country
  // and device in the range and in the comparison period (direct is what the sources do not explain).
  const prevKnown = sources.reduce((a, x) => a + (x.previousSessions ?? 0), 0)
  const prevOf = (table: Readonly<Record<string, number>>, key: string, v: number) => r(v * (table[key] ?? PREV_FACTOR))
  const campaignKey = (c: { source: string; medium: string; campaign: string }) => `${c.source}|${c.medium}|${c.campaign}`
  const side = (prev: boolean): Record<'channel' | 'source' | 'landing' | 'campaign' | 'country' | 'device', DriverInputRow[]> => ({
    channel: channels.map((c) => ({
      key: c.key,
      sessions: !prev ? c.sessions : c.key === 'direct' ? Math.max(0, previousTotals.sessions - prevKnown) : sources.filter((x) => x.channel === c.key).reduce((a, x) => a + (x.previousSessions ?? 0), 0),
    })),
    source: sources.map((x) => ({ key: x.key, channel: x.channel, sessions: prev ? x.previousSessions ?? 0 : x.sessions })),
    landing: pages.map((p) => ({ key: p.key, label: p.title, sessions: prev ? prevOf(PREV_LANDING, p.key, p.entries) : p.entries })),
    campaign: campaigns.map((c) => ({ key: campaignKey(c), sessions: prev ? prevOf(PREV_CAMPAIGN, c.campaign, c.sessions) : c.sessions })),
    country: countries.map((c) => ({ key: c.key, sessions: prev ? prevOf(PREV_COUNTRY, c.key, c.sessions) : c.sessions })),
    device: devices.map((d) => ({ key: d.key, sessions: prev ? prevOf(PREV_DEVICE, d.key, d.sessions) : d.sessions })),
  })
  const change = compare === 'none' ? null : changeDrivers({ days, current: { total: sessions, rows: side(false) }, previous: { total: previousTotals.sessions, rows: side(true) } })

  const report: SiteTrafficReport = {
    ...base,
    live, totals, previousTotals, change, previousDays, days: dayRows, hours, pages,
    notFound: [
      { key: '/docs/modbus-gateway-old/', views: 41, referrer: 'stackoverflow.com' },
      { key: '/pricing/enterprise/', views: 22, referrer: '' },
      { key: '/blog/lorawan-vs-nbiot/', views: 17, referrer: 'automation-weekly.example' },
      { key: '/wp-login.php', views: 9, referrer: '' },
    ],
    channels, sources, sourceDays,
    campaigns,
    countries, languages, devices, browsers, os, goals, flow, content, decay, forms, crawlers, contentGaps: gaps, languageDemand, errors, vitals, alerts,
    // The range's last day is still running (`today: false` for a finished range): 62 % of a usual day is counted by now.
    today: opts.today === false ? null : (() => {
      const last = dayRows[dayRows.length - 1]
      return { date: last.date, share: 0.62, visitors: r(last.visitors / 0.62), sessions: r(last.sessions / 0.62), views: r(last.views / 0.62) }
    })(),
  }
  if (compare !== 'none') return report
  // No comparison: no previous numbers anywhere.
  return {
    ...report,
    previousTotals: {},
    change: null,
    sources: report.sources.map(({ previousSessions: _p, ...s }) => s),
    content: report.content.map(({ previousViews: _v, ...c }) => c),
  }
}
