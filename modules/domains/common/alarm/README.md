# Alarm components (platform)

One set of alarm components for every source of alarms (NB `docs/concepts/alarm`: the platform's `alarm` module, with IoT devices and sites
as its first source). Shared across verticals, so it lives in `domains/common` (only `common` may be imported sideways).

| File | What |
|---|---|
| `types.ts` | The alarm (source-based: `sourceType`, `sourceLabel`, `sourceId`, `sourceName`, `sourceHref`, `sourceContext`, `facts`), the severities, statuses, timeline kinds, counts, bulk results, assignee options |
| `messages.ts` | Every text in English. The groups and keys are the IoT kit's alarm groups, so the IoT kit hands its own texts over unchanged; where IoT names a device, these name the source |
| `AlarmText.tsx` | `AlarmTextProvider` / `useAlarmText`: texts, locale, time zone; nests; works without a provider |
| `alarm-severity.ts`, `AlarmSeverityBadge.tsx`, `AlarmStatusPill.tsx` | The five severities and three statuses |
| `AlarmEventTimeline.tsx`, `AlarmAssigneeControl.tsx`, `alarm-results.ts` | The timeline with its note box, the assignee control, the words of an action's outcome |
| `adapter.ts` | The alarm adapter (`AlarmApi`: list, get, events, acknowledge, clear, comment, counts, assignment, export, `sources`, `sortKeys`, `liveTopic`, `parseLive`), the list query (`sourceType` filter, `sourceId` scope), capabilities, `matchesAlarm` |
| `AlarmAdapterProvider.tsx` | Gives the views their adapter, live source (`domains/common/live`), capabilities, `notify` and texts |
| `AlarmListView.tsx` | Every alarm the viewer may see: the Source column (the source's name and link, its kind when there are several) and Source filter, count chips, status / severity / assignee filters, search, the host's sortable columns, paging, bulk actions, "Acknowledge all", live arrivals or a 30 s re-read; `scope` for one item's alarms |
| `AlarmDetailHeader.tsx`, `AlarmDetailView.tsx` | One alarm: header and actions, assignee, timeline, the Related panel (the source and its facts), the runbook when the source keeps one |
| `acknowledgeAll.ts`, `alarm-marks.ts` | "Acknowledge all" through the per-id acknowledge; an alarm only moves forward (late live events are ignored) |
| `alarm-bell-state.ts`, `AlarmBellMenu.tsx` | The bell: the counts and latest alarms kept from the live events (`AlarmBellSync`, when the host is asked), `AlarmBellMenu`, `AlarmBellPanel`, `AlarmBellSection`, and the alarms as a source of a host's `NotificationMenu` (`useAlarmBellSource`, `AlarmBellSource`); shown only with `canRead`; each takes `deps` when no provider holds them |

The IoT kit (`domains/iot/alarm/`) re-exports the leaf components at their old paths, and its `AlarmListView`, `AlarmDetailView` and
`AlarmDetailHeader` and its bell are these over the IoT adapter (`iot-alarm-bridge.ts`, `IotAlarmScope.tsx` with `useIotAlarmDeps`): a device is the source (its site where it sits), the IoT texts (its device
words where these name the source) come through `IotAdapterProvider`, so the IoT screens read and behave as before. A host of the platform's alarms
(NB's `alarm` module) maps its API onto `AlarmApi` and renders the views inside `AlarmAdapterProvider`. The showcase runs them on an in-memory
adapter with two sources (`modules/showcase/data/sections/domain-common-alarm.showcase.tsx`).
