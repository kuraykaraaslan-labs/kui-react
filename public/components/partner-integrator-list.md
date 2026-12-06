# IntegratorList

- **id:** `partner-integrator-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/team/IntegratorList.tsx`
- **status:** stable
- **since:** 2026-12

A distributor’s integrators: level, status, open registrations, the discount passed on, and an invite.

## Variants

### With invite and passed-on discount

```tsx
<IntegratorList integrators={integrators} showPassedOn onInvite={invite} onOpen={openIntegrator} />
```

### Empty

```tsx
<IntegratorList integrators={[]} onInvite={invite} />
```

## Full source

```tsx
import { IntegratorList } from '@/modules/domains/partner';
<IntegratorList integrators={integrators} onInvite={invite} />
```
