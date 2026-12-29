# StatCard

- **id:** `stat-card`
- **layer:** ui
- **category:** Organism
- **filePath:** `modules/ui/StatCard.tsx`
- **status:** stable
- **since:** 2026-05

Compact metric display card with value, label, and optional accent color.

## Design tokens consumed

- `--error`
- `--success`

## Variants

### Variants

```tsx
<StatCard label="Total Users" value={1284} />
<StatCard label="Active"      value={947}  accent="text-success" />
<StatCard label="Transferred" value={38}   accent="text-info" />
<StatCard label="Cancelled"   value={12}   accent="text-error" />
```

### Values as text

```tsx
<StatCard label="Uptime" value="99.98 %" accent="text-success" />
<StatCard label="Longest wait" value="2 min 14 s" />
```

## Full source

```tsx
import { StatCard } from '@/modules/ui/StatCard';

<StatCard label="Total Users" value={1284} />
<StatCard label="Active"      value={947}  accent="text-success" />
<StatCard label="Cancelled"   value={12}   accent="text-error" />
```
