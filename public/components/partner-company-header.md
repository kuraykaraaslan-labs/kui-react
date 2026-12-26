# PartnerCompanyHeader

- **id:** `partner-company-header`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/dashboard/PartnerCompanyHeader.tsx`
- **status:** stable
- **since:** 2026-12

Who the partner is: logo or initial, type, status, country and website. The partner admin adds, changes or removes the logo (JPEG, PNG, WebP).

## Variants

### Partner admin (can add a logo)

```tsx
<PartnerCompanyHeader company={company} onLogoSave={saveLogo} onLogoRemove={removeLogo} />
```

### On the account overview (read only, with an action)

```tsx
<PartnerCompanyHeader company={company} action={<Button variant="outline" size="sm">Partner portal</Button>} />
```

## Full source

```tsx
import { PartnerCompanyHeader } from '@/modules/domains/partner';
<PartnerCompanyHeader company={company} onLogoSave={save} onLogoRemove={remove} />
```
