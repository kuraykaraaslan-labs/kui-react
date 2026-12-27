# TypingText

- **id:** `typing-text`
- **layer:** ui
- **category:** Atom
- **filePath:** `modules/ui/TypingText.tsx`
- **status:** stable
- **since:** 2026-12

A line whose last words are typed, held, erased and replaced by the next phrase. The line keeps room for its longest phrase, so nothing below moves. The server renders the first phrase as plain text; screen readers and reduced motion keep it. Pointing at the line or `paused` stops it; `loop={false}` ends on the last phrase.

## When to use

One headline of a personal or marketing page that names several things one after another.

## When NOT to use

Text people must read in full (list the phrases instead), more than one line on a page, or streamed answers (ChatThread `pending`).

## Accessibility

- WCAG: AA
- ARIA patterns: Decorative motion (aria-hidden) beside steady text

Screen readers get the first phrase only. Reduced motion shows it without typing. It moves for longer than 5 seconds, so WCAG 2.2.2 wants a way to stop it: wire `paused` to a visible pause control, or use `loop={false}` with few phrases.

## Design tokens consumed

- `--primary`

## Variants

### Headline

```tsx
<TypingText as="h1" className="text-3xl font-bold" before="I build " words={['SaaS platforms', 'IoT systems', 'BIM automation']} />
```

### Once, with its own colour

```tsx
<TypingText as="p" before="Ready for " words={['a sketch', 'a prototype', 'production']} after="." loop={false} wordClassName="text-secondary" />
```

### Paused

```tsx
<TypingText as="p" before="I build " words={words} paused={paused} />
```

## Full source

```tsx
'use client';
import { TypingText } from '@/modules/ui/TypingText';

<TypingText as="h1" before="I build " words={['SaaS platforms', 'IoT systems', 'BIM automation']} />
```
