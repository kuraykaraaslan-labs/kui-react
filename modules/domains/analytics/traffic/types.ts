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
 * Crawlers counted on the server (they run no script): each bot (`key`: gptbot, claudebot, chatgpt-user,
 * googlebot…), its operator, its kind, hits and distinct pages; the pages crawled most with the bots that read them;
 * daily hits per kind (`fetch` defaults to 0, so hosts from before the kind still parse). Kinds:
 * - `ai`: a crawler that collects or indexes for an AI model (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot…).
 * - `fetch`: an AI assistant or agent opened the page because a person asked it to (ChatGPT-User, Claude-User,
 *   Perplexity-User, MistralAI-User, Meta-ExternalFetcher, Gemini Deep Research, NotebookLM, agent browsers), close
 *   to a visit no script counted.
 * - `search`: a search engine index.
 * - `other`: anything else (SEO tools, monitors…).
 * The host looks the kind up from the bot key when it builds the report, so history follows a reclassified bot.
 */
export const TrafficCrawlerKindEnum = z.enum(['ai', 'fetch', 'search', 'other'])
export const TrafficCrawlersSchema = z.object({
  bots: z.array(z.object({ key: z.string(), operator: z.string().default(''), kind: TrafficCrawlerKindEnum, hits: n, pages: n })).default([]),
  pages: z.array(z.object({ key: z.string(), hits: n, bots: z.array(z.object({ key: z.string(), hits: n })).default([]) })).default([]),
  days: z.array(z.object({ date: z.string(), ai: n, fetch: n, search: n, other: n })).default([]),
})

/**
 * A page in a content-gap list: its path, title ('' when no visitor opened it), the AI hits (kinds `ai` and `fetch`,
 * `AI_CRAWLER_KINDS`), the search-engine crawler hits (for context) and the page views over the range.
 */
export const TrafficContentGapRowSchema = z.object({ key: z.string(), title: z.string().default(''), aiHits: n, searchHits: n, views: n })

/**
 * Content gaps: pages AI and people read very differently over the range (`contentGaps()` in trafficReport.ts is the
 * rule; the WordPress port mirrors it). AI hits count both AI crawlers (`ai`) and assistants that fetched the page for
 * a person (`fetch`). Crawled paths and page paths are matched without query string, fragment and trailing slash.
 * Machine files (robots.txt, llms.txt, sitemaps, feeds, `.txt`/`.xml`/`.pdf`…) and missing pages (404) are left out.
 * - `aiOnly`, "AI reads, people don't": at least 5 AI hits and page views at most a tenth of them (views × 10
 *   ≤ aiHits), most AI hits first, at most 25 — content AI models learn from that visitors don't find.
 * - `humanOnly`, "People read, AI doesn't": at least 20 page views and AI hits at most a fiftieth of them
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
 * "Why it changed": the dimensions a change of sessions is split by. `channel`; `source` (host or utm_source, direct
 * excluded); `landing` (the page a session started on, its entries); `campaign` (`source|medium|campaign`); `country`;
 * `device` (TrafficDeviceEnum only).
 */
export const TrafficDriverDimEnum = z.enum(['channel', 'source', 'landing', 'campaign', 'country', 'device'])

/**
 * A change worth a look, found by the checks. `notified` whether the e-mail went out.
 * - `spike`/`drop`: sessions (`value`) against the median of the same weekday in the four weeks before (`expected`),
 *   twice or half of it and at least three standard deviations away.
 * - `notfound`: missing-page views (`value`) against their four-week daily average (`expected`).
 * - `stopped`: no page view for `value` hours on a site that usually has `expected` sessions a day (counting broke:
 *   a cache, a blocker, an update); `recovered`: page views came back after `value` hours.
 * - `goal`: the goal `subject` had no conversion in the last 14 days after `value` in the four weeks before.
 * - `check`: the counting self-test failed twice in a row with the problem `subject` (a `TrafficCheckProblemEnum`
 *   value); `value` is the counting address's HTTP status (0 when it did not answer), `expected` 0.
 *
 * `drivers` (`spike`/`drop` only, at most 3): what moved the day's sessions against the same weekdays, as signed
 * counts: the top channel, the top source and the top landing page (else campaign, else country). The baseline is a
 * median per key, so the deltas do not add up to value − expected and carry no percentage.
 */
