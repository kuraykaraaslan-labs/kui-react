# ApplicationTracker

- **id:** `partner-application-tracker`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/application/ApplicationTracker.tsx`
- **status:** stable
- **since:** 2026-12

The company’s application: submitted → under review → decision with dates, a polite live headline, the team’s question with an answer box, the accepted level, the agreement to sign, or the decline reason and the apply-again date.

## Variants

### Information requested (answer it)

```tsx
<ApplicationTracker
  application={{ status: 'information_requested', infoRequest: { question: '…' }, … }}
  onAnswer={async (answer) => api.answer(answer)}
/>
```

### Accepted, agreement pending

```tsx
<ApplicationTracker
  application={{ status: 'agreement_pending', acceptedLevel: { name: 'Registered integrator', discount: 30 }, … }}
  onSignAgreement={openAgreement}
  footer={<PartnerSteps steps={steps} />}
/>
```

### Declined with a visible reason

```tsx
<ApplicationTracker
  application={{ status: 'declined', declineReason: '…', reapplyAfter: '2027-04-20', … }}
  onApplyAgain={startNewApplication}
/>
```

## Full source

```tsx
import { PartnerLevels, PartnerSteps, ApplicationTracker } from '@/modules/domains/partner';
<ApplicationTracker application={application} onAnswer={sendAnswer} onShowHistory={openHistory} />
```
