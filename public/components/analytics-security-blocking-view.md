# SecurityBlockingView

- **id:** `analytics-security-blocking-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/security/SecurityBlockingView.tsx`
- **status:** stable
- **since:** 2026-12

Manual blocking: blocked addresses and ranges (checked as typed; a list with the viewer's own address cannot be saved), user-agent patterns cleaned the way the host stores them, and the fake search engine crawler check, with what each refused today.

## Variants

### Editable (try adding 203.0.113.0/24: your own address in the demo)

```tsx
<SecurityBlockingView blocking={blocking} onSave={save} />
```

### Read-only (no onSave)

```tsx
<SecurityBlockingView blocking={blocking} />
```

## Full source

```tsx
import { SecurityBlockingView } from '@/modules/domains/analytics';
<SecurityBlockingView blocking={blocking} locale="en-US" onSave={save} saving={busy} />
```
