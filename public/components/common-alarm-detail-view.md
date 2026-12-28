# AlarmDetailView (all sources)

- **id:** `common-alarm-detail-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/common/alarm/AlarmDetailView.tsx`
- **status:** stable
- **since:** 2026-12

One alarm, whatever raised it: the header with acknowledge and clear (optimistic, rolled back with a toast on refusal), its assignee, the timeline with a note box, and a Related panel with what it is about and the source's own facts (linked where they name a page, identifiers as code). A runbook drawer shows when the source keeps runbooks. The IoT kit's AlarmDetailView is this view over the IoT adapter.

## Variants

### A work centre's alarm

```tsx
<AlarmDetailView alarmId="al-2" sourceIcon={faGears} />
```

### A device's alarm, with its runbook

```tsx
<AlarmDetailView alarmId="al-1" />
```

### Not readable

```tsx
<AlarmDetailView alarmId="missing" />
```

## Full source

```tsx
<AlarmAdapterProvider api={alarmApi} capabilities={caps}>
  <AlarmDetailView alarmId={id} onNavigate={router.push} sourceIcon={faGears} />
</AlarmAdapterProvider>
```
