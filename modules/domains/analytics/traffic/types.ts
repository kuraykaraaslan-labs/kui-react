import { z } from 'zod'
import { InsightsRangeSchema, VitalsByFormFactorSchema, VitalsMetricsSchema } from '../types'

/* =========================================================
   SITE TRAFFIC REPORT — the site's own visitor analytics, counted on the site itself (no third party):
   who is on the site right now, visitors, sessions and page views over a range, pages, the sources that
   brought visitors (other sites, search engines, AI assistants, social networks, campaigns), countries,
   languages, devices and goals. The host counts and aggregates; the view only reads one report. The
   WordPress port (kui-wordpress-saas plugin/kui-insights, the "Site" tab of Dashboard › Insights)
   produces exactly this shape.

   Privacy: no field names a visitor. No IP address is stored; a visitor is a daily-salted hash, or a
   first-party cookie id only after the visitor allowed analytics cookies. `visitors` added up over a
   range counts the same cookieless visitor once per day (the hash changes every day).
   Countries are ISO 3166-1 alpha-2 codes in lower case ('' = unknown); languages two-letter codes.
========================================================= */

const n = z.number().nonnegative().default(0)

/**
 * How a session reached the site. `ai`: an AI assistant (ChatGPT, Perplexity, Gemini, Copilot, Claude…).
 * `campaign`: tagged with utm_* or ref= but no more specific channel. `referral`: any other site.
 */
export const TrafficChannelEnum = z.enum(['direct', 'search', 'ai', 'social', 'email', 'paid', 'campaign', 'referral'])
export const TrafficDeviceEnum = z.enum(['desktop', 'phone', 'tablet', 'other'])

/**
 * Headline numbers. `bounceRate`: the fraction of sessions with one page view and under 10 seconds of active time.
 * `avgEngagedSeconds`: active (visible, focused) time per session. `returningShare`: the fraction of sessions by
 * visitors seen on an earlier day; null when no session in the range could tell (no visitor allowed the cookie).
 */
export const TrafficTotalsSchema = z.object({
  visitors: n,
  sessions: n,
  views: n,
  bounceRate: n,
  avgEngagedSeconds: n,
  viewsPerSession: n,
  returningShare: z.number().min(0).max(1).nullable().default(null),
})

/** One day (site time zone). Every day of the range, ascending; a day without visits is zeros. */
export const TrafficDaySchema = z.object({ date: z.string(), visitors: n, sessions: n, views: n })

/**
 * A path on the site (no query string). `entries`/`exits`: sessions that started/ended there. Reading signals per
 * view: `avgScroll` the mean deepest scroll (0–1), `readRate` the fraction of views that reached 90 % of the page with
 * at least 15 seconds of active time, `copies` text copied (counted, never stored), `rageClicks` bursts of three or
 * more clicks on one spot, `errors` script errors.
 */
export const TrafficPageRowSchema = z.object({
  key: z.string(),
  title: z.string().default(''),
  views: n,
  visitors: n,
  entries: n,
  exits: n,
  avgEngagedSeconds: n,
  avgScroll: n,
  readRate: n,
  copies: n,
  rageClicks: n,
  errors: n,
})

/**
 * Where visitors of a page came from on the site and where they went next, by page views: `from` keys are paths or
 * '(entrance)', `to` keys are paths or '(exit)'. For the top pages only.
 */
export const TrafficFlowRowSchema = z.object({
  key: z.string(),
  views: n,
  from: z.array(z.object({ key: z.string(), views: n })).default([]),
  to: z.array(z.object({ key: z.string(), views: n })).default([]),
})

/**
 * Content grouped the way the site organises it: `type` (post type: post, page, product, doc…), `category`, `tag`,
 * `author`, `language`. `key` is the slug or code, `label` its display name.
 */
export const TrafficContentGroupEnum = z.enum(['type', 'category', 'tag', 'author', 'language'])
export const TrafficContentRowSchema = z.object({
  group: TrafficContentGroupEnum,
  key: z.string(),
  label: z.string().default(''),
  views: n,
  visitors: n,
  avgEngagedSeconds: n,
  readRate: n,
  previousViews: z.number().nonnegative().optional(),
})

