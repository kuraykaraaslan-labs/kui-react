# app/theme/commerce

E-commerce theme demo — product listing/detail, cart, and orders pages. Wires `modules/domains/commerce/`.

`catalog/[slug]` is the B2B / industrial catalogue product page: key facts, grouped specifications, documents, order codes, certifications and lifecycle, with a sticky section menu over one long page (no tabs) and a quote request instead of a price and cart. Sample: `/theme/commerce/catalog/eg-4210-industrial-4g-iot-gateway` (`catalog/catalog.data.ts`, an invented product).

## Files

```
cart/
catalog/
commerce.data.ts
layout.tsx
orders/
page.tsx
products/
```

## Parity

NextJS-only, no EJS counterpart.

## Conventions

1. `layout.tsx` is `'use client'`; pages default to Server Components.
2. Sample data in `commerce.data.ts` — passed in as props.
3. Dynamic product/order routes use `generateStaticParams`.
4. Compose `@/modules/domains/commerce/` + `@/modules/ui/` + `@/modules/app/`; no in-theme duplicates.
5. `cn()` from `@/libs/utils/cn`; tokens from `app/globals.css`; icons via `<FontAwesomeIcon>`.
6. `<main id="main-content">` in layout for skip-link a11y.

See [/AGENTS.md](../../../AGENTS.md).
