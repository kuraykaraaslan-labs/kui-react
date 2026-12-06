# MembershipHistory

- **id:** `partner-membership-history`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/membership/MembershipHistory.tsx`
- **status:** stable
- **since:** 2026-12

Append-only status and level changes (from → to, who, when, note), newest first. Built on Timeline.

## Variants

### From application to a level up

```tsx
<MembershipHistory entries={history} locale="en-US" />
```

### Grouped by day, empty state

```tsx
<MembershipHistory entries={history} groupByDay />
<MembershipHistory entries={[]} />
```

## Full source

```tsx
import { MembershipHistory } from '@/modules/domains/partner';
<MembershipHistory entries={history} />
```