/**
 * A page that is losing visitors: views in the range against the same length a quarter earlier (`earlierViews`),
 * `change` the fraction lost (0.4 = 40 % fewer). Only pages with enough earlier views to tell.
 */
export const TrafficDecayRowSchema = z.object({ key: z.string(), title: z.string().default(''), views: n, earlierViews: n, change: n })

/**
 * A form: started (a field touched), sent, the fraction abandoned, and the field it was left at (by name, never its
 * value). `key` is the form's id (kui-forms: contact, quote, newsletter…).
 */
export const TrafficFormRowSchema = z.object({
  key: z.string(),
  starts: n,
  submits: n,
  abandonRate: n,
  leftAt: z.array(z.object({ key: z.string(), sessions: n })).default([]),
})

/**
 * Crawlers counted on the server (they run no script): each bot (`key`: gptbot, claudebot, perplexitybot,
 * googlebot…), its operator, its kind (`ai`: collects for or answers with an AI model; `search`: a search engine
 * index; `other`), hits and distinct pages; the pages crawled most with the bots that read them; daily hits per kind.
 */
export const TrafficCrawlerKindEnum = z.enum(['ai', 'search', 'other'])
export const TrafficCrawlersSchema = z.object({
  bots: z.array(z.object({ key: z.string(), operator: z.string().default(''), kind: TrafficCrawlerKindEnum, hits: n, pages: n })).default([]),
  pages: z.array(z.object({ key: z.string(), hits: n, bots: z.array(z.object({ key: z.string(), hits: n })).default([]) })).default([]),
  days: z.array(z.object({ date: z.string(), ai: n, search: n, other: n })).default([]),
})

/**
 * A page in a content-gap list: its path, title ('' when no visitor opened it), the AI-crawler hits (kind `ai`), the
 * search-engine crawler hits (for context) and the page views over the range.
 */
export const TrafficContentGapRowSchema = z.object({ key: z.string(), title: z.string().default(''), aiHits: n, searchHits: n, views: n })

/**
 * Content gaps: pages AI crawlers and people read very differently over the range (`contentGaps()` in
 * trafficReport.ts is the rule; the WordPress port mirrors it). Crawled paths and page paths are matched without query
 * string, fragment and trailing slash. Machine files (robots.txt, llms.txt, sitemaps, feeds, `.txt`/`.xml`/`.pdf`…)
 * and missing pages (404) are left out.
 * - `aiOnly`, "AI reads, people don't": at least 5 AI-crawler hits and page views at most a tenth of them (views × 10
 *   ≤ aiHits), most AI hits first, at most 25 — content AI models learn from that visitors don't find.
 * - `humanOnly`, "People read, AI doesn't": at least 20 page views and AI-crawler hits at most a fiftieth of them
 *   (aiHits × 50 ≤ views), most views first, at most 25 — popular content AI models miss.
 */
export const TrafficContentGapsSchema = z.object({
  aiOnly: z.array(TrafficContentGapRowSchema).default([]),
  humanOnly: z.array(TrafficContentGapRowSchema).default([]),
})

/**
 * Languages visitors' browsers ask for (two-letter code, first of Accept-Language/navigator.languages) against the
 * language the site served them in (`servedIn`). `available` false: the site has no version in that language.
 */
export const TrafficLanguageDemandRowSchema = z.object({
  key: z.string(),
  sessions: n,
  available: z.boolean().default(true),
  servedIn: z.array(z.object({ key: z.string(), sessions: n })).default([]),
})

/** A script error: its message (trimmed, no addresses or numbers longer than 6 digits), count and the pages. */
export const TrafficErrorRowSchema = z.object({ key: z.string(), count: n, pages: z.array(z.object({ key: z.string(), count: n })).default([]) })

/**
 * Real-user Core Web Vitals measured on the site itself (all browsers that report them, not only Chrome): the same
 * metric shapes as the Chrome UX Report source, per form factor for the whole site and per page (top pages by
 * samples). `samples` page views that reported. Values over a range combine the daily 75th percentiles weighted by
 * samples (an approximation).
 */
export const TrafficVitalsSchema = z.object({
  samples: n,
  site: VitalsByFormFactorSchema.default({}),
  pages: z.array(z.object({ key: z.string(), samples: n, metrics: VitalsMetricsSchema.default({}) })).default([]),
})