export const TrafficAlertRowSchema = z.object({
  date: z.string(),
  kind: z.enum(['spike', 'drop', 'notfound', 'stopped', 'recovered', 'goal', 'check']),
  value: n,
  expected: n,
  subject: z.string().default(''),
  notified: z.boolean().default(false),
  drivers: z.array(z.object({ dim: TrafficDriverDimEnum, key: z.string(), delta: z.number() })).default([]),
  /** `check` only: the firewall the check named (TrafficCheck `blocker`), '' = none named. */
  blocker: z.string().default(''),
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

/** One page view of a visit. `leftTo`: the other site whose link was clicked last on it ('' = none). */
export const TrafficVisitPageSchema = z.object({
  at: z.string(),
  path: z.string(),
  notFound: z.boolean().default(false),
  engagedSeconds: n,
  /** How much of the page was seen, 0–100. */
  scroll: z.number().min(0).max(100).default(0),
  leftTo: z.string().default(''),
})

/**
 * One visit (session). `person`: the same number for the visits of one visitor, never their key; `active`: on the site
 * now, the visitor's latest visit. `source`: the referring host or campaign source ('' = direct), `refPath` its page.
 * `landing`: the entry page; `page`: the page the visitor is on now, or left by. `pages`: its page views in order (the
 * latest ones; `views` counts all).
 */
export const TrafficVisitSchema = z.object({
  id: z.number().int(),
  person: z.number().int(),
  active: z.boolean().default(false),
  startedAt: z.string(),
  lastAt: z.string(),
  country: z.string().default(''),
  device: z.string().default(''),
  browser: z.string().default(''),
  os: z.string().default(''),
  returning: z.boolean().default(false),
  source: z.string().default(''),
  channel: TrafficChannelEnum,
  refPath: z.string().default(''),
  campaign: z.string().default(''),
  landing: z.string().default(''),
  page: z.string().default(''),
  onPageSeconds: n,
  engagedSeconds: n,
  views: n,
  pages: z.array(TrafficVisitPageSchema).default([]),
})

/** Who is on the site now: sessions active in the last `windowMinutes`, and where they are. */
export const TrafficLiveSchema = z.object({
  at: z.string(),
  windowMinutes: z.number().int().positive().default(5),
  visitors: n,
  pages: z.array(z.object({ key: z.string(), visitors: n })).default([]),
  countries: z.array(z.object({ key: z.string(), visitors: n })).default([]),
  sources: z.array(z.object({ key: z.string(), channel: TrafficChannelEnum, visitors: n })).default([]),
  /** The latest visits of the past 24 hours, newest activity first; left out by a host that does not list them. */
  visits: z.array(TrafficVisitSchema).optional(),
})

/**
 * One row that moved sessions: its sessions in the range (`current`) and the comparison range (`previous`), `delta`
 * their difference and `contribution` its share of the total change (delta / total delta, signed: a driver is positive,
 * an offset negative). `label`: a landing page's title (else ''); `channel`: a source's channel.
 */
export const TrafficDriverSchema = z.object({
  dim: TrafficDriverDimEnum,
  key: z.string(),
  label: z.string().default(''),
  channel: TrafficChannelEnum.optional(),
  current: n,
  previous: n,
  delta: z.number(),
  contribution: z.number(),
})

/**
 * Why sessions changed against the comparison range (`changeDrivers()` in trafficReport.ts is the rule; the WordPress
 * port mirrors it). `delta` = current − previous, `change` = delta / previous. `notable`: the range has at least 7
 * days, the comparison at least 50 sessions, and sessions moved by at least 10 and at least 10 % (`CHANGE_RULES`);
 * only then are the lists filled. `drivers`: rows that moved the same way as the total, grouped by dimension in
 * `DRIVER_DIMS` order, at most 3 per dimension; `offsets`: channels, sources and landing pages that moved the other
 * way, largest first, at most 3. A session counts once in each dimension, so the lists overlap.
 */
export const TrafficChangeSchema = z.object({
  metric: z.literal('sessions').default('sessions'),
  current: n,
  previous: n,
  delta: z.number(),
  change: z.number(),
  notable: z.boolean().default(false),
  drivers: z.array(TrafficDriverSchema).default([]),
  offsets: z.array(TrafficDriverSchema).default([]),
})

/**
 * A problem the counting self-test found. The host opens its own home page the way a visitor gets it (no cookies),
 * reads the counting settings (`#kui-trf`) and the script, loads the script and sends the counting address a ping that
 * stores nothing.
 * - `unreachable`: the server could not open its own home page (a loopback limit of the host): the page is not
 *   checked; `excluded`: the home page is excluded from counting, so nothing is checked.
 * - `noConfig`: the page has no counting settings (a page cache from before counting was on); `noScript`: no counting
 *   script by its usual address (combined or renamed by an optimiser); `delayed`: an optimiser delays the script until
 *   the visitor interacts.
 * - `staleVersion`: the page was made by another plugin version; `staleRoute`: it posts to an address the site no
 *   longer accepts; `badSignature`: its page facts are signed with an old key (a cache after a salt change).
 * - `scriptMissing`: the script does not load.
 * - `beaconHidden`: the counting address does not exist (the REST API hidden); `beaconBlocked`: refused by a firewall
 *   or security plugin the host recognised (`blocker`); `beaconRefused`: refused otherwise; `rateLimited`: a rate limit
 *   answered; `beaconUnreachable`: the server could not reach its own counting address.
 * - `fastFailed`: the faster counting route did not answer (the normal one is used).
 */
export const TrafficCheckProblemEnum = z.enum([
  'unreachable', 'excluded', 'noConfig', 'noScript', 'delayed', 'staleVersion', 'staleRoute', 'badSignature', 'scriptMissing',
  'beaconHidden', 'beaconBlocked', 'beaconRefused', 'rateLimited', 'beaconUnreachable', 'fastFailed',
])

/**
 * Today while it is still running: the host's estimate of the whole day (`visitors`, `sessions`, `views`) for `date`,
 * the range's last day. `share`: the part of a usual day's views that is normally counted by this hour (0..1), from the
 * recent hours. The days list keeps the counts so far; the chart ends its solid line on the last full day and draws a
 * dashed line to the estimate (`todayProjection`). Null when the range ends before today or the host cannot estimate.
 */
export const TrafficTodaySchema = z.object({
  date: z.string(),
  share: z.number().min(0).max(1),
  visitors: n,
  sessions: n,
  views: n,
})

/**
 * The last counting self-test (`trafficCheckState()` in trafficReport.ts is the severity rule; the WordPress port
 * mirrors it). `state`: `error` when a problem stops counting, `warning` when it may lose some visits, `unknown` when
 * the check could not run (`unreachable`, `excluded`), else `ok`. `cached`: whether the home page came from a page
 * cache (null: no header said). `fast`: the faster counting route answered. `beaconMs`: how long the ping took.
 * `code`: the counting address's HTTP status (0: no answer). `blocker`: the firewall or plugin recognised in a refusal
 * (`wordfence`, `solid`, `disable-rest-api`, `rest-login-required`, `cloudflare`, `sucuri`, `modsecurity`, `kui-shield`;
 * '' none).
 */
export const TrafficCheckSchema = z.object({
  at: z.string(),
  state: z.enum(['ok', 'warning', 'error', 'unknown']),
  problems: z.array(TrafficCheckProblemEnum).default([]),
  cached: z.boolean().nullable().default(null),
  fast: z.boolean().default(false),
  beaconMs: z.number().int().nonnegative().nullable().default(null),
  code: z.number().int().default(0),
  blocker: z.string().default(''),
})

/**
 * What the range is compared with. `previous`: the same number of days right before it. `weekday`: shifted back whole
 * weeks (7 × ⌈days / 7⌉: 7, 7, 28, 91, 371 days for 1, 7, 28, 90, 365), so the weekdays line up and the ranges never
 * overlap. `year`: the same dates a year earlier (Feb 29 → Feb 28). `none`: no comparison (no previousRange, empty
 * previousTotals and previousDays, no change anywhere).
 */
export const TrafficCompareEnum = z.enum(['previous', 'weekday', 'year', 'none'])

export const SiteTrafficReportSchema = z.object({
  generatedAt: z.string().nullable().default(null),
  range: InsightsRangeSchema,
  /** The comparison range; left out when `compare` is `none`. */
  previousRange: InsightsRangeSchema.optional(),
  compare: TrafficCompareEnum.default('previous'),
  /** Every day of previousRange, ascending; previousDays[i] is compared with days[i]. Empty without a comparison. */
  previousDays: z.array(TrafficDaySchema).default([]),
  /**
   * Share of the comparison range's days after counting began; below 1 the report carries no changes (empty
   * previousTotals, no previousSessions or previousViews), and the leading days of previousDays before counting
   * began are not drawn.
   */
  previousCoverage: z.number().min(0).max(1).default(1),
  /** Months the daily totals are kept (the range cannot reach further back). */
  retentionMonths: z.number().int().positive().default(36),
  /** Whether returning visitors can be recognised at all (the site asks for analytics cookies). */
  cookieConsent: z.boolean().default(false),
  live: TrafficLiveSchema.optional(),
  totals: TrafficTotalsSchema.prefault({}),
  previousTotals: TrafficTotalsSchema.partial().default({}),
  /** Why sessions changed; null without a comparison, with partial coverage or without previous sessions. */
  change: TrafficChangeSchema.nullable().default(null),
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
  /** The last counting self-test; null when the host has not run one (or does not run it). */
  check: TrafficCheckSchema.nullable().default(null),
  /** Today's estimate while the day runs; null for a range that ends before today (or a host that does not estimate). */
  today: TrafficTodaySchema.nullable().default(null),
})

export type TrafficChannel = z.infer<typeof TrafficChannelEnum>
export type TrafficToday = z.infer<typeof TrafficTodaySchema>
export type TrafficCompare = z.infer<typeof TrafficCompareEnum>
export type TrafficDriverDim = z.infer<typeof TrafficDriverDimEnum>
export type TrafficDriver = z.infer<typeof TrafficDriverSchema>
export type TrafficChange = z.infer<typeof TrafficChangeSchema>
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
export type TrafficVisitPage = z.infer<typeof TrafficVisitPageSchema>
export type TrafficVisit = z.infer<typeof TrafficVisitSchema>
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
export type TrafficCheckProblem = z.infer<typeof TrafficCheckProblemEnum>
export type TrafficCheck = z.infer<typeof TrafficCheckSchema>
export type TrafficCheckState = TrafficCheck['state']
export type SiteTrafficReport = z.infer<typeof SiteTrafficReportSchema>
