# LevelReview

- **id:** `partner-level-review`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/levels/LevelReview.tsx`
- **status:** stable
- **since:** 2026-12

Admin: a partner’s twelve-month figures, current and suggested level, and the decision (keep, up, down) with a note.

## Variants

### Suggested up

```tsx
<LevelReview review={{ currentLevelKey: 'registered', suggestedLevelKey: 'certified', purchases, certified, activity }} levels={levels} onDecide={decide} />
```

### Keep (no suggestion)

```tsx
<LevelReview review={{ currentLevelKey: 'registered', suggestedLevelKey: 'registered', … }} levels={levels} onDecide={decide} />
```

## Full source

```tsx
import { LevelReview } from '@/modules/domains/partner';
<LevelReview review={review} levels={levels} onDecide={decide} />
```
