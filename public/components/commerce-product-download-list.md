# ProductDownloadList

- **id:** `commerce-product-download-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductDownloadList.tsx`
- **status:** stable
- **since:** 2026-12

A product's documents in one list (datasheet, quick start, manual, firmware, software, drawings, certificates). Each row names its kind, format, size, version, language and date before the click; the whole row is the link.

## Variants

### Grouped by kind

```tsx
<ProductDownloadList documents={documents} grouped />
```

### One list

```tsx
<ProductDownloadList documents={documents} />
```

## Full source

```tsx
import { ProductDownloadList } from '@/modules/domains/commerce';

<ProductDownloadList
  documents={[
    { id: 'ds', kind: 'DATASHEET', title: 'Datasheet', href: '/ds.pdf', format: 'PDF', size: '1.2 MB' },
  ]}
  grouped
/>
```
