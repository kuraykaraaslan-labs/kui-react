# ProductSpecTable

- **id:** `commerce-product-spec-table`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductSpecTable.tsx`
- **status:** stable
- **since:** 2026-12

A hardware product's full specification: groups (Cellular, Interfaces, Power…) of label/value rows, one real table per group so screen readers, print and search engines read it as data. Two groups side by side on wide screens.

## Variants

### Two columns

```tsx
<ProductSpecTable groups={groups} columns={2} />
```

### One column, dense

```tsx
<ProductSpecTable groups={groups} dense />
```

## Full source

```tsx
import { ProductSpecTable } from '@/modules/domains/commerce';

<ProductSpecTable
  groups={[
    { title: 'Cellular', rows: [{ label: 'Technology', value: 'LTE Cat-1' }] },
    { title: 'Power', rows: [{ label: 'Input', value: '9–36 V DC' }] },
  ]}
  columns={2}
/>
```
