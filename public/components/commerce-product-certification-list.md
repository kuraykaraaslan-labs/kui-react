# ProductCertificationList

- **id:** `commerce-product-certification-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/commerce/product/ProductCertificationList.tsx`
- **status:** stable
- **since:** 2026-12

The marks and approvals a product carries (CE, RoHS, FCC…), each with its scope, issuer, date and a link to the certificate. Badges for the top of the page, cards for the full section.

## Variants

### Badges

```tsx
<ProductCertificationList certifications={certs} variant="badges" />
```

### Cards

```tsx
<ProductCertificationList certifications={certs} />
```

## Full source

```tsx
import { ProductCertificationList } from '@/modules/domains/commerce';

<ProductCertificationList certifications={certs} variant="badges" />
<ProductCertificationList certifications={certs} />
```
