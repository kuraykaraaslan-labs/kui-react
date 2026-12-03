# ProductOrderingTable

- **id:** `commerce-product-ordering-table`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductOrderingTable.tsx`
- **status:** stable
- **since:** 2026-12

The order codes of a product family and what differs between them. Each code has a copy button for quotes and purchase orders; the page's own variant is marked and older variants show their lifecycle.

## Variants

### With attribute columns and a note

```tsx
<ProductOrderingTable variants={variants} columns={columns} current="EG-4210-L1-R" note="…" />
```

### Codes only

```tsx
<ProductOrderingTable variants={variants} />
```

## Full source

```tsx
import { ProductOrderingTable } from '@/modules/domains/commerce';

<ProductOrderingTable
  variants={[{ code: 'EG-4210-L1-R', description: 'Standard', attributes: { wifi: '—' } }]}
  columns={[{ id: 'wifi', label: 'Wi-Fi' }]}
  current="EG-4210-L1-R"
/>
```
