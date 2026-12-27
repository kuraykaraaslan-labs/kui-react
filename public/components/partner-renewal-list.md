# PartnerRenewalList

- **id:** `partner-renewal-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/dashboard/PartnerRenewalList.tsx`
- **status:** stable
- **since:** 2026-12

Customer packages that end soon, the first to end first; shows only the end of a code.

## Variants

### Two ending

```tsx
<PartnerRenewalList renewals={renewals} days={90} />
```

### None

```tsx
<PartnerRenewalList renewals={[]} days={90} />
```

## Full source

```tsx
import { PartnerRenewalList } from '@/modules/domains/partner';
<PartnerRenewalList renewals={renewals} days={90} />
```
