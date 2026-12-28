# modules/domains/iot

IoT platform domain — device fleet management, telemetry, rulesets, alarms, and workspace components.

## Subdirectories

```
access/     restricted IoT access: TargetAccessPanel ("Who can see this" for a site, asset or device), SubjectAccessPanel (what a member or group can see, with a member's preview), IotAccessView (the page: subject picker + panel), AccessSubjectPicker (NB restricted IoT access)
alarm/      alarm components and views (OD-9: Alarm, five severities; alarm-severity.ts is the one severity table)
asset/      sites and assets: the table page with its asset and map drawers, the tree and pickers, device placement (phase 08; NB iot_asset)
camera/     RecordingTimeline: the day bar of a camera's recordings (footage, gaps, kept clips, event markers, a slider cursor); NB iot_camera phase 10. SnapshotSchedule: a camera's still pictures on a schedule (a switch, every N minutes, Save; the last and next picture, a pause with its reason); NB iot_camera phase 09
api/        the adapter contract, the live contract and IotAdapterProvider (docs/concepts/iot-platform/phases/00)
device/     device components and views (the Log timeline and useDeviceLog; DeviceQuickView, the list's drawer)
pki/        device certificates: status badge, detail card (Renew, Revoke), revoke dialog, recovery request card, the two lists (phase 13; NB iot_pki)
provisioning/ adding a device by the claim code on its screen (ClaimDeviceWizard on QrScanner) and the owner's ReleaseDeviceDialog (NB iot_provisioning 04)
profile/    device profile list, editor and its sections (online rule, auth modes, transport policy, topic schemes, rate limits, key schemas)
ruleset/
settings/   a device's settings from its own manifest (the Settings tab, SettingsForm, firewall / Wi-Fi / LTE hints, baselines, bulk jobs; phase 12); settings-form-model.ts, the form model as data, replayed against the contract fixtures of NB phase 88 MQ11.14 (contracts/); WriteValueForm + write-value-model.ts, "Write a value" for a device that manages itself (a point through writePoints, a setting as its section's desired change; RpcSendPanel/RpcConsoleView `writeValue`, NB phase 88, owner 2026-12-14)
telemetry/
types/      platform entities, one file per entity (access.ts, alarm.ts, alarm-rule.ts, asset.ts, device.ts, profile.ts, rpc.ts); ../types.ts re-exports them
workspace/
format.ts   relative / absolute time helpers
messages.ts every text of the kit's components, the `access` section included (IotMessagesInput for a host's translations)
index.ts
types.ts
```

Views (`DeviceListView`, `DeviceDetailView`, `AlarmListView`, `AlarmDetailView`, `AlarmBellMenu`, `RpcConsoleView`, `DeviceProfileListView`,
`DeviceProfileEditorView`, `AlarmRuleSetEditor`, `RpcCommandCatalogEditor`, `AssetsView`, `AssetDrawer`, `DevicePlacementPanel`, `IotAccessView`,
`TargetAccessPanel`, `SubjectAccessPanel`) read only through the adapter of
the nearest `IotAdapterProvider`; leaf components take data and callbacks (`DeviceQuickView` is opened by `DeviceListView` on a row
click, its device kept in the host's URL through `onQueryChange(query, how)` / `initialQuery.device`). Vendored into next-boilerplate's IoT kit
(`modules/iot_device_profile/ui/kui/iot/`), so they import generic pieces from `modules/ui` only and never the vertical's
`types.ts` barrel (it pulls the rule editor in).

The alarm list, detail page, header and bell (with its state, `alarm-bell-state.ts`) are the platform's (`domains/common/alarm`, NB docs/concepts/alarm 03) over the IoT adapter: `alarm/iot-alarm-bridge.ts`
maps the IoT alarm API onto the platform's alarm adapter (a device is the source, its site where the source sits; what raised an alarm and its topic are its facts; queries go both
ways, `deviceId` ↔ the scope, the `device` sort ↔ `source`) and the IoT texts onto the platform's (its device words where the platform names the
source), and `alarm/IotAlarmScope.tsx` gives the platform's `AlarmAdapterProvider` what the nearest
`IotAdapterProvider` has (`useIotAlarmDeps` hands the same to the bell's hooks). The IoT views keep their
props, table and test ids and words. The live contract (`IotLive` = `domains/common/live`) and the list-table helpers (`domains/common/list-table.ts`) live in
`domains/common` too, so a copy of the kit takes `domains/common/{alarm,live,list-table.ts,format.ts}` with it.

The list views (`DeviceListView`, `DeviceProfileListView`, `AlarmListView`, `AssetsView`, the asset drawer's devices, `PlaceDevicesDialog`) draw their search,
filters, sorting, rows per page and pagination with the DataTable's own toolbar (`mode="manual"`): the old selects are fields of its
Filters panel (the alarm status is a toolbar choice), a column the host can order by is `sortable` and the adapter query carries
`sort` (`IotListSort`, one column; `DEVICE_SORT_KEYS`, `PROFILE_SORT_KEYS`, `ALARM_SORT_KEYS`, `ASSET_SORT_KEYS`) and `pageSize`. Never put a
`SearchBar`, a filter `Select` or a `Pagination` beside a DataTable. `api/list-table.ts` maps between the table and the adapter query and
reads / writes a host URL's `sort` and `size`.

`DeviceListView`'s header takes the host's actions beside "New device": `addChoices` (more ways to add a device, e.g. claiming a
vendor's device with the code on its screen, offered in the New device drawer before "Other device", the create form),
`renderQuarantine` (the host's approval view of the quarantined devices, opened in a drawer by "Awaiting approval (n)", which then
replaces the "Quarantined (n)" quick filter) and `moreActions` (a "⋯" menu). The kit stays free of the host's modules: the host draws
those views.

## Restricted access

`access/` draws who may see which IoT sites, assets and devices through the optional `adapter.access` (`IotAccessApi`: `listGrants`,
`createGrant`, `deleteGrant`, `effective`, `searchSubjects`; the host merges its members and groups in the subject search). A grant on
an asset opens it and everything below it; members whose role sees everything and members of the Full IoT view group see all without
one. Writes (Give access, Add a site or asset, Add a device, Remove) are offered only with the `canManageAccess` capability; without it
the lists are read-only. Without `adapter.access` the access components draw nothing.

## Rule chain editor

`ruleset/` holds the rule chain editor, its block catalog, param forms, undo, groups, flows that run each other, validation and the
import / export formats. See [ruleset/README.md](ruleset/README.md).

## Parity

NextJS-only, no EJS counterpart.

## Conventions

1. `'use client';` at top of every component file.
2. `cn()` from `@/libs/utils/cn`.
3. Named exports only.
4. Shared Tailwind tokens from `app/globals.css`.
5. Icons via `<FontAwesomeIcon>`.
6. Id/Status types reused from `@/modules/domains/common`.

See [/AGENTS.md](../../../AGENTS.md).
