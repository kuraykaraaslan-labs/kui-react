# CareersSection

- **id:** `landing-careers`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/landing/careers/CareersSection.tsx`
- **status:** stable
- **since:** 2026-11

Open positions with team, place, contract and an apply link, a team filter and an open application.

## Variants

### Two teams

```tsx
<CareersSection title="Work with us" roles={roles} generalHref="/contact" />
```

### No open roles, general application

```tsx
<CareersSection title="Careers" roles={[]} generalHref="/contact" />
```

## Full source

```tsx
import { CareersSection } from '@/modules/domains/landing/careers/CareersSection';
<CareersSection title="Work with us" roles={roles} generalHref="/contact" />
```
