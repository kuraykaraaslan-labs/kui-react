import type { VitalFormFactor } from '../types'
import { insightsDelta } from '../insights/combineInsights'
import { insightsFormat, type InsightsFormat } from '../insights/format'
import { fillInsights } from '../insights/messages'
import { VITAL_FORM_FACTORS, hasVitals } from '../insights/vitals'
import type {
  SiteTrafficReport, TrafficChange, TrafficChannel, TrafficCheck, TrafficCheckProblem, TrafficCheckState, TrafficCompare, TrafficContentGapRow, TrafficContentGaps, TrafficContentGroup, TrafficContentRow,
  TrafficCrawlerKind, TrafficCrawlers, TrafficDay, TrafficDevice, TrafficDriver, TrafficDriverDim, TrafficFlowRow, TrafficShareRow, TrafficSourceDay,
  TrafficSourceRow, TrafficToday, TrafficVisit, TrafficVitals,
} from './types'
import type { SiteTrafficMessages } from './messages'

/**
 * Pure rules of the site traffic view. The WordPress port (kui-wordpress-saas plugin/kui-insights, the "Site" tab)
 * mirrors them, so both sides show the same numbers and colours:
 *
 * - Changes compare with the previous period (`insightsDelta`): none when the previous value is missing or 0; the
 *   bounce rate is lower-is-better.
 * - Shares are fractions of the list's own total of the chosen measure.
 * - Channels keep a fixed order and colour (`TRAFFIC_CHANNELS`, `CHANNEL_COLOR`); direct is the neutral grey.
 * - The top-sources trend draws at most five sources, ordered by their sessions over the range, in `--chart-1..5`.
 * - The weekday × hour grid is always 7 × 24 (missing cells are 0) and is shaded in five classes of the busiest hour.
 * - Content gaps compare AI hits (crawlers and fetches for a person, `AI_CRAWLER_KINDS`) with page views per path
 *   (`contentGaps`, `CONTENT_GAP_RULES`).
 * - "Why it changed" splits the change of sessions by channel, source, landing page, campaign, country and device
 *   (`changeDrivers`, `CHANGE_RULES`) and groups the rows for the card (`changeGroups`).
 * - The comparison line pairs each day with the comparison day at the same index (`comparisonPoints`); comparison
 *   days before counting began are gaps, not zeros. It is drawn dashed in the neutral grey (`COMPARISON_COLOR`).
 * - The counting self-test's state follows from its problems (`trafficCheckState`, `CHECK_ERRORS`, `CHECK_WARNINGS`,
 *   `CHECK_UNKNOWN`): error before warning before unknown before ok.
 */

export const TRAFFIC_CHANNELS: readonly TrafficChannel[] = ['direct', 'search', 'ai', 'social', 'email', 'paid', 'campaign', 'referral']

/**
 * Each channel's fixed colour: direct the neutral grey (no source to name), the others `--chart-1..7` in this order,
 * a set validated for colour-blind separation on adjacent pairs (stacked bar, legend order) in light and dark.
 * Identity follows the channel, never its rank.
 */
export const CHANNEL_COLOR: Record<TrafficChannel, string> = {
  direct: 'var(--text-secondary)',
  search: 'var(--chart-1)',
  ai: 'var(--chart-2)',
  social: 'var(--chart-3)',
  email: 'var(--chart-4)',
  paid: 'var(--chart-5)',
  campaign: 'var(--chart-6)',
  referral: 'var(--chart-7)',
}

/**
 * Crawler kinds share their channel's colour (AI orange, search blue); fetches for a person get their own colour;
 * other crawlers are grey.
 */
export const CRAWLER_COLOR: Record<TrafficCrawlerKind, string> = { ai: 'var(--chart-2)', fetch: 'var(--chart-6)', search: 'var(--chart-1)', other: 'var(--text-secondary)' }
export const CRAWLER_KINDS: readonly TrafficCrawlerKind[] = ['ai', 'fetch', 'search', 'other']
/** The kinds content gaps count as AI hits: AI crawlers and AI assistants that fetched a page for a person. */
export const AI_CRAWLER_KINDS: readonly TrafficCrawlerKind[] = ['ai', 'fetch']

/** The top-sources trend's colours, by the source's rank in the range (not per day). */
export const SOURCE_TREND_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'] as const

/** The single-series colour (one measure of the site). */
export const TRAFFIC_SERIES_COLOR = 'var(--chart-1)'

