# ApplicationReview

- **id:** `partner-application-review`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/application/ApplicationReview.tsx`
- **status:** stable
- **since:** 2026-12

Admin: the application’s answers and the decision: accept at a level, decline with a reason (shown or not) and an apply-again date, or ask for information.

## Variants

### Distributor applicant (try each decision)

```tsx
<ApplicationReview application={application} questions={questions} levels={levels} suggestedLevelKey="distributor" onDecide={decide} />
```

### Read only

```tsx
<ApplicationReview application={application} questions={questions} levels={levels} readOnly />
```

## Full source

```tsx
import { ApplicationReview } from '@/modules/domains/partner';
<ApplicationReview application={application} questions={questions} levels={levels} onDecide={decide} />
```
