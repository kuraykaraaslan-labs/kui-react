# PartnerFigures

- **id:** `partner-figures`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/dashboard/PartnerFigures.tsx`
- **status:** stable
- **since:** 2026-12

The partner’s year as tiles: completed projects, renewals, estimated gain per currency, open projects, discount and partner since. A figure that is left out has no tile.

## Variants

### Distributor

```tsx
<PartnerFigures figures={{ completed, renewals, gain, open, level, memberSince, nextReviewAt }} />
```

### Integrator (no codes of its own)

```tsx
<PartnerFigures figures={{ completed, open, level }} />
```

## Full source

```tsx
import { PartnerFigures } from '@/modules/domains/partner';
<PartnerFigures figures={figures} />
```
