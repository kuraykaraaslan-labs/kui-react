import { z } from 'zod'
import { InsightsRangeSchema } from '../types'

/* =========================================================
   SECURITY SUMMARY — what a site's protections refused, blocked and noticed over a range of days.
   The host counts events per day (no IP address in any counter) and builds one snapshot; the view
   only reads it. The WordPress port (kui-wordpress-saas plugin/kui-shield, Dashboard › Security)
   produces exactly this shape.
========================================================= */

const count = z.number().nonnegative().default(0)
/** Counts by key (a surface, a reason, a jail): `{ signin: 4, contact: 1 }`. */
const counts = z.record(z.string(), z.number().nonnegative()).default({})

/** One key's count in the range and in the previous range of the same length. */
export const SecurityCountRowSchema = z.object({
  key: z.string(),
  count,
  previous: z.number().nonnegative().optional(),
})

/**
 * Geo-IP refusals (kui-shield): surfaces are `signin`, `register`, `contact`, `forum`, `comment`, `api`, `chat`,
 * `quote`, `newsletter`; reasons are `country`, `address-limit`, `country-cap`, `staff-country`. A country is an ISO
 * 3166-1 alpha-2 code ('' = unknown).
 */
export const SecurityRefusalDaySchema = z.object({ date: z.string(), total: count, bySurface: counts, byReason: counts })
export const SecurityRefusalsSchema = z.object({
  total: count,
  previousTotal: z.number().nonnegative().optional(),
  days: z.array(SecurityRefusalDaySchema).default([]),
  bySurface: z.array(SecurityCountRowSchema).default([]),
  byReason: z.array(SecurityCountRowSchema).default([]),
  topCountries: z.array(SecurityCountRowSchema).default([]),
})

/** Sign-in security: failed passwords and second steps, second-step lockouts, recovery codes used, staff sign-ins. */
export const SecuritySignInCountsSchema = z.object({
  failedPasswords: count,
  failedSecondSteps: count,
  lockouts: count,
  recoveryCodesUsed: count,
  staffSignIns: count,
  enrolments: count,
})
export const SecuritySignInDaySchema = SecuritySignInCountsSchema.extend({ date: z.string() })
export const SecuritySignInSchema = z.object({
  totals: SecuritySignInCountsSchema.prefault({}),
  previousTotals: SecuritySignInCountsSchema.partial().default({}),
  days: z.array(SecuritySignInDaySchema).default([]),
})

/**
 * Spam the forms caught: kinds are `honeypot` (the hidden field was filled), `too-fast` (sent under the minimum fill
 * time), `bot-trap` (no or a forged signed timestamp), `disposable-email`, `rate-limit` and `content` (links, spam
 * words, repeats, the learned model); surfaces as above.
 */
export const SecuritySpamDaySchema = z.object({ date: z.string(), total: count, byKind: counts, bySurface: counts })
export const SecuritySpamSchema = z.object({
  total: count,
  previousTotal: z.number().nonnegative().optional(),
  days: z.array(SecuritySpamDaySchema).default([]),
  byKind: z.array(SecurityCountRowSchema).default([]),
  bySurface: z.array(SecurityCountRowSchema).default([]),
})

export const SecurityAlertKindEnum = z.enum(['integrity', 'health'])
export const SecurityAlertStateEnum = z.enum(['open', 'resolved'])
/** A server alert: file integrity, or a health check (`svc-nginx`, `disk`, `backup`, `cert-<host>` …). */
export const SecurityAlertSchema = z.object({
  kind: SecurityAlertKindEnum,
  key: z.string(),
  title: z.string().default(''),
  state: SecurityAlertStateEnum,
  openedAt: z.string(),
  resolvedAt: z.string().nullable().default(null),
})

export const SecurityBanDaySchema = z.object({ date: z.string(), total: count, byJail: counts })
/** `off`: the server has never reported (the bridge scripts are not installed). */
export const SecurityServerStateEnum = z.enum(['ok', 'off'])
export const SecurityServerSchema = z.object({
  state: SecurityServerStateEnum,
  lastReportAt: z.string().nullable().default(null),
  bans: z
    .object({
      total: count,
      previousTotal: z.number().nonnegative().optional(),
      days: z.array(SecurityBanDaySchema).default([]),
      byJail: z.array(SecurityCountRowSchema).default([]),
    })
    .prefault({}),
  alerts: z.array(SecurityAlertSchema).default([]),
})