/** The comparison period's line: the neutral grey, dashed (identity never by colour alone). */
export const COMPARISON_COLOR = 'var(--text-secondary)'

/** The comparison modes, in the order the picker offers them. */
export const TRAFFIC_COMPARE_MODES: readonly TrafficCompare[] = ['previous', 'weekday', 'year', 'none']

/** The ranges the period picker offers by default (days ending today). */
export const TRAFFIC_PERIOD_DAYS: readonly number[] = [1, 7, 28, 90, 365]

/** The longest custom range, in days. */
export const TRAFFIC_MAX_DAYS = 366

export type ComparisonPoint = { date: string; prevDate: string; value: number | null }

/**
 * The comparison line of one metric: day i of the range against day i of the comparison range. `value` is null where
 * the comparison range has no day i, and for its first ⌊n × (1 − coverage)⌉ days (`previousCoverage`: those came
 * before counting began, so they are a gap rather than a drop to zero).
 */
export function comparisonPoints(days: TrafficDay[], previousDays: TrafficDay[], metric: 'visitors' | 'sessions' | 'views', coverage = 1): ComparisonPoint[] {
  const before = Math.max(0, Math.min(previousDays.length, Math.round(previousDays.length * (1 - Math.min(1, Math.max(0, num(coverage)))))))
  return days.map((d, i) => {
    const p = previousDays[i]
    return { date: d.date, prevDate: p?.date ?? '', value: p && i >= before ? num(p[metric]) : null }
  })
}

/** Today's dashed estimate: where it leaves the solid line (the last full day, null in a one-day range) and where it ends. */
export type TodayProjection = { from: { date: string; value: number } | null; date: string; value: number; soFar: number }

/**
 * Today's projection for the chart, or null when the report has no estimate or its days do not end on the estimate's
 * day. The solid line then stops at `from`; the dashed one runs from there to the estimate (never below the count so far).
 */
export function todayProjection(days: TrafficDay[], today: TrafficToday | null | undefined, metric: 'visitors' | 'sessions' | 'views'): TodayProjection | null {
  const last = days[days.length - 1]
  if (!today || !last || last.date !== today.date) return null
  const soFar = num(last[metric])
  const prev = days.length > 1 ? days[days.length - 2] : null
  return { from: prev ? { date: prev.date, value: num(prev[metric]) } : null, date: today.date, value: Math.max(soFar, num(today[metric])), soFar }
}

/** The day counting began as far as the comparison range shows it: its first day with a value, else the range's start. */
export function coverageStart(r: Pick<SiteTrafficReport, 'previousDays' | 'range'>): string {
  const first = (r.previousDays ?? []).find((d) => num(d.visitors) > 0 || num(d.sessions) > 0 || num(d.views) > 0)
  return first?.date ?? r.range.start
}

/** Whether the report carries changes at all: a comparison is chosen and its whole range was counted. */
export function hasComparison(r: Pick<SiteTrafficReport, 'compare' | 'previousCoverage'>): boolean {
  return (r.compare ?? 'previous') !== 'none' && num(r.previousCoverage ?? 1) >= 1
}

export const trafficDelta = insightsDelta

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

/** The share of `part` in `total` (0 without a total). */
export const shareOf = (part: number, total: number): number => (total > 0 ? num(part) / total : 0)

export type ShareMeasure = 'visitors' | 'sessions' | 'views'
export type WithShare<T> = T & { share: number }

/** Rows with their share of the list's total of `measure`, largest first (ties keep their order). */
export function withShares<T extends Partial<Record<ShareMeasure, number>>>(rows: T[], measure: ShareMeasure): WithShare<T>[] {
  const total = rows.reduce((s, r) => s + num(r[measure]), 0)
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => num(b.r[measure]) - num(a.r[measure]) || a.i - b.i)
    .map(({ r }) => ({ ...r, share: shareOf(num(r[measure]), total) }))
}

export type ChannelShare = { key: TrafficChannel; sessions: number; visitors: number; views: number; conversions: number; share: number; color: string }

/** Every channel with sessions, in the fixed channel order, with its share of the sessions and its colour. */
export function channelShares(report: Pick<SiteTrafficReport, 'channels'>): ChannelShare[] {
  const rows = report.channels ?? []
  const total = rows.reduce((s, r) => s + num(r.sessions), 0)
  return TRAFFIC_CHANNELS.flatMap((key) => {
    const r = rows.filter((x) => x.key === key)
    if (!r.length) return []
    const sum = (k: 'sessions' | 'visitors' | 'views' | 'conversions') => r.reduce((s, x) => s + num(x[k]), 0)
    const sessions = sum('sessions')
    return sessions > 0 || sum('views') > 0 ? [{ key, sessions, visitors: sum('visitors'), views: sum('views'), conversions: sum('conversions'), share: shareOf(sessions, total), color: CHANNEL_COLOR[key] }] : []
  })
}

