# PartnerStatusBadge

- **id:** `partner-status-badge`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/membership/PartnerStatusBadge.tsx`
- **status:** stable
- **since:** 2026-12

The application / membership status (draft … ended) as a coloured badge; labels translatable.

## Variants

### Every status

```tsx
{PartnerMembershipStatusEnum.options.map((s) => <PartnerStatusBadge key={s} status={s} />)}
```

### Translated labels, small

```tsx
<PartnerStatusBadge status="active" size="sm" labels={{ active: 'Aktiv' }} />
```

## Full source

```tsx
import { PartnerStatusBadge } from '@/modules/domains/partner';
<PartnerStatusBadge status="information_requested" />
```
