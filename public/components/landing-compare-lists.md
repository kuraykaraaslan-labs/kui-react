# CompareLists

- **id:** `landing-compare-lists`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/landing/feature/CompareLists.tsx`
- **status:** stable

Two short lists side by side, how a job is done today (crosses, muted) and with the product (ticks, primary colour). Sells the result instead of the parts; stacks on a narrow container.

## Variants

### Today / with us

```tsx
<CompareLists before={{ label: 'Today', items: today }} after={{ label: 'With us', items: withUs }} />
```

### Lists of different length

```tsx
<CompareLists before={{ label: 'By hand', items: byHand }} after={{ label: 'Automatic', items: automatic }} />
```

## Full source

```tsx
import { CompareLists } from '@/modules/domains/landing/feature/CompareLists';
<CompareLists before={{ label: 'Today', items: ['Someone drives out to read the meter'] }} after={{ label: 'With us', items: ['Every reading on one screen'] }} />
```
