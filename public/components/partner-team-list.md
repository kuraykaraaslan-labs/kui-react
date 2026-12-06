# TeamList

- **id:** `partner-team-list`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/partner/team/TeamList.tsx`
- **status:** stable
- **since:** 2026-12

The company’s people: name, e-mail, portal role (partner admin / member) and certification, with add / remove requests.

## Variants

### Partner admin (with requests)

```tsx
<TeamList people={people} currentPersonId={me.id} onRequestAdd={requestAdd} onRequestRemove={requestRemove} />
```

### Member (read only)

```tsx
<TeamList people={people} />
```

## Full source

```tsx
import { TeamList } from '@/modules/domains/partner';
<TeamList people={people} onRequestAdd={add} onRequestRemove={remove} />
```