/** The short incident list kept beside the counters. It holds IP addresses (the counters never do). */
export const SecurityRecentRefusalSchema = z.object({
  at: z.string(),
  surface: z.string(),
  reason: z.string(),
  country: z.string().default(''),
  ip: z.string().default(''),
})
export const SecurityRecentSchema = z.object({
  /** How many lines the list keeps; older ones drop off. */
  keep: z.number().int().positive().default(100),
  items: z.array(SecurityRecentRefusalSchema).default([]),
})

export const SecuritySnapshotSchema = z.object({
  generatedAt: z.string().nullable().default(null),
  range: InsightsRangeSchema,
  previousRange: InsightsRangeSchema.optional(),
  /** How long the daily counters are kept, in months. */
  retentionMonths: z.number().int().positive().default(13),
  refusals: SecurityRefusalsSchema.prefault({}),
  signIn: SecuritySignInSchema.prefault({}),
  spam: SecuritySpamSchema.prefault({}),
  server: SecurityServerSchema.prefault({ state: 'off' }),
  recent: SecurityRecentSchema.prefault({}),
})

/* =========================================================
   TYPES
========================================================= */

export type SecurityCountRow = z.infer<typeof SecurityCountRowSchema>
export type SecurityRefusalDay = z.infer<typeof SecurityRefusalDaySchema>
export type SecurityRefusals = z.infer<typeof SecurityRefusalsSchema>
export type SecuritySignInCounts = z.infer<typeof SecuritySignInCountsSchema>
export type SecuritySignInDay = z.infer<typeof SecuritySignInDaySchema>
export type SecuritySignIn = z.infer<typeof SecuritySignInSchema>
export type SecuritySpamDay = z.infer<typeof SecuritySpamDaySchema>
export type SecuritySpam = z.infer<typeof SecuritySpamSchema>
export type SecurityAlertKind = z.infer<typeof SecurityAlertKindEnum>
export type SecurityAlert = z.infer<typeof SecurityAlertSchema>
export type SecurityBanDay = z.infer<typeof SecurityBanDaySchema>
export type SecurityServer = z.infer<typeof SecurityServerSchema>
export type SecurityRecentRefusal = z.infer<typeof SecurityRecentRefusalSchema>
export type SecuritySnapshot = z.infer<typeof SecuritySnapshotSchema>

/** Known keys in their fixed display order (an unknown key from a newer producer is shown after them, by its key). */
export const SECURITY_SURFACES = ['signin', 'register', 'contact', 'forum', 'comment', 'api', 'chat', 'quote', 'newsletter'] as const
export const REFUSAL_REASONS = ['country', 'address-limit', 'country-cap', 'staff-country'] as const
export const SPAM_KINDS = ['honeypot', 'too-fast', 'bot-trap', 'disposable-email', 'rate-limit', 'content'] as const
export const SIGN_IN_METRICS = ['failedPasswords', 'failedSecondSteps', 'lockouts', 'recoveryCodesUsed', 'staffSignIns', 'enrolments'] as const
export type SignInMetric = (typeof SIGN_IN_METRICS)[number]

/* =========================================================
   SECURITY TOOLS — the activity log, the scans and the blocking settings beside the summary. The WordPress port
   (kui-shield: Dashboard › Activity, Settings › Shield › Scans and Blocking) produces these shapes.
========================================================= */

/** One line of the activity log: who changed what (staff sign-ins, accounts, roles, two-step sign-in, plugins, themes,
 * updates, key settings). `action` is `group.verb` (`user.role`, `plugin.activated` …); `ip` is kept for incident work. */
export const SecurityActivityItemSchema = z.object({
  at: z.string(),
  actor: z.string().default(''),
  action: z.string(),
  object: z.string().default(''),
  detail: z.string().default(''),
  ip: z.string().default(''),
  country: z.string().default(''),
})
export const SecurityActivitySchema = z.object({
  /** How many days lines are kept. */
  keepDays: z.number().int().positive().default(90),
  items: z.array(SecurityActivityItemSchema).default([]),
})

export const SecurityScanKindEnum = z.enum(['files', 'db', 'vuln'])
/** One finding: the rule that matched (`eval-decoded`, `core-modified`, `update`, `file-editor` …), where, and a short detail. */
export const SecurityScanFindingSchema = z.object({ rule: z.string(), where: z.string(), detail: z.string().default('') })
export const SecurityScanRunSchema = z.object({
  kind: SecurityScanKindEnum,
  /** When it last ran; null: never. */
  at: z.string().nullable().default(null),
  checked: count,
  findings: z.array(SecurityScanFindingSchema).default([]),
})
export const SecurityScansSchema = z.object({ runs: z.array(SecurityScanRunSchema).default([]) })