/**
 * A change worth a look, found by the checks. `notified` whether the e-mail went out.
 * - `spike`/`drop`: sessions (`value`) against the median of the same weekday in the four weeks before (`expected`),
 *   twice or half of it and at least three standard deviations away.
 * - `notfound`: missing-page views (`value`) against their four-week daily average (`expected`).
 * - `stopped`: no page view for `value` hours on a site that usually has `expected` sessions a day (counting broke:
 *   a cache, a blocker, an update); `recovered`: page views came back after `value` hours.
 * - `goal`: the goal `subject` had no conversion in the last 14 days after `value` in the four weeks before.
 */
export const TrafficAlertRowSchema = z.object({
  date: z.string(),
  kind: z.enum(['spike', 'drop', 'notfound', 'stopped', 'recovered', 'goal']),
  value: n,
  expected: n,
  subject: z.string().default(''),
  notified: z.boolean().default(false),
})

/** A missing page (404) and the views it got; `referrer` is the host that most often linked to it ('' = none/internal). */
export const TrafficNotFoundRowSchema = z.object({ key: z.string(), views: n, referrer: z.string().default('') })

/** A generic breakdown row (channel, country, language, device, browser, OS). */
export const TrafficShareRowSchema = z.object({ key: z.string(), visitors: n, sessions: n, views: n })

/** A share inside a source: a landing page or a referring page, by sessions. */
export const TrafficSubRowSchema = z.object({ key: z.string(), sessions: n })

/**
 * Another site (or search engine, AI assistant, network) that sent sessions: its host without "www." (`key`), the
 * channel it belongs to, its headline numbers, the pages it landed on, the exact referring pages (path on that site;
 * only when its browser sent a full referrer, most send just the origin) and the goals its sessions reached.
 */
export const TrafficSourceRowSchema = z.object({
  key: z.string(),
  channel: TrafficChannelEnum,
  visitors: n,
  sessions: n,
  views: n,
  bounceRate: n,
  avgEngagedSeconds: n,
  conversions: n,
  previousSessions: z.number().nonnegative().optional(),
  landingPages: z.array(TrafficSubRowSchema).default([]),
  referringPages: z.array(TrafficSubRowSchema).default([]),
})

/** Daily sessions of the top sources (at most five, keyed by source host), for the trend chart. */
export const TrafficSourceDaySchema = z.object({ date: z.string(), sessions: z.record(z.string(), z.number().nonnegative()).default({}) })

/** A tagged campaign: utm_source / utm_medium / utm_campaign (or ref=, as source with medium ''). */
export const TrafficCampaignRowSchema = z.object({
  source: z.string(),
  medium: z.string().default(''),
  campaign: z.string().default(''),
  sessions: n,
  visitors: n,
  conversions: n,
})

/**
 * A goal: `form` (a form sent), `download`, `outbound` (a link to another site), `contact` (mailto:/tel:),
 * `signup` (the app sign-up button), `cart`, `video-play`, `video-complete`, `chat-open`, `chat-message`, or a custom
 * name a plugin reports. `rate` = sessions with the goal /
 * all sessions.
 */
export const TrafficGoalRowSchema = z.object({ key: z.string(), conversions: n, sessions: n, rate: n })

/** Who is on the site now: sessions active in the last `windowMinutes`, and where they are. */
export const TrafficLiveSchema = z.object({
  at: z.string(),
  windowMinutes: z.number().int().positive().default(5),
  visitors: n,
  pages: z.array(z.object({ key: z.string(), visitors: n })).default([]),
  countries: z.array(z.object({ key: z.string(), visitors: n })).default([]),
  sources: z.array(z.object({ key: z.string(), channel: TrafficChannelEnum, visitors: n })).default([]),
})

