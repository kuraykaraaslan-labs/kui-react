# PartnerSteps

- **id:** `partner-steps`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/steps/PartnerSteps.tsx`
- **status:** stable
- **since:** 2026-12

The steps of becoming a partner (Sign → Train → Register → Grow), each done, current or upcoming. Built on Stepper.

## Variants

### Horizontal, just accepted

```tsx
<PartnerSteps steps={[
  { key: 'sign', label: 'Sign', state: 'done' },
  { key: 'train', label: 'Train', state: 'current' },
  { key: 'register', label: 'Register' },
  { key: 'grow', label: 'Grow' },
]} />
```

### Vertical, growing

```tsx
<PartnerSteps steps={steps} orientation="vertical" />
```

## Full source

```tsx
import { PartnerLevels, PartnerSteps, ApplicationTracker } from '@/modules/domains/partner';
<PartnerSteps steps={steps} />
```