/** The sources sorted by sessions (then visitors, then host), with the change of sessions against the previous period. */
export function sortedSources(sources: TrafficSourceRow[]): Array<TrafficSourceRow & { delta: ReturnType<typeof insightsDelta> }> {
  return [...sources]
    .sort((a, b) => num(b.sessions) - num(a.sessions) || num(b.visitors) - num(a.visitors) || a.key.localeCompare(b.key))
    .map((s) => ({ ...s, delta: insightsDelta(num(s.sessions), s.previousSessions) }))
}

export type SourceTrend = { keys: string[]; colors: Record<string, string>; days: Array<{ date: string; values: Record<string, number> }> }

/** The top sources of the daily trend (at most `limit`), ordered by their total sessions, each with its colour. */
export function sourceTrend(sourceDays: TrafficSourceDay[], limit = 5): SourceTrend {
  const totals = new Map<string, number>()
  for (const d of sourceDays) for (const [k, v] of Object.entries(d.sessions ?? {})) totals.set(k, (totals.get(k) ?? 0) + num(v))
  const keys = [...totals.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Math.min(limit, SOURCE_TREND_COLORS.length)).map(([k]) => k)
  const colors = Object.fromEntries(keys.map((k, i) => [k, SOURCE_TREND_COLORS[i]]))
  const days = [...sourceDays]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ date: d.date, values: Object.fromEntries(keys.map((k) => [k, num(d.sessions?.[k])])) }))
  return { keys, colors, days }
}

export type FlowStep = { key: string; views: number; share: number }
export type PageFlow = { key: string; views: number; from: FlowStep[]; to: FlowStep[] }

/** The flow of one page (from → page → to), each side sorted by views with its share of that side; null when not listed. */
export function pageFlow(flow: TrafficFlowRow[], key: string | null | undefined): PageFlow | null {
  const row = flow.find((f) => f.key === key)
  if (!row) return null
  const side = (list: Array<{ key: string; views: number }>) => {
    const total = list.reduce((s, x) => s + num(x.views), 0)
    return [...list].sort((a, b) => num(b.views) - num(a.views) || a.key.localeCompare(b.key)).map((x) => ({ key: x.key, views: num(x.views), share: shareOf(x.views, total) }))
  }
  return { key: row.key, views: num(row.views), from: side(row.from ?? []), to: side(row.to ?? []) }
}

export const HEAT_STEPS = 5

export type HeatGrid = {
  /** 7 rows (Monday first) of 24 hours. */
  values: number[][]
  max: number
  total: number
  /** The class of each cell: 0 for no views, 1..HEAT_STEPS by the cell's share of the busiest hour (linear). */
  levels: number[][]
}

/** The weekday × hour grid, padded or cut to 7 × 24, with each cell's shade class. */
export function heatGrid(hours: number[][], steps = HEAT_STEPS): HeatGrid {
  const values = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => Math.max(0, num(hours?.[d]?.[h]))))
  let max = 0
  let total = 0
  for (const row of values) for (const v of row) { total += v; if (v > max) max = v }
  const levels = values.map((row) => row.map((v) => heatLevel(v, max, steps)))
  return { values, max, total, levels }
}

/** A cell's class: 0 for 0, else ceil(v / max × steps), at least 1. */
export function heatLevel(v: number, max: number, steps = HEAT_STEPS): number {
  if (!(v > 0) || !(max > 0)) return 0
  return Math.max(1, Math.min(steps, Math.ceil((v / max) * steps - 1e-9)))
}

/** The content rows of one group, by views, with the change against `previousViews`. */
export function contentRows(rows: TrafficContentRow[], group: TrafficContentGroup) {
  return rows
    .filter((r) => r.group === group)
    .sort((a, b) => num(b.views) - num(a.views) || a.key.localeCompare(b.key))
    .map((r) => ({ ...r, delta: insightsDelta(num(r.views), r.previousViews) }))
}

/** The content groups that have rows, in the contract's order. */
export function contentGroups(rows: TrafficContentRow[]): TrafficContentGroup[] {
  const order: TrafficContentGroup[] = ['type', 'category', 'tag', 'author', 'language']
  return order.filter((g) => rows.some((r) => r.group === g))
}

