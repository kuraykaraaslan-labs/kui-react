# WorldMap

- **id:** `world-map`
- **layer:** ui
- **category:** Molecule
- **filePath:** `modules/ui/WorldMap/index.tsx`
- **status:** beta
- **since:** 2026-12

A choropleth of the world as inline SVG (Natural Earth 1:110m, public domain, via world-atlas; Equal Earth projection, no Antarctica; small countries as dots). Countries are filled on a one-hue sequential scale in five classes (square-root by default, so one big country does not flatten the rest), countries without data in a neutral fill. Hover or focus shows the country name (Intl.DisplayNames), value and share of the total; countries with data are focusable (buttons with `onCountryClick`), and a visually hidden table lists them. Scales to its container; light and dark through tokens.

## Accessibility

- WCAG: AA
- ARIA patterns: img, button, table

Each country with data is a focusable role="img" (role="button" with aria-pressed when clickable) named "Country: value, share"; the tooltip follows focus; a visually hidden table repeats every value.

## Design tokens consumed

- `--chart-1`
- `--surface-raised`
- `--border`
- `--border-focus`
- `--text-primary`
- `--text-secondary`

## Variants

### Visitors by country

```tsx
<WorldMap values={visitors} locale="en-US" label="Visitors by country" valueLabel="Visitors" />
```

### Clickable, one country picked

```tsx
<WorldMap values={visitors} selected={picked} onCountryClick={setPicked} />
```

### Translated, linear scale, another colour

```tsx
<WorldMap values={views} locale="de-DE" scale="linear" color="var(--chart-2)" messages={{ noData: 'Keine Daten', share: 'Anteil' }} />
```

## Full source

```tsx
'use client';
import { WorldMap } from '@/modules/ui/WorldMap';

<WorldMap values={{ tr: 4820, de: 1630, us: 1210 }} locale="en-US" label="Visitors by country" valueLabel="Visitors" />
```
