# SecurityFleetView

- **id:** `analytics-security-fleet-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/security/SecurityFleetView.tsx`
- **status:** stable
- **since:** 2026-12

Every site one person looks after on one screen: its state in words and an icon (not answering, integrity alert, needs a look, server not reporting, no alerts), open alerts, the last 7 days' refusals, failed sign-ins, bans and blocked requests, each scan's findings and the version; the sites that need attention first, a count per state on top, each line opening that site's own security screens. No IP addresses.

## Variants

### Five sites, one in each state

```tsx
<SecurityFleetView fleet={fleet} locale="en-US" />
```

### No sites added yet

```tsx
<SecurityFleetView fleet={{ generatedAt: null, sites: [] }} />
```

## Full source

```tsx
import { SecurityFleetView } from '@/modules/domains/analytics';
<SecurityFleetView fleet={fleet} locale="en-US" />
```