/** Hits per crawler kind over the range, and the total. */
export function crawlerTotals(c: Pick<TrafficCrawlers, 'bots'>): Record<TrafficCrawlerKind, number> & { total: number } {
  const out = { ai: 0, fetch: 0, search: 0, other: 0, total: 0 }
  for (const b of c.bots ?? []) { out[b.kind] += num(b.hits); out.total += num(b.hits) }
  return out
}

/**
 * The content-gap thresholds (`contentGaps`). "AI reads, people don't": at least `aiOnlyMinHits` AI hits (the kinds in
 * `AI_CRAWLER_KINDS`) and page views × `aiOnlyRatio` ≤ AI hits. "People read, AI doesn't": at least `humanOnlyMinViews` page views and AI hits ×
 * `humanOnlyRatio` ≤ views. Each list keeps `limit` rows.
 */
export const CONTENT_GAP_RULES = { aiOnlyMinHits: 5, aiOnlyRatio: 10, humanOnlyMinViews: 20, humanOnlyRatio: 50, limit: 25 } as const

/** A path as content gaps match it: no query string or fragment, no trailing slash ("/docs/?x=1" → "/docs"; "/" stays). */
export function gapPath(path: string): string {
  const p = path.trim().replace(/[?#][\s\S]*$/, '').replace(/\/+$/, '')
  return p === '' ? '/' : p
}

/** Files crawlers read that are not content for people: robots.txt, llms.txt, sitemaps, feeds, documents and data. */
export function isMachinePath(path: string): boolean {
  const p = gapPath(path).toLowerCase()
  return /\.(txt|xml|xsl|rss|atom|json|pdf|csv|zip|gz)$/.test(p) || /(^|\/)(feed|wp-sitemap[^/]*)(\/|$)/.test(p)
}

export type ContentGapInput = {
  /** Page views per path over the range (the report's `pages`, or every page the host knows). */
  pages: Array<{ key: string; title?: string; views: number }>
  /** Crawler hits per path, any number of rows per path (one per bot, say), with the bot's kind. */
  crawls: Array<{ key: string; kind: TrafficCrawlerKind; hits: number }>
  /** Missing pages (404): never a gap, whatever crawlers asked for. */
  notFound?: string[]
}

/**
 * The content gaps of a range (the rule the hosts apply; see `TrafficContentGapsSchema`). Paths are matched by
 * `gapPath`; machine files (`isMachinePath`) and missing pages are left out. Each row keeps the page's own path and
 * title when visitors opened it, else the crawled path. aiOnly: most AI hits first (then fewer views, then path);
 * humanOnly: most views first (then fewer AI hits, then path).
 */
export function contentGaps(input: ContentGapInput, rules: typeof CONTENT_GAP_RULES = CONTENT_GAP_RULES): TrafficContentGaps {
  const by = new Map<string, TrafficContentGapRow>()
  const keyViews = new Map<string, number>()
  const nf = new Set((input.notFound ?? []).map(gapPath))
  const get = (key: string): TrafficContentGapRow | null => {
    const g = gapPath(key)
    if (!key.trim().startsWith('/') || isMachinePath(g) || nf.has(g)) return null
    let a = by.get(g)
    if (!a) { a = { key: key.trim(), title: '', aiHits: 0, searchHits: 0, views: 0 }; by.set(g, a) }
    return a
  }
  for (const p of input.pages) {
    const a = get(p.key)
    if (!a) continue
    const v = num(p.views)
    a.views += v
    const g = gapPath(p.key)
    if (v > (keyViews.get(g) ?? -1)) { a.key = p.key.trim(); a.title = p.title ?? ''; keyViews.set(g, v) }
  }
  for (const c of input.crawls) {
    const a = get(c.key)
    if (!a) continue
    if (AI_CRAWLER_KINDS.includes(c.kind)) a.aiHits += num(c.hits)
    else if (c.kind === 'search') a.searchHits += num(c.hits)
  }
  const rows = [...by.values()]
  const aiOnly = rows
    .filter((r) => r.aiHits >= rules.aiOnlyMinHits && r.views * rules.aiOnlyRatio <= r.aiHits)
    .sort((a, b) => b.aiHits - a.aiHits || a.views - b.views || a.key.localeCompare(b.key))
    .slice(0, rules.limit)
  const humanOnly = rows
    .filter((r) => r.views >= rules.humanOnlyMinViews && r.aiHits * rules.humanOnlyRatio <= r.views)
    .sort((a, b) => b.views - a.views || a.aiHits - b.aiHits || a.key.localeCompare(b.key))
    .slice(0, rules.limit)
  return { aiOnly, humanOnly }
}

/** The report's content gaps, two empty lists when the host sent none. */
export function reportContentGaps(r: Pick<SiteTrafficReport, 'contentGaps'> | { contentGaps?: Partial<TrafficContentGaps> }): TrafficContentGaps {
  const g = (r as { contentGaps?: Partial<TrafficContentGaps> }).contentGaps
  return { aiOnly: Array.isArray(g?.aiOnly) ? g.aiOnly : [], humanOnly: Array.isArray(g?.humanOnly) ? g.humanOnly : [] }
}

/** The dimensions "Why it changed" splits sessions by, in the order the drivers are grouped. */
export const DRIVER_DIMS: readonly TrafficDriverDim[] = ['channel', 'source', 'landing', 'campaign', 'country', 'device']

/** The devices a device driver may be (any other key is ignored). */
const DRIVER_DEVICES: readonly TrafficDevice[] = ['desktop', 'phone', 'tablet', 'other']

/** The dimensions offsets come from. */
const OFFSET_DIMS: readonly TrafficDriverDim[] = ['channel', 'source', 'landing']

/**
 * The thresholds of "Why it changed". The change is notable with at least `minDays` days, `minPrevious` sessions in the
 * comparison range, and a change of at least `minDelta` sessions and `minChange` (a fraction). A driver moved the same
 * way by at least max(`rowMin`, `rowShare` × |delta|), `perDim` per dimension; an offset the other way by at least
 * max(`rowMin`, `offsetShare` × |delta|), `offsets` in all.
 */
export const CHANGE_RULES = { minDays: 7, minPrevious: 50, minChange: 0.1, minDelta: 10, rowMin: 3, rowShare: 0.05, offsetShare: 0.1, perDim: 3, offsets: 3 } as const

export type ChangeRules = { [K in keyof typeof CHANGE_RULES]: number }

/** One row of a dimension on one side: its key and sessions; a landing page's title; a source's channel. */
export type DriverInputRow = { key: string; sessions: number; label?: string; channel?: TrafficChannel }

type DriverSide = { total: number; rows: Partial<Record<TrafficDriverDim, DriverInputRow[]>> }

/** What `changeDrivers` reads: the range's days and, for the range and its comparison, the sessions and the rows per dimension. */
export type ChangeInput = { days: number; current: DriverSide; previous: DriverSide }

/** Plain code-unit order (PHP strcmp), so both hosts break ties the same way. */
const byKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

/** The rows of one dimension on one side, summed by key ('' skipped for source and landing, devices only for device). */
function driverSide(dim: TrafficDriverDim, rows: DriverInputRow[] | undefined): Map<string, DriverInputRow> {
  const out = new Map<string, DriverInputRow>()
  for (const r of rows ?? []) {
    const key = String(r.key ?? '')
    if ((dim === 'source' || dim === 'landing') && key === '') continue
    if (dim === 'device' && !DRIVER_DEVICES.includes(key as TrafficDevice)) continue
    const had = out.get(key)
    out.set(key, {
      key,
      sessions: (had?.sessions ?? 0) + num(r.sessions),
      label: had?.label || r.label || '',
      channel: had?.channel ?? r.channel,
    })
  }
  return out
}

const sign = (v: number): number => (v > 0 ? 1 : v < 0 ? -1 : 0)

/**
 * The drivers and offsets of a change of `delta` sessions (rules in `CHANGE_RULES`). Per dimension: every key of
 * either side, `d` = current − previous; a driver moved the same way as `delta` by at least max(rowMin, rowShare ×
 * |delta|), the largest |d| first (then key), `perDim` kept; drivers stay grouped by dimension in `DRIVER_DIMS` order.
 * Offsets come from channels, sources and landing pages that moved the other way by at least max(rowMin, offsetShare ×
 * |delta|), the largest first (then dimension, then key), `offsets` kept. `contribution` = d / delta. A landing page's
 * label is its current title, else its previous one; a source keeps its channel.
 */
export function driverRows(input: ChangeInput, delta: number, rules: ChangeRules = CHANGE_RULES): { drivers: TrafficDriver[]; offsets: TrafficDriver[] } {
  const drivers: TrafficDriver[] = []
  const offsets: TrafficDriver[] = []
  const dir = sign(delta)
  if (!dir) return { drivers, offsets }
  const abs = Math.abs(delta)
  const rowMin = Math.max(rules.rowMin, rules.rowShare * abs)
  const offMin = Math.max(rules.rowMin, rules.offsetShare * abs)
  for (const dim of DRIVER_DIMS) {
    const cur = driverSide(dim, input.current.rows[dim])
    const prev = driverSide(dim, input.previous.rows[dim])
    const rows: TrafficDriver[] = []
    for (const key of new Set([...cur.keys(), ...prev.keys()])) {
      const c = cur.get(key)
      const p = prev.get(key)
      const current = c?.sessions ?? 0
      const previous = p?.sessions ?? 0
      const d = current - previous
      const row: TrafficDriver = { dim, key, label: dim === 'landing' ? c?.label || p?.label || '' : '', current, previous, delta: d, contribution: d / delta }
      const channel = dim === 'source' ? c?.channel ?? p?.channel : undefined
      if (channel) row.channel = channel
      if (sign(d) === dir && Math.abs(d) >= rowMin) rows.push(row)
      else if (sign(d) === -dir && Math.abs(d) >= offMin && OFFSET_DIMS.includes(dim)) offsets.push(row)
    }
    rows.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || byKey(a.key, b.key))
    drivers.push(...rows.slice(0, rules.perDim))
  }
  offsets.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || DRIVER_DIMS.indexOf(a.dim) - DRIVER_DIMS.indexOf(b.dim) || byKey(a.key, b.key))
  return { drivers, offsets: offsets.slice(0, rules.offsets) }
}

