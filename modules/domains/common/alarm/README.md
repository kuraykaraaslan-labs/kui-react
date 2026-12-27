# Alarm components (platform)

One set of alarm components for every source of alarms (NB `docs/concepts/alarm`: the platform's `alarm` module, with IoT devices and sites
as its first source). Shared across verticals, so it lives in `domains/common` (only `common` may be imported sideways).

| File | What |
|---|---|
| `types.ts` | The alarm (source-based: `sourceType`, `sourceLabel`, `sourceId`, `sourceName`, `sourceHref`, `facts`), the severities, statuses, timeline kinds, counts, bulk results, assignee options |
| `messages.ts` | Every text in English. The groups and keys are the IoT kit's alarm groups, so the IoT kit hands its own texts over unchanged; where IoT names a device, these name the source |
| `AlarmText.tsx` | `AlarmTextProvider` / `useAlarmText`: texts, locale, time zone; nests; works without a provider |
| `alarm-severity.ts`, `AlarmSeverityBadge.tsx`, `AlarmStatusPill.tsx` | The five severities and three statuses |
| `AlarmEventTimeline.tsx`, `AlarmAssigneeControl.tsx`, `alarm-results.ts` | The timeline with its note box, the assignee control, the words of an action's outcome |

The IoT kit (`domains/iot/alarm/`) re-exports these at their old paths, and `IotAdapterProvider` hands its texts (the kit's English and the
host's translations of its alarm groups) to `AlarmTextProvider`, so the IoT screens read as before. The list, detail and bell views move here
next (NB alarm 03.2, 03.3), the IoT ones becoming those views over the IoT sources.
