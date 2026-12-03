# ProductKeyFacts

- **id:** `commerce-product-key-facts`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductKeyFacts.tsx`
- **status:** stable
- **since:** 2026-12

The four to six numbers a B2B buyer checks first (network, interfaces, temperature range, protection) as a strip of tiles under a product title. Value large, label small; two tiles per row on a phone.

## Variants

### Two columns (beside a gallery)

```tsx
<ProductKeyFacts facts={facts} columns={2} />
```

### Four columns (full width)

```tsx
<ProductKeyFacts facts={facts} columns={4} />
```

## Full source

```tsx
import { ProductKeyFacts } from '@/modules/domains/commerce';

<ProductKeyFacts
  facts={[
    { label: 'Cellular', value: '4G LTE Cat-1' },
    { label: 'Serial', value: 'RS485 + RS232' },
  ]}
  columns={2}
/>
```
