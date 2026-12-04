# TrafficChannelBadge

- **id:** `analytics-traffic-channel-badge`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/traffic/parts.tsx`
- **status:** stable
- **since:** 2026-12

A traffic channel as its fixed colour swatch and its name (direct grey, then --chart-1..7 for search, AI assistants, social, e-mail, paid, campaign and other sites), so identity is never colour alone.

## Variants

### Every channel

```tsx
{TRAFFIC_CHANNELS.map((c) => <TrafficChannelBadge key={c} channel={c} m={messages} />)}
```

### Translated

```tsx
<TrafficChannelBadge channel="ai" m={{ ...messages, channel_ai: 'KI-Assistenten' }} />
```

## Full source

```tsx
<TrafficChannelBadge channel="ai" m={DEFAULT_SITE_TRAFFIC_MESSAGES} />
```