export const SiteTrafficReportSchema = z.object({
  generatedAt: z.string().nullable().default(null),
  range: InsightsRangeSchema,
  previousRange: InsightsRangeSchema.optional(),
  /** Months the daily totals are kept (the range cannot reach further back). */
  retentionMonths: z.number().int().positive().default(36),
  /** Whether returning visitors can be recognised at all (the site asks for analytics cookies). */
  cookieConsent: z.boolean().default(false),
  live: TrafficLiveSchema.optional(),
  totals: TrafficTotalsSchema.prefault({}),
  previousTotals: TrafficTotalsSchema.partial().default({}),
  days: z.array(TrafficDaySchema).default([]),
  /** Page views by weekday (0 = Monday) and hour (0–23, site time zone): 7 rows of 24. */
  hours: z.array(z.array(z.number().nonnegative())).default([]),
  pages: z.array(TrafficPageRowSchema).default([]),
  notFound: z.array(TrafficNotFoundRowSchema).default([]),
  channels: z.array(TrafficShareRowSchema.extend({ key: TrafficChannelEnum, conversions: n })).default([]),
  sources: z.array(TrafficSourceRowSchema).default([]),
  sourceDays: z.array(TrafficSourceDaySchema).default([]),
  campaigns: z.array(TrafficCampaignRowSchema).default([]),
  countries: z.array(TrafficShareRowSchema).default([]),
  languages: z.array(TrafficShareRowSchema).default([]),
  devices: z.array(TrafficShareRowSchema.extend({ key: TrafficDeviceEnum })).default([]),
  browsers: z.array(TrafficShareRowSchema).default([]),
  os: z.array(TrafficShareRowSchema).default([]),
  goals: z.array(TrafficGoalRowSchema).default([]),
  flow: z.array(TrafficFlowRowSchema).default([]),
  content: z.array(TrafficContentRowSchema).default([]),
  decay: z.array(TrafficDecayRowSchema).default([]),
  forms: z.array(TrafficFormRowSchema).default([]),
  crawlers: TrafficCrawlersSchema.prefault({}),
  /** Optional: a host that does not send it shows two empty lists. */
  contentGaps: TrafficContentGapsSchema.prefault({}),
  languageDemand: z.array(TrafficLanguageDemandRowSchema).default([]),
  errors: z.array(TrafficErrorRowSchema).default([]),
  vitals: TrafficVitalsSchema.prefault({}),
  alerts: z.array(TrafficAlertRowSchema).default([]),
})

export type TrafficChannel = z.infer<typeof TrafficChannelEnum>
export type TrafficDevice = z.infer<typeof TrafficDeviceEnum>
export type TrafficTotals = z.infer<typeof TrafficTotalsSchema>
export type TrafficDay = z.infer<typeof TrafficDaySchema>
export type TrafficPageRow = z.infer<typeof TrafficPageRowSchema>
export type TrafficNotFoundRow = z.infer<typeof TrafficNotFoundRowSchema>
export type TrafficShareRow = z.infer<typeof TrafficShareRowSchema>
export type TrafficSubRow = z.infer<typeof TrafficSubRowSchema>
export type TrafficSourceRow = z.infer<typeof TrafficSourceRowSchema>
export type TrafficSourceDay = z.infer<typeof TrafficSourceDaySchema>
export type TrafficCampaignRow = z.infer<typeof TrafficCampaignRowSchema>
export type TrafficGoalRow = z.infer<typeof TrafficGoalRowSchema>
export type TrafficLive = z.infer<typeof TrafficLiveSchema>
export type TrafficFlowRow = z.infer<typeof TrafficFlowRowSchema>
export type TrafficContentGroup = z.infer<typeof TrafficContentGroupEnum>
export type TrafficContentRow = z.infer<typeof TrafficContentRowSchema>
export type TrafficDecayRow = z.infer<typeof TrafficDecayRowSchema>
export type TrafficFormRow = z.infer<typeof TrafficFormRowSchema>
export type TrafficCrawlerKind = z.infer<typeof TrafficCrawlerKindEnum>
export type TrafficCrawlers = z.infer<typeof TrafficCrawlersSchema>
export type TrafficContentGapRow = z.infer<typeof TrafficContentGapRowSchema>
export type TrafficContentGaps = z.infer<typeof TrafficContentGapsSchema>
export type TrafficLanguageDemandRow = z.infer<typeof TrafficLanguageDemandRowSchema>
export type TrafficErrorRow = z.infer<typeof TrafficErrorRowSchema>
export type TrafficVitals = z.infer<typeof TrafficVitalsSchema>
export type TrafficAlertRow = z.infer<typeof TrafficAlertRowSchema>
export type SiteTrafficReport = z.infer<typeof SiteTrafficReportSchema>
