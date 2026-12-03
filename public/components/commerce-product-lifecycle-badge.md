# ProductLifecycleBadge

- **id:** `commerce-product-lifecycle-badge`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductLifecycleBadge.tsx`
- **status:** stable
- **since:** 2026-12

Where a hardware product is in its life: new, active, not recommended for new designs (NRND) or end of life (EOL). NRND and EOL name the replacement and the last-order and end-of-support dates.

## Variants

### Every status (compact)

```tsx
<ProductLifecycleBadge status="ACTIVE" compact />
```

### End of life with replacement and dates

```tsx
<ProductLifecycleBadge
  status="EOL"
  replacement={{ label: 'EG-4210', href: '/products/eg-4210' }}
  lastOrder="2026-12-31"
  supportUntil="2029-12-31"
/>
```

## Full source

```tsx
import { ProductLifecycleBadge } from '@/modules/domains/commerce';

<ProductLifecycleBadge
  status="EOL"
  replacement={{ label: 'EG-4210', href: '/products/eg-4210' }}
  lastOrder="2026-12-31"
/>
```
