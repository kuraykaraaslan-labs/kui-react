# AlarmListView (all sources)

- **id:** `common-alarm-list-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/common/alarm/AlarmListView.tsx`
- **status:** stable
- **since:** 2026-12

Every alarm the viewer may see, whatever raised it (the platform's `alarm` module): the source of each alarm named and linked, with its kind when there are several and a Source filter; count chips, the status choice, severity and assignee filters, search, the columns the host sorts by, server paging, bulk acknowledge / assign / clear sharing one note, "Acknowledge all", live arrivals on the adapter's live topic or a 30 s re-read without one. With `scope` it is one item's alarms. The IoT kit's AlarmListView is this view over the IoT adapter.

## Variants

### Two sources

```tsx
<AlarmListView hrefs={{ alarm }} />
```

### One work centre's alarms

```tsx
<AlarmListView hrefs={{ alarm }} scope={{ sourceType: 'mes.work_centre', sourceId: workCentreId }} embedded />
```

### Failing adapter

```tsx
<AlarmListView hrefs={{ alarm }} embedded />
```

## Full source

```tsx
<AlarmAdapterProvider api={alarmApi} capabilities={caps} notify={toast}>
  <AlarmListView hrefs={{ alarm: (id) => `/alarms/${id}` }} onQueryChange={toUrl} />
</AlarmAdapterProvider>
```
