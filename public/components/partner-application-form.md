# ApplicationForm

- **id:** `partner-application-form`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/application/ApplicationForm.tsx`
- **status:** stable
- **since:** 2026-12

The partner application: apply as integrator or distributor, then the programme’s questions (text, textarea, select, checkbox, file) with validation, save draft and submit.

## Variants

### Empty (press Send to see the messages)

```tsx
<ApplicationForm questions={questions} onSubmit={send} onSaveDraft={saveDraft} />
```

### Distributor, prefilled, submitting

```tsx
<ApplicationForm questions={questions} initialApplyingAs="distributor" initialAnswers={draft} submitting />
```

## Full source

```tsx
import { ApplicationForm } from '@/modules/domains/partner';
<ApplicationForm questions={questions} onSubmit={send} onSaveDraft={saveDraft} />
```
