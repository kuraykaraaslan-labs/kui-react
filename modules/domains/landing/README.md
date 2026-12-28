# modules/domains/landing

Marketing landing page domain — heroes, feature grids, pricing tables, testimonials, FAQs, and other above-the-fold blocks.

## Subdirectories

```
case-study/
faq/
feature/
hero/
how-it-works/
nav/
partner/
pricing/
promo/
stat/
team/
testimonial/
index.ts
types.ts
```

## Parity

NextJS-only, no EJS counterpart, except `NewsletterSignup`: kui-ejs has the same partial at
`modules/domain/landing/newsletter/NewsletterSignup.ejs` and KUInative at `modules/ui/NewsletterSignup.tsx` (owner
2026-12-22, ADR 0003 amendment).

`promo/PromoTicket`, `promo/PromoTicketDialog` (the event ticket) and `promo/PromoImageDialog` (its "Image" look) have a KUI WordPress port: kui-campaigns' popup
placement (`plugin/kui-campaigns/assets/campaigns-render.js`, `campaigns.css`). Keep them in step.

## Conventions

1. `'use client';` at top of every component file.
2. `cn()` from `@/libs/utils/cn`.
3. Named exports only.
4. Shared Tailwind tokens from `app/globals.css`.
5. Icons via `<FontAwesomeIcon>`.
6. Content blocks accept all copy as props — no hardcoded marketing strings.

See [/AGENTS.md](../../../AGENTS.md).
