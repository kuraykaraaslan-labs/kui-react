# SecurityFirewallView

- **id:** `analytics-security-firewall-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/security/SecurityFirewallView.tsx`
- **status:** stable
- **since:** 2026-12

The PHP firewall's screen: its mode in words and an icon (off, learning with the day it starts blocking, blocking), early protection and today's counts; rate limits and the sign-in challenge, with a note when the site cannot count requests cheaply; what it noticed (outcome, rules, request, field, excerpt, address, the reference a refused visitor can quote) with Allow; the exceptions. Read-only without its callbacks.

## Variants

### Learning: what it would have refused, with Allow

```tsx
<SecurityFirewallView firewall={firewall} onModeChange={setMode} onAllow={allow} />
```

### Blocking with an exception; read-only

```tsx
<SecurityFirewallView firewall={firewall} />
```

## Full source

```tsx
import { SecurityFirewallView } from '@/modules/domains/analytics';
<SecurityFirewallView firewall={firewall} locale="en-US" onModeChange={setMode} onRateSave={saveRate} onAllow={allow} onRemoveAllow={unallow} />
```
