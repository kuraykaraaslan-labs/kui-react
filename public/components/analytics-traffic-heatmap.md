# TrafficHeatmap

- **id:** `analytics-traffic-heatmap`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/traffic/TrafficHeatmap.tsx`
- **status:** stable
- **since:** 2026-12

Page views by weekday (Monday first) and hour as a plain, server-renderable table: five classes of the busiest hour on the one-hue ramp of the world map, an hour without views neutral, every value in the cell title and for screen readers, weekday and hour names from Intl.

## Variants

### Office hours with an evening hump

```tsx
<TrafficHeatmap hours={report.hours} fmt={trafficFormat('en-US')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />
```

### German weekday and hour names

```tsx
<TrafficHeatmap hours={report.hours} fmt={trafficFormat('de-DE')} m={messages} />
```

## Full source

```tsx
<TrafficHeatmap hours={report.hours} fmt={trafficFormat('en-US')} m={DEFAULT_SITE_TRAFFIC_MESSAGES} />
```
