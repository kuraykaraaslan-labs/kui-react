# SecurityScansView

- **id:** `analytics-security-scans-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/security/SecurityScansView.tsx`
- **status:** stable
- **since:** 2026-12

The daily scans: a card per scan (files against web-shell signatures and the official releases, the database for injected scripts and spam, updates, vulnerabilities and weak settings) with its state in words and an icon, when it ran and how much it checked; every finding in one searchable table with its rule in words. "Scan now" when the host can run them on demand.

## Variants

### Findings, Scan now (the demo comes back clean)

```tsx
<SecurityScansView scans={scans} onScan={runScans} scanning={busy} />
```

### Clean, one scan not run yet, read-only

```tsx
<SecurityScansView scans={scans} />
```

## Full source

```tsx
import { SecurityScansView } from '@/modules/domains/analytics';
<SecurityScansView scans={scans} locale="en-US" onScan={runScans} scanning={busy} />
```