/**
 * "Why it changed" (rules in `CHANGE_RULES`): null without previous sessions. Otherwise the total change, and whether it
 * is notable; only a notable change carries its drivers and offsets (`driverRows`).
 */
export function changeDrivers(input: ChangeInput, rules: ChangeRules = CHANGE_RULES): TrafficChange | null {
  const previous = num(input.previous.total)
  if (previous <= 0) return null
  const current = num(input.current.total)
  const delta = current - previous
  const change = delta / previous
  const notable = num(input.days) >= rules.minDays && previous >= rules.minPrevious && Math.abs(delta) >= rules.minDelta && Math.abs(change) >= rules.minChange
  const lists = notable ? driverRows(input, delta, rules) : { drivers: [], offsets: [] }
  return { metric: 'sessions', current, previous, delta, change, notable, ...lists }
}

export type ChangeGroupRow = TrafficDriver & { children: TrafficDriver[] }
export type ChangeGroup = { dim: 'channel' | 'landing' | 'campaign' | 'place'; rows: ChangeGroupRow[] }

/**
 * The card's columns: channels with their sources nested under them (a source whose channel is not a driver is a row
 * of its own), landing pages, campaigns, and countries with devices (`place`). Rows of a column are ordered by |delta|
 * (ties keep the drivers' order); a column without rows is left out.
 */
