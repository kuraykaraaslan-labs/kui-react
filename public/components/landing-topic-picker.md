# TopicPicker

- **id:** `landing-topic-picker`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/landing/listing/TopicPicker.tsx`
- **status:** stable

Picture tiles a visitor recognises their own work in, each a link that filters the list below; the chosen one is marked aria-current. Six in a row on a wide container, two on a phone; smaller topics follow as chips.

## Variants

### Use cases by topic

```tsx
<TopicPicker topics={topics} activeId={current} more={smallTopics} />
```

### Nothing chosen, three topics

```tsx
<TopicPicker topics={topics.slice(0, 3)} />
```

## Full source

```tsx
import { TopicPicker } from '@/modules/domains/landing/listing/TopicPicker';
<TopicPicker topics={topics} activeId="water" more={[{ label: 'Smart parking', href: '?topic=parking' }]} />
```
