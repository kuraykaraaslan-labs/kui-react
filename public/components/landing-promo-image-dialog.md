# PromoImageDialog

- **id:** `landing-promo-image-dialog`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/landing/promo/PromoImageDialog.tsx`
- **status:** stable
- **since:** 2026-12

A picture as a popup, as large as the screen allows, on the same overlay as PromoTicketDialog. A second picture for phones (`image.mobileSrc`). With a body or a button, the headline, text and buttons stand under it; without, the picture is alone, and `link` makes it the link. It opens once the picture has loaded and stays shut when it cannot be (`onImageError`). When to open it is the host's decision.

## When to use

A poster, an announcement or a message that is a finished picture, over a public site.

## When NOT to use

Looking at photos (ImageGallery), an event with details and a calendar entry (PromoTicketDialog), text that must be read (Modal).

## Depends on

- `button`

## Accessibility

- WCAG: AA
- ARIA patterns: Dialog (modal), named by the headline and described by the body, Focus trap with Escape

The headline describes the picture unless `image.alt` says otherwise: words drawn in the picture belong there. The focus starts on the panel and returns to where it was on close.

## Design tokens consumed

- `--surface-raised`
- `--text-primary`
- `--text-secondary`
- `--border-focus`

## Variants

### The picture alone

```tsx
<PromoImageDialog open={open} onClose={close} promo={{ headline: 'The platform on every screen', image: { src: '/poster.png' } }} />
```

### With text and buttons

```tsx
<PromoImageDialog open={open} onClose={close} promo={{ headline: '…', body: '…', image: { src: '/poster.png' }, cta: { label: 'See what is new', href: '/new' } }} />
```

## Full source

```tsx
import { PromoImageDialog } from '@/modules/domains/landing';

<PromoImageDialog
  open={open}
  onClose={() => { setOpen(false); remember(promo.id); }}
  promo={{ headline: 'The new office opens at 9', image: { src: '/poster.png', mobileSrc: '/poster-phone.png' } }}
/>
```