export function changeGroups(c: Pick<TrafficChange, 'drivers'> | null | undefined): ChangeGroup[] {
  const drivers = c?.drivers ?? []
  const of = (...dims: TrafficDriverDim[]) => drivers.filter((d) => dims.includes(d.dim))
  const order = (rows: ChangeGroupRow[]) => rows.map((r, i) => ({ r, i })).sort((a, b) => Math.abs(b.r.delta) - Math.abs(a.r.delta) || a.i - b.i).map(({ r }) => r)
  const channels = of('channel')
  const sources = of('source')
  const named = new Set(channels.map((ch) => ch.key))
  const channelRows: ChangeGroupRow[] = [
    ...channels.map((ch) => ({ ...ch, children: sources.filter((s) => s.channel === ch.key) })),
    ...sources.filter((s) => !s.channel || !named.has(s.channel)).map((s) => ({ ...s, children: [] })),
  ]
  const groups: ChangeGroup[] = [
    { dim: 'channel', rows: order(channelRows) },
    { dim: 'landing', rows: order(of('landing').map((d) => ({ ...d, children: [] }))) },
    { dim: 'campaign', rows: order(of('campaign').map((d) => ({ ...d, children: [] }))) },
    { dim: 'place', rows: order(of('country', 'device').map((d) => ({ ...d, children: [] }))) },
  ]
  return groups.filter((g) => g.rows.length > 0)
}