/** One reputation source's state: Spamhaus DROP, or the bans our servers share through the signed feed. */
export const SecurityReputationListSchema = z.object({
  source: z.enum(['spamhaus', 'feed']),
  /** Address ranges (and fingerprinted addresses for the feed) on the list. */
  ranges: count,
  /** Last good download (null: never). */
  updatedAt: z.string().nullable().default(null),
  /** The feed's list is past its expiry and no longer used. */
  expired: z.boolean().default(false),
  /** The last download's error ('' = it worked). */
  error: z.string().default(''),
})

/** Manual blocking: addresses and ranges, user-agent patterns, fake search engine crawlers, the reputation list; today's refusal counts. */
export const SecurityBlockingSchema = z.object({
  nets: z.array(z.string()).default([]),
  agents: z.array(z.string()).default([]),
  crawlers: z.boolean().default(true),
  /** Countries refused on the whole site (ISO 3166-1 alpha-2). */
  countries: z.array(z.string()).default([]),
  /** Refuse addresses on the reputation list (Spamhaus DROP, shared bans). */
  reputation: z.boolean().default(true),
  lists: z.array(SecurityReputationListSchema).default([]),
  today: z.object({ address: count, agent: count, 'fake-crawler': count, country: count, reputation: count }).prefault({}),
  /** The viewer's own address, so the view can warn before they block themselves ('' = unknown). */
  selfIp: z.string().default(''),
})

export type SecurityActivityItem = z.infer<typeof SecurityActivityItemSchema>
export type SecurityActivity = z.infer<typeof SecurityActivitySchema>
export type SecurityScanKind = z.infer<typeof SecurityScanKindEnum>
export type SecurityScanFinding = z.infer<typeof SecurityScanFindingSchema>
export type SecurityScanRun = z.infer<typeof SecurityScanRunSchema>
export type SecurityScans = z.infer<typeof SecurityScansSchema>
export type SecurityBlocking = z.infer<typeof SecurityBlockingSchema>
export type SecurityReputationList = z.infer<typeof SecurityReputationListSchema>

/** Activity groups in their display order (the part of `action` before the dot). */
export const ACTIVITY_GROUPS = ['signin', 'account', 'user', '2fa', 'plugin', 'theme', 'core', 'option', 'scan', 'backup'] as const
export const SCAN_KINDS = ['files', 'db', 'vuln'] as const

/* =========================================================
   SECURITY FLEET — one line per site for whoever looks after several: each site's status, open alerts, last 7 days'
   counts and scan states, from a compact report each site serves (kui-shield: /api/kui-shield/v1/fleet-report, with
   a key). No IP address is part of it.
========================================================= */

export const SecurityFleetScanSchema = z.object({
  kind: SecurityScanKindEnum,
  at: z.string().nullable().default(null),
  findings: count,
})
export const SecurityFleetSiteSchema = z.object({
  name: z.string(),
  url: z.string(),
  /** Where its security screens are (opened from the line). */
  adminUrl: z.string().default(''),
  /** false: the site did not answer (or refused the key); then only `error` is meaningful. */
  reachable: z.boolean().default(true),
  error: z.string().default(''),
  checkedAt: z.string().nullable().default(null),
  version: z.string().default(''),
  tone: z.enum(['ok', 'off', 'warning', 'critical']).default('off'),
  integrityOpen: count,
  healthOpen: count,
  week: z.object({ refusals: count, failedSignIns: count, spam: count, bans: count, blocked: count }).prefault({}),
  scans: z.array(SecurityFleetScanSchema).default([]),
})
export const SecurityFleetSchema = z.object({
  generatedAt: z.string().nullable().default(null),
  sites: z.array(SecurityFleetSiteSchema).default([]),
})

export type SecurityFleetScan = z.infer<typeof SecurityFleetScanSchema>
export type SecurityFleetSite = z.infer<typeof SecurityFleetSiteSchema>
export type SecurityFleet = z.infer<typeof SecurityFleetSchema>

/* =========================================================
   SECURITY FIREWALL — the PHP firewall's screen (kui-shield: Settings › Shield › Firewall): its mode, early
   protection, today's counts, the rate limits and the sign-in challenge, what it noticed and the exceptions.
========================================================= */

