# PartnerLevels

- **id:** `partner-levels`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/levels/PartnerLevels.tsx`
- **status:** stable
- **since:** 2026-12

The programme levels side by side: name, discount, requirements and benefits; current level highlighted, accepted level marked.

## Variants

### The programme (public)

```tsx
<PartnerLevels
  levels={levels}
  renderAction={(l) => <Button variant="outline" size="sm" fullWidth>Apply</Button>}
/>
```

### A partner: current and accepted level, requirement checks

```tsx
<PartnerLevels levels={levels} current="certified" accepted="registered" />
```

## Full source

```tsx
import { PartnerLevels, PartnerSteps, ApplicationTracker } from '@/modules/domains/partner';
<PartnerLevels levels={levels} current="certified" accepted="registered" />
```
