# PartnerProjectList

- **id:** `partner-project-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/dashboard/PartnerProjectList.tsx`
- **status:** stable
- **since:** 2026-12

The latest deal registrations with country, status and date; names the integrator that registered one.

## Variants

### With projects

```tsx
<PartnerProjectList projects={projects} onRegister={openForm} />
```

### Empty

```tsx
<PartnerProjectList projects={[]} onRegister={openForm} />
```

## Full source

```tsx
import { PartnerProjectList } from '@/modules/domains/partner';
<PartnerProjectList projects={projects} onRegister={register} />
```
