# AssistantAskBox

- **id:** `assistant-ask-box`
- **layer:** ui
- **category:** Organism
- **filePath:** `modules/ui/AssistantLauncher/AssistantAskBox.tsx`
- **status:** stable

The assistant's composer on the page itself: a large box where a visitor describes the problem in plain words, with example questions that fill it. Sending calls `onAsk` with the text; the page hands it to its AssistantLauncher, which answers in the panel, so consent, limits and the quote flow stay in one place. Enter sends, Shift+Enter breaks the line; every string from `messages`.

## Variants

### With examples

```tsx
<AssistantAskBox onAsk={handOver} examples={examples} note={note} />
```

### Own words, no examples

```tsx
<AssistantAskBox onAsk={handOver} messages={{ label: 'Describe the fault', submit: 'Find a cause' }} />
```

## Full source

```tsx
<AssistantAskBox onAsk={(text) => { setOpen(true); ask(text); }} examples={examples} note="Our team sees the suggestion too." />
```
