# FlipTiles

- **id:** `flip-tiles`
- **layer:** ui
- **category:** Molecule
- **filePath:** `modules/ui/FlipTiles.tsx`
- **status:** stable
- **since:** 2026-12

A grid of tiles that turn from an icon to their words on hover, keyboard focus or a tap. Columns follow the width of the group's own place. Three sizes: `lg` marks, `sm` marks six to a row, and `card` with the title in front and the text behind. The first time the group comes into view its tiles turn once, one after another (`introduce`).

## When to use

Technologies, skills or services where the icon carries the page and the words are a detail.

## When NOT to use

Content people must compare or read at once (Card, DescriptionList), or tiles that lead somewhere (Card with a link).

## Accessibility

- WCAG: AA
- ARIA patterns: List with focusable items

The words are ordinary text in a list whichever side shows; the icon side is hidden from screen readers. Each tile takes keyboard focus and turns with it. Reduced motion: no introduction, and a tile changes sides without the turn.

## Design tokens consumed

- `--primary`
- `--primary-hover`
- `--primary-fg`
- `--primary-subtle`
- `--secondary-hover`
- `--secondary-fg`
- `--accent-hover`
- `--accent-fg`
- `--surface-base`
- `--surface-sunken`
- `--text-primary`

## Variants

### Large marks

```tsx
<FlipTiles items={[{ icon: faReact, title: 'React', text: 'Interfaces' }, …]} />
```

### Small marks

```tsx
<FlipTiles items={skills} size="sm" introduce={false} />
```

### Cards, one colour each

```tsx
<FlipTiles size="card" items={[{ icon: faServer, title: 'Operations', text: '…', tone: 'secondary' }, …]} />
```

## Full source

```tsx
'use client';
import { FlipTiles } from '@/modules/ui/FlipTiles';
import { faReact } from '@fortawesome/free-brands-svg-icons';

<FlipTiles items={[{ icon: faReact, title: 'React', text: 'Interfaces' }]} />
```
