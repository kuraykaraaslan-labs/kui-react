# SiteTrafficView

- **id:** `analytics-site-traffic-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/traffic/SiteTrafficView.tsx`
- **status:** stable
- **since:** 2026-12

The site's own visitor analytics, counted on the site with no third party (a self-hosted, GA-like screen). Live: who is on the site right now, their pages, countries and sources (polled while shown), and the latest visitors as a table, a row per person (source, entry page, exit or current page) that opens to their pages in order. Overview: visitors, sessions, page views, views per session, bounce rate (lower is better), active time and returning visitors against the previous period, a daily chart, a weekday × hour heat map and alerts. Sources: channels in fixed colours, AI assistants on their own, every source with sessions against the previous period whose row opens to its landing and referring pages, the top-five trend and campaigns. Pages: reading signals, page flow, missing pages, content groups and decaying pages. Audience: a world map and country table, languages and the languages asked for with no version, devices, browsers and systems. Goals & forms, crawlers (AI, search, other) and real-user Web Vitals with script errors. Every chart has its numbers in a table.

## Variants

### Overview (28 days, live polling wired)

```tsx
<SiteTrafficView report={report} locale="en-US" siteUrl="https://example.com" onRefresh={refresh} onLiveRefresh={pollLive} liveIntervalMs={30000} />
```

### Period picker: ranges, a custom range and the comparison (previous period, same weekdays, a year earlier, none)

```tsx
<SiteTrafficView report={report} period={period} onPeriodChange={(p) => { setPeriod(p); load(p); }} />
```

### Live: visitors one by one (click a row for their pages)

```tsx
<SiteTrafficView report={report} defaultTab="live" onLiveRefresh={pollLive} />
```

### Sources: channels, AI assistants and every referring site (open a row for its pages)

```tsx
<SiteTrafficView report={report} defaultTab="sources" />
```

### Audience: the world map, languages asked for and devices

```tsx
<SiteTrafficView report={report} defaultTab="audience" />
```

### No analytics cookie (returning visitors explained), 7 days, German formats

```tsx
<SiteTrafficView report={report} locale="de-DE" messages={{ title: 'Website-Besuche', visitors: 'Besucher' }} />
```

### Nobody visited yet

```tsx
<SiteTrafficView report={emptyReport} />
```

### Counting check failed: an optimiser delays the script and a firewall refuses visits (shown in the empty state too)

```tsx
<SiteTrafficView report={{ ...report, check: { at, state: 'error', problems: ['beaconBlocked', 'delayed'], cached: true, code: 403, blocker: 'wordfence' } }} />
```

## Full source

```tsx
import { SiteTrafficView } from '@/modules/domains/analytics';
<SiteTrafficView report={report} locale="en-US" siteUrl="https://example.com" onRefresh={refresh} onLiveRefresh={pollLive} />
```
