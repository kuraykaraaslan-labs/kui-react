# modules/domains/partner

Partner programme domain: the levels of a reseller / integrator / distributor programme with their discounts, a
company's application and how it is reviewed, its membership (status, level, review), its team, and for distributors
the integrators that work through them. Generic: no product or company name; every text comes in through props
(`messages`, `labels`) with English defaults.

## Subdirectories

```
application/   ApplicationForm, ApplicationTracker, ApplicationReview (admin), validateApplication
dashboard/     PartnerCompanyHeader (logo upload), PartnerFigures, PartnerProjectList, PartnerRenewalList
levels/        PartnerLevels, LevelProgress, LevelReview (admin), levelReview helpers
membership/    PartnerMembershipCard, MembershipHistory, PartnerStatusBadge
steps/         PartnerSteps
team/          TeamList, IntegratorList
format.ts      money, date, discount and placeholder helpers
status.ts      status labels and tones, the status → tracker step mapping
types.ts       Zod schemas and types
```

## Status lifecycle

`draft → submitted → under_review ⇄ information_requested → accepted | declined`; after an acceptance
`agreement_pending → active ⇄ review_due`, then `suspended` or `ended`. `applicationTrackerSteps` maps a status onto
the tracker's three steps (submitted, review, decision):

| status | submitted | review | decision |
|---|---|---|---|
| draft | current | upcoming | upcoming |
| submitted, under_review | done | current | upcoming |
| information_requested | done | attention (Stepper warning) | upcoming |
| accepted, agreement_pending, active, review_due, suspended, ended | done | done | done |
| declined | done | done | declined (Stepper error) |

## Money and dates

Money is either a host-formatted string or `{ amount, currency }` in major units (formatted with no decimals);
purchase figures carry `currency`, `total`, `threshold` and an optional `label` ("TL"). Date-only strings are shown in
UTC so the day never shifts with the viewer's zone.

## Dashboard figures

The host counts; the components only show. As `kui-partners` counts them: completed projects are deal registrations won
in the year (a distributor's include its integrators'), renewals are partner codes used for a renewal, and the estimated
gain is the list price less the price paid, before VAT. A figure that is left out has no tile. The logo picked in
`PartnerCompanyHeader` goes to the host as a `File`; check and rewrite it on the server, the client check is a courtesy.

## Parity

React-only by design, no kui-ejs or KUInative counterpart. The WordPress member area ports it: kui-wordpress-saas
`kui-partners` (plan: `docs/plans/kui-partners.md` there); keep the status list and the tracker mapping in step.

See [/AGENTS.md](../../../AGENTS.md).
