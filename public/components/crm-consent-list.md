# ConsentList

- **id:** `crm-consent-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/crm/consent/ConsentList.tsx`
- **status:** stable
- **since:** 2026-12

Consent per channel (e-mail, SMS, call, WhatsApp) and purpose from the append-only ledger, the ledger in a DataTable, and staff entries through the ConfirmDialog.

## Variants

### Staff view with İYS

```tsx
<ConsentList rows={ledger} showIys onRecord={record} onExport={exportProof} />
```

### Read only, nothing recorded

```tsx
<ConsentList rows={[]} channels={['email', 'sms']} />
```

## Full source

```tsx
import { ConsentList } from '@/modules/domains/crm';
<ConsentList rows={ledger} onRecord={record} onExport={exportProof} />
```
