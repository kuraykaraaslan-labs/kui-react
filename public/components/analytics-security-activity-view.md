# SecurityActivityView

- **id:** `analytics-security-activity-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/security/SecurityActivityView.tsx`
- **status:** stable
- **since:** 2026-12

The activity log beside the security summary: who changed what that matters for security (staff sign-ins, locked accounts, accounts and roles, two-step sign-in, plugins, themes, updates, key settings), newest first, filtered by group and searchable by person, object or address. The lines hold IP addresses; the note says how long they are kept.

## Variants

### A week of changes

```tsx
<SecurityActivityView activity={activity} locale="en-US" />
```

### Nothing logged yet

```tsx
<SecurityActivityView activity={{ keepDays: 90, items: [] }} />
```

## Full source

```tsx
import { SecurityActivityView } from '@/modules/domains/analytics';
<SecurityActivityView activity={activity} locale="en-US" />
```
