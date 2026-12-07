# PartnerMembershipCard

- **id:** `partner-membership-card`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/membership/PartnerMembershipCard.tsx`
- **status:** stable
- **since:** 2026-12

Level and discount, status, accepted-at level and date, member since, next review (countdown when near) and the account manager.

## Variants

### Active, review near

```tsx
<PartnerMembershipCard membership={membership} now={serverNow} />
```

### Suspended (discount paused)

```tsx
<PartnerMembershipCard membership={{ status: 'suspended', suspensionReason: '…', … }} />
```

## Full source

```tsx
import { PartnerMembershipCard } from '@/modules/domains/partner';
<PartnerMembershipCard membership={membership} />
```
