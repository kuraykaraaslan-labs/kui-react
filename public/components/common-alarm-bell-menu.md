# AlarmBellMenu (all sources)

- **id:** `common-alarm-bell-menu`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/common/alarm/AlarmBellMenu.tsx`
- **status:** stable
- **since:** 2026-12

The platform's alarm bell over every alarm the viewer may see: the count of OPEN alarms (its dot in the colour of the worst one), the latest alarms with their source and where it sits, inline Acknowledge, Acknowledge all (behind a confirmation with an optional note) and View all. Counts and list follow the adapter's live topic without asking the host again, or re-read every 60 s without one; nothing shows for a viewer without `canRead`. In a host that already has a bell, useAlarmBellSource puts the alarms into its NotificationMenu's one list. The IoT kit's AlarmBellMenu is this bell over the IoT adapter.

## Variants

### Two sources

```tsx
<AlarmBellMenu hrefs={hrefs} />
```

### One bell, one list: the alarms are items of the notification menu

```tsx
const alarms = useAlarmBellSource({ hrefs, onNavigate: router.push });
<NotificationMenu items={notifications} sources={alarms ? [alarms] : []} />
```

## Full source

```tsx
<AlarmAdapterProvider api={alarmApi} capabilities={{ canRead, canAcknowledge }}>
  <AlarmBellMenu hrefs={{ alarms: '/alarms', alarm: (id) => `/alarms/${id}` }} onNavigate={router.push} />
</AlarmAdapterProvider>
```
