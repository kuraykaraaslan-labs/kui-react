# modules/domains/analytics

Site insights: a site's analytics (Google Analytics 4), search-engine data (Google Search Console, Bing Webmaster,
Yandex Webmaster) and real-user Core Web Vitals (Chrome UX Report) on one screen, each source on its own tab and all
engines combined on the Overview. Security summary: what a site's protections refused, blocked and noticed over a
range of days.

The site search report: what visitors search for on the site itself, which searches find nothing and which results
they open (`search/`). The site traffic report: the site's own visitor analytics, counted on the site with no third
party (`traffic/`).

## Subdirectories

```
insights/
search/
security/
traffic/
index.ts
types.ts
```

## The snapshot

The host fetches each source on a schedule and caches one `InsightsSnapshot` (`types.ts`, Zod schemas): per source its
state (`ok`, `off`, `error` with its last good data kept), totals and the previous period's totals, a row per day, top
queries and pages (search) or top pages and channels (analytics). The view never calls an API.

`combineInsights` merges the engines: clicks and impressions add up, CTR is recomputed, the average position is
weighted by impressions over the engines that report one, queries merge case-insensitively and pages by path (with the
analytics views beside them), 25 rows per list. `insightsDelta` compares with the previous period (`lowerIsBetter` for
the average position).

## Core Web Vitals (`kind: 'vitals'`, id `crux`)