/** A campaign key (`source|medium|campaign`) in words: "campaign (source / medium)", or "source / medium" without a campaign name. */
export function campaignLabel(key: string): string {
  const [source = '', medium = '', campaign = ''] = key.split('|')
  const from = [source, medium].filter((x) => x !== '').join(' / ')
  return campaign !== '' ? (from !== '' ? `${campaign} (${from})` : campaign) : from
}

/** Country values for the map (lower-case alpha-2 → measure). */
export function countryValues(rows: TrafficShareRow[], measure: ShareMeasure): Record<string, number> {
  const out: Record<string, number> = {}
  for (const r of rows) {
    const k = r.key.trim().toLowerCase()
    out[k] = (out[k] ?? 0) + num(r[measure])
  }
  return out
}

/** The vitals form factors with site data, in display order. */
export function trafficVitalsFormFactors(v: Pick<TrafficVitals, 'site'>): VitalFormFactor[] {
  return VITAL_FORM_FACTORS.filter((ff) => hasVitals(v.site?.[ff]))
}

/** Problems that stop counting (or most of it): the callout is red, and twice in a row they send an alert. */
export const CHECK_ERRORS: readonly TrafficCheckProblem[] = ['noConfig', 'scriptMissing', 'staleRoute', 'beaconHidden', 'beaconBlocked', 'beaconRefused']
/** Problems that may lose some visits, or only slow counting down. */
export const CHECK_WARNINGS: readonly TrafficCheckProblem[] = ['noScript', 'delayed', 'staleVersion', 'badSignature', 'rateLimited', 'beaconUnreachable', 'fastFailed']
/** Problems that mean the check could not look (a loopback limit of the host, an excluded home page): never an alert. */
export const CHECK_UNKNOWN: readonly TrafficCheckProblem[] = ['unreachable', 'excluded']

/** The self-test's state from its problems: `error` > `warning` > `unknown` > `ok` (the WordPress port's Probe::state). */
export function trafficCheckState(problems: readonly string[]): TrafficCheckState {
  const has = (list: readonly string[]) => problems.some((p) => list.includes(p))
  if (has(CHECK_ERRORS)) return 'error'
  if (has(CHECK_WARNINGS)) return 'warning'
  if (has(CHECK_UNKNOWN)) return 'unknown'
  return 'ok'
}

/**
 * A self-test problem in words (`check_<problem>`), with `{code}` (the counting address's HTTP status) and `{blocker}`
 * (`blocker_<id>`, the id itself when there is no word for it, `blockerUnknown` without one) filled in; the problem id
 * when there is no sentence for it.
 */
/** The KPI caption for a comparison mode: "vs previous period", "vs same weekdays earlier" or "vs a year earlier". */
export function vsCompare(m: SiteTrafficMessages, compare: TrafficCompare | undefined): string {
  return compare === 'year' ? m.vsYear : compare === 'weekday' ? m.vsWeekday : m.vsPrevious
}

export function checkProblemText(m: SiteTrafficMessages, check: Partial<Pick<TrafficCheck, 'code' | 'blocker'>> | null | undefined, problem: string): string {
  const words = m as Record<string, string>
  const own = words[`check_${problem}`]
  if (typeof own !== 'string' || own === '') return problem
  const id = check?.blocker ?? ''
  const blocker = id === '' ? m.blockerUnknown : typeof words[`blocker_${id}`] === 'string' && words[`blocker_${id}`] !== '' ? words[`blocker_${id}`] : id
  return fillInsights(own, { code: check?.code ?? 0, blocker })
}

/** Whether the report holds anything to show: a visit, anyone on the site right now, or crawler hits (counted on the server, so they exist before the first visitor). */
export function hasTraffic(r: SiteTrafficReport): boolean {
  return num(r.totals?.sessions) > 0 || num(r.totals?.views) > 0 || r.days.some((d) => num(d.views) > 0) || num(r.live?.visitors) > 0
    || (r.crawlers?.bots ?? []).some((b) => num(b.hits) > 0)
}

/** One visitor of the Live tab: their visits, newest first; pages and active time add up over them. */
export type TrafficPerson = { person: number; latest: TrafficVisit; visits: TrafficVisit[]; views: number; engagedSeconds: number; leftTo: string }

/** The visits grouped by person, in the order they came (newest activity first). `leftTo`: '' while they are here. */
export function trafficPeople(visits: readonly TrafficVisit[]): TrafficPerson[] {
  const by = new Map<number, TrafficVisit[]>()
  for (const v of visits) by.set(v.person, [...(by.get(v.person) ?? []), v])
  return [...by].map(([person, list]) => ({
    person,
    latest: list[0],
    visits: list,
    views: list.reduce((a, v) => a + v.views, 0),
    engagedSeconds: list.reduce((a, v) => a + v.engagedSeconds, 0),
    leftTo: list[0].active ? '' : list[0].pages.at(-1)?.leftTo ?? '',
  }))
}

