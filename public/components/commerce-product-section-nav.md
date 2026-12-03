# ProductSectionNav

- **id:** `commerce-product-section-nav`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductSectionNav.tsx`
- **status:** stable
- **since:** 2026-12

The sticky in-page menu of a long product page. Plain anchor links to sections that are all on the page (nothing hidden behind tabs, so it reads, prints and indexes as one document); the section in view is marked as it scrolls.

## Variants

### Six sections

```tsx
<ProductSectionNav sections={sections} top={64} />
```

### Two sections

```tsx
<ProductSectionNav sections={sections.slice(0, 2)} />
```

## Full source

```tsx
import { ProductSectionNav } from '@/modules/domains/commerce';

<ProductSectionNav
  sections={[{ id: 'overview', label: 'Overview' }, { id: 'specifications', label: 'Specifications' }]}
  top={64}
/>
```