The Chrome UX Report's real Chrome users over a 28-day collection period (`range` of the source), per form factor
(`phone`, `desktop`; `all` when CrUX has no device split for the site): for the origin (`originVitals`) and for each of
the top pages (`urls`, absolute `url` plus its path `key`; a page without any form factor has too few visits, "not
enough data"), each metric's p75 (`lcp`, `inp`, `fcp`, `ttfb` in milliseconds, `cls` unitless) with the share of page
loads rated good, needs improvement and poor (fractions). `history` holds up to 25 weekly collection periods of the
origin's p75s per form factor (oldest first, `null` for a period without data). A metric without data is left out.

`vitals.ts` holds the pure rules: `VITAL_THRESHOLDS` (LCP 2.5 s / 4 s, INP 200 ms / 500 ms, CLS 0.1 / 0.25, FCP
1.8 s / 3 s, TTFB 0.8 s / 1.8 s; good at or below the first, poor above the second), `vitalRating`,
`coreVitalsAssessment` (LCP, INP and CLS all good; without INP data, LCP and CLS decide), `vitalsFormFactors`,
`activeVitals` and `vitalsFormat` ("180 ms", "2.9 s" from a second, CLS "0.04", shares in whole percent).

The Core Web Vitals tab: a device switch, the assessment, an `InsightsVitalTile` per metric (p75, rating as status icon +
words, a thin segmented distribution bar with each share beside its rating icon) with a table view, the origin's p75
history of one metric at a time with the good and poor thresholds as reference lines (and a table view), and the top
pages with each metric's p75 and rating icon (a legend names the icons). The Overview adds one line per device: the
assessment and the three Core Web Vitals. `combineInsights` ignores the source.

Ratings are status colours (`--success`, `--warning`, `--error`), never series colours, and always carry an icon of
their own shape (check, exclamation, triangle) plus words or a legend.

## Charts and colour

One measure per axis: clicks per engine in one chart, page views in another, a metric picker on a source's tab. Each
engine keeps its colour whatever its rank: Google `--chart-1`, Bing `--chart-2`, Yandex `--chart-3`, a set validated for
colour-blind separation in light and dark (dataviz `validate_palette`). Every number is also in a table.

## Security summary (`security/`)

`SecuritySummaryView` reads one `SecuritySnapshot` (`security/types.ts`, Zod; kept beside the view so the insights
contract stays as it is): the range and the previous range of the same length; geo-IP refusals as totals and a row per
day split by action (surface) and by reason, plus the countries refused most; sign-in security (failed passwords and
second steps, second-step lockouts, recovery codes used, staff sign-ins, two-step set-ups); spam the forms caught by
kind (honeypot, too fast, bot trap, disposable e-mail, rate limit) and by action; the server (fail2ban bans per jail
per day, file-integrity and health alerts with when they opened and resolved; `state: 'off'` until the server has
reported); and the short recent-refusals list. Only that list holds IP addresses, and the view says so on its tab; the
counters never do.

The status line follows the open alerts (integrity open: critical; health open: warning; none: ok; no server report:
off), always an icon and words. Counts are compared with the previous period without a verdict (`neutralDelta`: more
refusals are not good or bad by themselves). The overview chart draws refusals, failed sign-ins and spam in the fixed
slots `--chart-1..3`; every other chart is one series at a time, picked in its card header. Each chart has a "Show the
numbers as a table" disclosure, and every breakdown prints its counts, shares and previous counts. The pure helpers
(`security/summary.ts`) are mirrored by the WordPress port.

## The site search report

`SearchReportView` reads one `SiteSearchReport` (`types.ts`): the range and the previous one, totals (searches,
searchers, zero-result searches, clicks, click-through) and the previous period's, a row per day, the top searches,
the searches that found nothing on every try, the results opened most (with the searches that led there) and the
languages searched in. The host keeps its own search log and aggregates it; the view never calls an API.

- **Privacy:** queries arrive cleaned and masked (`cleanSearchQuery`: e-mail addresses, phone, card, account and long
  reference numbers become a `[label]`, then lower case, 80 characters). A searcher is a session id that lives one day,
  so `searchers` adds up daily counts. The view prints the retention (`retentionDays`) under the report.
- **Rules** (`searchReport.ts`): rows of the same cleaned query merge (counts add, CTR recomputed, latest date, the
  language of the biggest row); lists sort by searches, then clicks; 25 rows each. The no-results rate is
  zero-result searches / searches and lower is better.
- **Charts:** searches per day and the part that found nothing share one axis (the same measure), `--chart-1` and
  `--chart-2`; the languages are one-hue meter bars. Every number is also in a table (the chart's daily numbers sit in
  a disclosure under it).
- Parts: `SearchQueryTable` (top or zero-result list); the KPI tiles are `InsightsKpiTile`.

## The site traffic report (`traffic/`)

`SiteTrafficView` reads one `SiteTrafficReport` (`traffic/types.ts`, Zod; every field documented there): who is on the
site now (`live`), totals against the previous period, a row per day, page views by weekday and hour, pages with reading
signals, page flow, missing pages, channels, sources with their landing and referring pages, the top sources per day,
campaigns, countries, languages and the languages asked for, devices, browsers, systems, goals, forms, crawlers,
real-user Web Vitals, script errors and alerts. The host counts and aggregates; the view never calls an API.
`SiteInsightsView` takes the same report as `traffic` and shows it as its first tab, "Site".

- **Tabs:** Live (polled through `onLiveRefresh` every `liveIntervalMs`, default 5 s, only while the tab is shown and
  the page visible), Overview, Sources, Pages, Audience, Goals & forms, Crawlers, Performance. A report without any
  visit shows one empty state; each card says when its list is empty.
- **Rules** (`traffic/trafficReport.ts`, mirrored by the WordPress port): changes via `insightsDelta` (none without a
  previous value above 0; bounce rate lower-is-better); shares are fractions of the list's own total; channels in the
  fixed order direct, search, ai, social, email, paid, campaign, referral (`channelShares`); sources by sessions with
  the change against `previousSessions` (`sortedSources`); the top-sources trend keeps at most five sources by their
  sessions over the range (`sourceTrend`); `pageFlow` sorts both sides with their shares; `heatGrid` pads the hours to
  7 × 24 and shades each cell in five classes of the busiest hour (`heatLevel` = ceil(v / max × 5)). Returning
  visitors show only when `returningShare` is not null; otherwise a note says why (`cookieConsent` false: the site does
  not ask for the cookie; true: nobody allowed it).
- **Content gaps** (`contentGaps` in the report, `contentGaps()` the rule, `CONTENT_GAP_RULES` its thresholds): two
  lists on the Crawlers tab comparing AI-crawler hits (kind `ai`) with page views per path, matched without query,
  fragment and trailing slash (`gapPath`); machine files (`isMachinePath`: robots.txt, llms.txt, sitemaps, feeds,
  documents) and missing pages are left out. "AI reads, people don't" (`aiOnly`): aiHits ≥ 5 and views × 10 ≤ aiHits,
  most AI hits first; "People read, AI doesn't" (`humanOnly`): views ≥ 20 and aiHits × 50 ≤ views, most views first;
  25 rows each. Each card says what to do about its pages. They sit on the Crawlers tab, not Pages, because both are
  read against crawler counts: without them the second list would hold every popular page.
- **Why it changed** (`change` in the report, `changeDrivers()` the rule, `CHANGE_RULES` its thresholds; contract note
  for hosts): sessions in the range against the comparison range, split by channel, source (host or utm_source, direct
  excluded), landing page (its entries), campaign (`source|medium|campaign`), country and device (the four devices
  only). The host sends `change` null without a comparison, with `previousCoverage` below 1, or without previous
  sessions. It is notable with at least 7 days, 50 previous sessions and a change of at least 10 sessions and 10 %; only
  then are `drivers` (rows that moved the same way, |d| ≥ max(3, 5 % of |delta|), at most 3 per dimension, grouped in
  `DRIVER_DIMS` order) and `offsets` (channels, sources and landing pages that moved the other way, |d| ≥ max(3, 10 % of
  |delta|), at most 3) filled; `contribution` = d / delta. `TrafficChangeCard` ("Why sessions rose / fell") sits between
  the KPI tiles and the daily chart in four columns (`changeGroups`: channels with their sources nested, landing pages,
  campaigns, countries and devices); each row prints the signed sessions with an arrow, its share of the change and a
  meter, and "new" when it had no sessions before; offsets follow as chips. A session counts once in each list, so the
  lists overlap and their shares do not add up across columns.
- **Counting self-test** (`check` in the report, `trafficCheckState()` the severity rule; contract note for hosts): the
  host opens its own home page as a visitor, reads the counting settings and the script, loads the script and pings the
  counting address (a ping stores nothing), then sends the problems it found. `TrafficCheckCallout` sits between the
  header and the tabs, also in the empty state (a counter that never counted is where it matters most): danger for
  `CHECK_ERRORS`, warning for `CHECK_WARNINGS`, nothing for `ok`, for `unknown` (the host could not reach itself, or the
  home page is excluded) or without a check. Each problem is a sentence (`checkProblemText`, `check_<problem>`, with the
  HTTP status and the firewall's name, `blocker_<id>`). The host alerts (`kind: 'check'`) only after two failures in a row.
- **Colour:** channels keep one colour each whatever their rank (`CHANNEL_COLOR`): direct `--text-secondary`, then
  search `--chart-1`, AI `--chart-2`, social `--chart-3`, e-mail `--chart-4`, paid `--chart-5`, campaign `--chart-6`,
  other sites `--chart-7` (validated as a set on adjacent pairs, light and dark). Crawler kinds follow their channel
  (AI `--chart-2`, search `--chart-1`, other grey); the top-sources trend takes `--chart-1..5` by rank in the range. Single
  measures (the daily chart, meters, the heat map, the world map) use `--chart-1`. Magnitude (heat map, world map) is
  one hue in five classes: `sequentialFill(level)` = `color-mix(in oklab, var(--chart-1) p%, var(--surface-raised))`
  with p = 25, 44, 63, 81, 100, and `var(--border)` for zero (the WorldMap helper in `modules/ui/WorldMap/model.ts`).
- **Charts:** one measure per axis (visitors, sessions or page views per day, picked in the card header; sessions of the
  top sources; crawler hits by kind), all `LineChart`s with a "Show the numbers as a table" disclosure under them. The
  heat map is a plain `<table>` (`TrafficHeatmap`); the channels are a segmented bar over a table; breakdowns are
  meter lists that print value and share. Everything renders on the server except the hover tooltips.
- **Map:** `WorldMap` (`modules/ui/WorldMap`), visitors or page views per country, square-root classes, the country table
  beside it; flags come from `country-flag-icons` (`TrafficCountryFlag`).
- **Privacy:** no field names a visitor; the view prints the retention (`retentionMonths`) under the report.
- Parts: `TrafficHeatmap`, `TrafficChannelBadge`, `TrafficCountryFlag`; the KPI tiles are `InsightsKpiTile`, the Web
  Vitals tiles `InsightsVitalTile` with the thresholds of `insights/vitals.ts`.

## Parity

NextJS-only, no EJS or KUInative counterpart. The WordPress set mirrors it: kui-wordpress-saas `plugin/kui-insights`
(Dashboard › Insights) produces the same snapshot (the Core Web Vitals source from `Kui\Insights\CruxReport`) and
ports `combineInsights` as `Kui\Insights\Combine` and the vitals thresholds and formats in `assets/insights.js`; keep
the rules in step. The security summary is ported by kui-wordpress-saas `plugin/kui-shield` (Dashboard › Security,
`KuiShield\SecurityReport` builds the snapshot, `SecurityView` prints it, `assets/security.js` draws it). The site search report's port is `plugin/kui-search` (Dashboard › Site search): `Kui\Search\Query` mirrors
`cleanSearchQuery` and `Kui\Search\Report` builds the same `SiteSearchReport`. The site traffic report's port is the
"Site" tab of `plugin/kui-insights` (Dashboard › Insights), which produces the same `SiteTrafficReport` and mirrors
`traffic/trafficReport.ts`.

## Conventions

1. `'use client';` at top of every component file.
2. Named exports only; `cn()` for class names; token-only styling.
3. Words come from `DEFAULT_SITE_INSIGHTS_MESSAGES`, `DEFAULT_SECURITY_SUMMARY_MESSAGES`, `DEFAULT_SEARCH_REPORT_MESSAGES` and
   `DEFAULT_SITE_TRAFFIC_MESSAGES`; a host
   translates them with
   `messages`.