export const SecurityFirewallModeEnum = z.enum(['off', 'learn', 'block'])
/** One request it noticed: refused (`blocked`) or only noted while learning (`learned`). Holds the address. */
export const SecurityFirewallHitSchema = z.object({
  at: z.string(),
  outcome: z.enum(['blocked', 'learned']),
  /** The rules that matched, comma separated (`sqli-union,xss-script`). */
  rules: z.string(),
  method: z.string().default('GET'),
  path: z.string(),
  param: z.string().default(''),
  excerpt: z.string().default(''),
  ip: z.string().default(''),
  country: z.string().default(''),
  /** What the refused visitor was shown, to quote to the site. */
  ref: z.string().default(''),
})
export const SecurityFirewallAllowSchema = z.object({ rule: z.string(), param: z.string().default(''), path: z.string().default('') })
export const SecurityFirewallSchema = z.object({
  mode: SecurityFirewallModeEnum.default('off'),
  /** Learning ends and blocking starts at this time (null: no automatic switch). */
  learnUntil: z.string().nullable().default(null),
  early: z.boolean().default(false),
  blockedToday: count,
  learnedToday: count,
  rate: z.object({ all: count, notfound: count, action: z.enum(['throttle', 'block']).default('throttle') }).prefault({}),
  challenge: z.boolean().default(false),
  /** Whether counting every request is cheap (an object cache or APCu); without it the rate limits are not applied. */
  fastCounter: z.boolean().default(true),
  limitedToday: count,
  /** Rule updates from the signed feed. */
  feed: z
    .object({
      /** false: the site turned rule updates off. */
      on: z.boolean().default(true),
      /** The feed in use was signed at (null: none received yet). */
      issuedAt: z.string().nullable().default(null),
      /** Extra rules the feed added. */
      rules: count,
      /** Built-in rules the feed switched off. */
      disabled: z.array(z.string()).default([]),
      /** The last check's error ('' = fine); the last good feed stays in use. */
      error: z.string().default(''),
    })
    .prefault({}),
  hits: z.array(SecurityFirewallHitSchema).default([]),
  allow: z.array(SecurityFirewallAllowSchema).default([]),
})

export type SecurityFirewallMode = z.infer<typeof SecurityFirewallModeEnum>
export type SecurityFirewallHit = z.infer<typeof SecurityFirewallHitSchema>
export type SecurityFirewallAllow = z.infer<typeof SecurityFirewallAllowSchema>
export type SecurityFirewall = z.infer<typeof SecurityFirewallSchema>

/* ──────────────────────────────────────────────────────────────────────────────
   SECURITY BACKUPS — off-site, encrypted, incremental snapshots (kui-shield: Settings › Shield › Backups): the
   storage (any S3-compatible bucket), the current run, the recovery key, the snapshots and the last runs.
   ────────────────────────────────────────────────────────────────────────────── */

export const SecurityBackupPhaseEnum = z.enum(['list', 'scan', 'upload', 'manifest', 'retention', 'files'])
export const SecurityBackupStorageSchema = z.object({
  endpoint: z.string().default(''),
  region: z.string().default('us-east-1'),
  bucket: z.string().default(''),
  /** The folder in the bucket ('' = defaultPrefix). */
  prefix: z.string().default(''),
  defaultPrefix: z.string().default(''),
  access: z.string().default(''),
  /** A secret is stored (it is never sent back). */
  secretSaved: z.boolean().default(false),
  /** Hour of the daily backup, in the site's time zone. */
  hour: z.number().int().min(0).max(23).default(3),
  keepDays: z.number().int().min(7).max(3650).default(30),
  maxMb: z.number().int().min(1).max(4096).default(256),
  exclude: z.array(z.string()).default([]),
})
export const SecurityBackupRunSchema = z.object({
  at: z.string(),
  ok: z.boolean(),
  files: count,
  uploaded: count,
  bytes: count,
  skipped: count,
  error: z.string().default(''),
})
export const SecurityBackupsSchema = z.object({
  /** The storage is filled in. */
  configured: z.boolean().default(false),
  on: z.boolean().default(false),
  /** The storage could not be read ('' = fine). */
  error: z.string().default(''),
  next: z.string().nullable().default(null),
  storage: SecurityBackupStorageSchema.prefault({}),
  running: z
    .object({ kind: z.enum(['backup', 'restore']), phase: SecurityBackupPhaseEnum, done: count, total: count, uploaded: count })
    .nullable()
    .default(null),
  /** "Back up now" was pressed and the backup waits for the site's next scheduled tasks. */
  queued: z.boolean().default(false),
  /** The recovery text (kuib1-…) for whoever may see it; '' = not shown. */
  recovery: z.string().default(''),
  snapshots: z.array(z.object({ key: z.string(), takenAt: z.string() })).default([]),
  runs: z.array(SecurityBackupRunSchema).default([]),
})

export type SecurityBackupPhase = z.infer<typeof SecurityBackupPhaseEnum>
export type SecurityBackupStorage = z.infer<typeof SecurityBackupStorageSchema>
export type SecurityBackupRun = z.infer<typeof SecurityBackupRunSchema>
export type SecurityBackups = z.infer<typeof SecurityBackupsSchema>