const TECH: Readonly<Record<string, string>> = {
  edge: 'Edge', opera: 'Opera', samsung: 'Samsung Internet', yandex: 'Yandex', firefox: 'Firefox', chrome: 'Chrome', safari: 'Safari',
  ios: 'iOS', android: 'Android', windows: 'Windows', chromeos: 'ChromeOS', macos: 'macOS', linux: 'Linux',
}

/** "Phone · Chrome · Android": what is known of a visit's device, browser and system. */
export function visitTech(m: SiteTrafficMessages, v: Pick<TrafficVisit, 'device' | 'browser' | 'os'>): string {
  return [v.device && trafficLabel(m, 'device', v.device), TECH[v.browser], TECH[v.os]].filter(Boolean).join(' · ')
}

/** A visit's source in words: its host or tag, the channel's name for a direct visit. */
export function visitSource(m: SiteTrafficMessages, v: Pick<TrafficVisit, 'source' | 'channel'>): string {
  return v.channel === 'direct' || !v.source ? trafficLabel(m, 'channel', v.channel) : v.source
}

/** A word from `messages` by prefix and key (`channel_ai`), the key itself when there is none. */
export function trafficLabel(m: SiteTrafficMessages, prefix: 'channel' | 'device' | 'goal' | 'group' | 'crawler' | 'alert' | 'compare' | 'driver', key: string): string {
  const v = (m as Record<string, string>)[`${prefix}_${key}`]
  return typeof v === 'string' && v !== '' ? v : key
}

export type TrafficFormat = InsightsFormat & {
  /** Seconds as "1 min 32 s" / "45 s" (Intl units). */
  duration: (seconds: number) => string
  /** A share in whole percent ("42%"); under 1 % keeps one decimal. */
  share: (fraction: number) => string
  /** Hours on the heat map's axis ("14"), in the reader's clock. */
  hour: (h: number) => string
  /** Weekday names, Monday first. */
  weekdays: string[]
  /** Short weekday names, Monday first. */
  weekdaysShort: string[]
  /** A language's name ('' = unknown → the given fallback). */
  language: (code: string, unknown: string) => string
  /** A country's name ('' = unknown → the given fallback). */
  country: (code: string, unknown: string) => string
  /** A decimal with one digit ("2.4"). */
  decimal: (v: number) => string
}

/** Locale-aware formats for the traffic view (Intl only, no library). */
export function trafficFormat(locale?: string): TrafficFormat {
  const base = insightsFormat(locale)
  const unit = (u: 'minute' | 'second') => new Intl.NumberFormat(locale, { style: 'unit', unit: u, unitDisplay: 'narrow', maximumFractionDigits: 0 })
  const min = unit('minute')
  const sec = unit('second')
  const whole = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })
  const small = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
  const dec = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const hourFmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
  const short = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  // 2024-01-01 was a Monday.
  const monday = Date.UTC(2024, 0, 1)
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86400000))
  const names = (type: 'language' | 'region', code: string, unknown: string) => {
    const c = code.trim()
    if (!c) return unknown
    try {
      return new Intl.DisplayNames(locale ? [locale] : undefined, { type }).of(type === 'region' ? c.toUpperCase() : c.toLowerCase()) ?? c
    } catch {
      return c
    }
  }
  return {
    ...base,
    duration: (s) => {
      const t = Math.max(0, Math.round(num(s)))
      if (t < 60) return sec.format(t)
      const m = Math.floor(t / 60)
      const r = t % 60
      return r ? `${min.format(m)} ${sec.format(r)}` : min.format(m)
    },
    share: (f) => (f > 0 && f < 0.01 ? small.format(f) : whole.format(num(f))),
    hour: (h) => hourFmt.format(new Date(Date.UTC(2024, 0, 1, h))),
    weekdays: days.map((d) => long.format(d)),
    weekdaysShort: days.map((d) => short.format(d)),
    language: (code, unknown) => names('language', code, unknown),
    country: (code, unknown) => (/^[a-z]{2}$/i.test(code.trim()) ? names('region', code, unknown) : unknown),
    decimal: (v) => dec.format(num(v)),
  }
}
