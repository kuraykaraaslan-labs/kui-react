# DealCard

- **id:** `crm-deal-card`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/crm/pipeline/DealCard.tsx`
- **status:** stable
- **since:** 2026-12

One deal: company, value, expected close, owner, next step, quote, next activity with its state, priority stars, partner of a registered deal, tags and the idle mark.

## Variants

### Open deal with next step

```tsx
<DealCard deal={deal} stage={stage} showProbability onOpen={open} />
```

### Idle too long, partner deal

```tsx
<DealCard deal={{ …deal, partner: 'Nordwind Distribution', idleDays: 11 }} stage={{ rottingDays: 10, … }} />
```

### Board card: quote, next activity, priority stars

```tsx
<DealCard
  variant="board"
  deal={{ …deal, priority: 2, quote: { number: 'Q-2026-0007', version: 1, status: 'draft' }, nextActivity: { kind: 'call', subject: 'Call back', dueAt: '2026-12-16' } }}
  stage={stage}
  now={serverNow}
  onPriorityChange={(deal, priority) => save(deal.id, priority)}   // the chosen star again gives 0
/>
```

## Full source

```tsx
import { DealCard } from '@/modules/domains/crm';
<DealCard deal={deal} stage={stage} />
```
