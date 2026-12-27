# modules/domains/commerce/request

Requests a signed-in person sends to the team from their account: the quote request and any other kind a host adds
(a partner's deal registration, a booking…). Generic: every text comes in through `messages` with English defaults;
the kind's fields, its own statuses and their labels come from the host.

| Component | What it shows |
|---|---|
| `RequestList` | "Waiting for your confirmation" (cards with Confirm / Reject, accessible names per request) and "Your requests" (cards, or the empty text) |
| `RequestCard` | title and `RequestStatusBadge`, kind · date · protection, the fields as a `DescriptionList`, the products, the history as a `Timeline` in a `<details>` |
| `RequestForm` | "New: {kind}" with the kind's fields (text, textarea, email, tel, country (`CountrySelector`), number, checkbox), an error summary (`role="alert"`), the "add my quote basket" choice, Send |
| `RequestStatusBadge` | a status with its tone |

Statuses every kind has: `new`, `progress`, `quoted`, `won`, `lost`; a kind with a first confirmer adds `awaiting`
(first) and `rejected`; a kind's own (`approved`, `expired`…) come with their label and tone. `validateRequest` uses
the host's rules (required, consent, e-mail, phone of 6–15 digits, two-letter country, number).

## Parity

React-only. The WordPress port is kui-wordpress-saas `kui-cart` (member area "My requests", `src/Member.php`,
`assets/cart.css`); keep the statuses and the markup in step. Demo: `/theme/partner/deals`.

See [/AGENTS.md](../../../../AGENTS.md).
