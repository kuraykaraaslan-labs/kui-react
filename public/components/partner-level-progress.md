# LevelProgress

- **id:** `partner-level-progress`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/levels/LevelProgress.tsx`
- **status:** stable
- **since:** 2026-12

Progress to the next level: purchases per currency against the threshold, certified people against the requirement, the activity checks; a top-level state.

## Variants

### Towards Certified integrator

```tsx
<LevelProgress progress={{ currentLevel, nextLevel, purchases: [{ currency: 'USD', total: 5200, threshold: 7500 }, …], certified: { count: 1, required: 2 }, activity }} />
```

### Top level reached

```tsx
<LevelProgress progress={{ currentLevel: distributor, nextLevel: null, purchases, certified: { count: 6 } }} />
```

## Full source

```tsx
import { LevelProgress } from '@/modules/domains/partner';
<LevelProgress progress={progress} />
```
