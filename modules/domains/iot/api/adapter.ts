import type {
  Alarm, AlarmAssigneeOption, AlarmBulkResult, AlarmCounts, AlarmEvent, AlarmSeverity, AlarmStatus,
} from '../types/alarm';
import type {
  AttributeEntry, AttributeScope, CredentialType, DeviceConnectionEvent, DeviceConnectionInfo, DeviceCredential, DeviceLogEntry, DeviceLogSource,
  DeviceRecord, DeviceRegistryStatus, DeviceStatePatch, IssuedSecret,
} from '../types/device';
import type { RpcCatalogCommand, RpcCommand, RpcCommandInput, RpcCommandTemplate, RpcRequest, RpcSendInput, RpcStatus } from '../types/rpc';
import type {
  BindableCommand, BindableKind, CommandBinding, CommandBindingInput, CommandBindingProblem, CommandBindingState, CommandBindingTargetType, ControlSendBody,
  ControlSendResult, ControlTier, EntityControlsView,
} from '../types/rpc';
import type {
  DeviceProfile, DeviceProfileInput, DeviceProfileUsage, IssuedProvisionKey, OnlineRule, ProfileKeyUsage, ProfileTemplate, ProfileTransport, ProfileTransportOption, ProvisionKey, ProvisioningInfo,
  ProvisioningSettings, ProvisionStrategy, TemplateUpdate,
} from '../types/profile';
import type { ListSort } from '../../common/list-table';
import type { AlarmRuleDefinition, AlarmRuleRecord } from '../types/alarm-rule';
import type {
  AssetInput, AssetNode, AssetRecord, AssetRow, AssetSummary, AssetRelation, AssetRelationInput, AssetWatchHandlers, DevicePlacement, PlacedDevice, RelationEntityType,
} from '../types/asset';
import type { IotAccessGrant, IotAccessGrantInput, IotAccessGrantQuery, IotAccessSubject, IotEffectiveAccess } from '../types/access';

/*
 * The IoT adapter contract (docs/concepts/iot-platform/phases/00-api-adapter-layer.md §0.2): every IoT view reads and writes
 * through it, so a host (NB) injects real fetchers and the demo runs on an in-memory store. Only the methods the device and
 * alarm screens need are here (phases 01 and 03); later phases add theirs.
 *
 * Every sub-interface is optional: a host provides the parts its modules own (NB's `iot_device` the devices, `iot_alarm`
 * the alarms) and nested `IotAdapterProvider`s merge them. Naming between the host and these types (NB "resolve" =
 * kui-react "clear", NB payloads → `Alarm`) is mapped inside the adapter, never in a component.
 */

export type Page<T> = { items: T[]; total: number };

/** `stale`: the record changed since the view read it (an edit sent with an older `expectedVersion`); the view offers to reload. */
export type IotApiErrorCode =
  | 'not_found' | 'forbidden' | 'conflict' | 'stale' | 'validation' | 'rate_limited' | 'timeout' | 'unavailable' | 'unknown';

/** What an adapter throws; views map the code to an error state, a field error or a toast. */
export class IotApiError extends Error {
  readonly code: IotApiErrorCode;
  readonly fieldErrors?: Record<string, string>;
  readonly retryAfterMs?: number;
  /** What the host said about the refusal beyond its words (the records it names: a place refused for devices that no longer exist carries their ids as `deviceIds`). */
  readonly details?: Record<string, unknown>;
  constructor(code: IotApiErrorCode, message: string, extra: { fieldErrors?: Record<string, string>; retryAfterMs?: number; details?: Record<string, unknown> } = {}) {
    super(message);
    this.name = 'IotApiError';
    this.code = code;
    this.fieldErrors = extra.fieldErrors;
    this.retryAfterMs = extra.retryAfterMs;
    this.details = extra.details;
  }
}

/** The message of anything an adapter threw (an `IotApiError`, an `Error`, else the fallback). */
export function errorMessage(e: unknown, fallback: string): string {
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}

/**
 * A list's order: one column of the view and its direction (the views sort by one column at a time). Absent: the host's own
 * order (devices by name, profiles the default first, alarms newest first). A host maps the key onto its own sort field and
 * refuses a key it cannot sort by.
 */
export type IotListSort<K extends string = string> = ListSort<K>;

// ── devices ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type DeviceOnlineFilter = 'online' | 'offline' | 'last_seen';

/** The device list's sortable columns. */
export const DEVICE_SORT_KEYS = ['name', 'connection', 'lastSeen'] as const;
export type DeviceSortKey = (typeof DEVICE_SORT_KEYS)[number];

export type DeviceListQuery = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: IotListSort<DeviceSortKey>;
  profileId?: string;
  online?: DeviceOnlineFilter;
  status?: DeviceRegistryStatus;
  gateway?: boolean;
  /** The device open in the quick view (`?device=` in a host's URL). Not a filter: `list` never receives it. */
  device?: string;
};

export type NewDeviceInput = {
  name: string;
  label?: string | null;
  profileId?: string;
  isGateway?: boolean;
};

/**
 * The fields of a device an operator edits in place (the Edit drawer of the device page and of the list); `null` clears a label, a type
 * or the additional info. `status` moves between `ACTIVE` and `DISABLED` only (a quarantined device is approved through `activate`).
 */
export type UpdateDeviceInput = {
  name?: string;
  label?: string | null;
  type?: string | null;
  profileId?: string;
  status?: 'ACTIVE' | 'DISABLED';
  additionalInfo?: Record<string, unknown> | null;
};

export type CreatedDevice = {
  device: DeviceRecord;
  credential: DeviceCredential | null;
  /** Shown once: the view never stores it (no storage, no state outside the open dialog). */
  secret: IssuedSecret | null;
};

/** One page of a device's log, newest first; `source` narrows it to the connection log or to the audited changes. */
export type DeviceLogQuery = { page: number; pageSize: number; source?: DeviceLogSource };

/**
 * A page of the log. `auditAvailable` false: the host could not read the audited changes this time (its audit log is off or did not
 * answer), so the page holds connection entries only and the view says so instead of "No changes yet" (NB 41-ui-fixes/22 4.1).
 * `maxDepth`: the deepest entry the host reads (page × pageSize); past it "Load more" is not offered (6.2).
 */
export type DeviceLogPage = Page<DeviceLogEntry> & { auditAvailable?: boolean; maxDepth?: number };

/** What else a device's delete removes, for its confirm (NB 41-ui-fixes/22 2.2). `null`: the host could not count it. */
export type DeviceDeleteImpact = { readingBindings?: number | null };

export interface IotDevicesApi {
  list(query: DeviceListQuery, signal?: AbortSignal): Promise<Page<DeviceRecord>>;
  get(deviceId: string, signal?: AbortSignal): Promise<DeviceRecord>;
  create?(input: NewDeviceInput): Promise<CreatedDevice>;
  remove?(deviceId: string): Promise<void>;
  /** Edits a device (only the sent fields change); answers the device as it is now. Absent when the host cannot edit. */
  update?(deviceId: string, patch: UpdateDeviceInput): Promise<DeviceRecord>;
  /** OD-1: quarantined → active (single and bulk, at most 100). Absent when the host has no provisioning. */
  activate?(deviceIds: string[]): Promise<{ activated: number }>;
  /** The connection log alone. Kept for hosts without `log`: the Log tab then shows connection entries only. */
  connections(deviceId: string, query: { page: number; pageSize: number }, signal?: AbortSignal): Promise<Page<DeviceConnectionEvent>>;
  /** The device's log: its connection log and its audited changes merged, newest first (the Log tab, the quick view's recent lines). */
  log?(deviceId: string, query: DeviceLogQuery, signal?: AbortSignal): Promise<DeviceLogPage>;
  /** What a delete removes with the device (its reading bindings), asked when the delete confirm opens. */
  deleteImpact?(deviceId: string, signal?: AbortSignal): Promise<DeviceDeleteImpact>;
  /** How many devices wait for activation (the "Quarantined (n)" quick filter). */
  quarantinedCount?(signal?: AbortSignal): Promise<number>;
  /** A `deviceState` live payload as a patch, or null when it is not one. */
  parseState?(payload: unknown): DeviceStatePatch | null;
}

/** The profile list's sortable columns. */
export const PROFILE_SORT_KEYS = ['name', 'transport', 'online', 'updated'] as const;
export type ProfileSortKey = (typeof PROFILE_SORT_KEYS)[number];

/** NB 63-licensed-devices LD-3: the licensed device profiles' sort keys (name, last update). */
export const PROFILE_TEMPLATE_SORT_KEYS = ['name', 'updated'] as const;
export type ProfileTemplateSortKey = (typeof PROFILE_TEMPLATE_SORT_KEYS)[number];
/** A page of licensed device profiles; `page` is 1-based like every kit list query. */
export type ProfileTemplateQuery = { page: number; pageSize: number; search?: string; sort?: IotListSort<ProfileTemplateSortKey> };

export type ProfileListQuery = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: IotListSort<ProfileSortKey>;
  transportType?: ProfileTransport;
  onlineRule?: OnlineRule;
};

/**
 * How an edit is sent. `expectedVersion`: the profile's `version` the edit started from; a host that keeps versions refuses the edit
 * with code `stale` when the stored row has another one.
 */
export type ProfileUpdateOptions = { expectedVersion?: number };

export interface IotProfilesApi {
  /** The profiles a filter or a form offers (id and name). */
  options(signal?: AbortSignal): Promise<Array<{ id: string; name: string }>>;
  // ── the profile screens (phase 01 §1.4; NB iot_device_profile 03) ──
  list?(query: ProfileListQuery, signal?: AbortSignal): Promise<Page<DeviceProfile>>;
  get?(profileId: string, signal?: AbortSignal): Promise<DeviceProfile>;
  /** A create always carries a name and an explicit online rule (OD-63: the host refuses one without). */
  create?(input: DeviceProfileInput & { name: string; onlineRule: OnlineRule }): Promise<DeviceProfile>;
  /** Only the changed fields; a transport the stored rule cannot serve is refused unless the same edit picks an allowed rule. */
  update?(profileId: string, patch: DeviceProfileInput, opts?: ProfileUpdateOptions): Promise<DeviceProfile>;
  /** Refused (conflict) for the default profile and while anything still references it. */
  remove?(profileId: string): Promise<void>;
  setDefault?(profileId: string): Promise<DeviceProfile>;
  /**
   * A new profile with every setting of this one (transport, auth, limits, topics, telemetry and configuration keys, online rule) under
   * a free name the host picks (`<name> (copy)`). The copy is never the default and never built-in, and its provisioning is off with no
   * keys: a key is a secret of the profile it was made for.
   */
  duplicate?(profileId: string): Promise<DeviceProfile>;
  /** What still points at each profile (devices, alarm rules, commands, …), for the list's device count and the delete hint. */
  usage?(profileIds: string[], signal?: AbortSignal): Promise<Record<string, DeviceProfileUsage>>;
  /** The built-in transports this host offers (default MQTT, HTTP, ANY). */
  transports?: ProfileTransport[];
  /**
   * The polled transports (protocols) this workspace may pick, with their labels in the app language (NB: the protocols registered at
   * `iot_gateway:protocol`, through the profile's transport point). Merged after `transports` in the transport selects; the kit names none.
   */
  transportOptions?(signal?: AbortSignal): Promise<ProfileTransportOption[]>;
  /** Who still reads some telemetry keys of the profile (alarm rules, …): asked after a save removed keys. Only non-zero counts. */
  keyUsage?(profileId: string, keys: string[], signal?: AbortSignal): Promise<ProfileKeyUsage[]>;
  /** Rewrites what reads the old keys to the new names (`{ old: new }`) where the viewer may; answers what each module changed. */
  renameKeys?(profileId: string, renames: Record<string, string>): Promise<ProfileKeyUsage[]>;
  /**
   * NB 63-licensed-devices LD-3: the profiles the platform publishes ("Licensed device profiles"), and `adopt`, which gives the workspace
   * its own copy of one (made once: a second adopt answers the copy it has, `created: false`). Without it the new profile drawer offers
   * only an empty profile.
   */
  templates?: {
    list(query: ProfileTemplateQuery, signal?: AbortSignal): Promise<Page<ProfileTemplate>>;
    adopt(templateKey: string): Promise<{ profileId: string; created: boolean }>;
  };
  /**
   * NB 63-licensed-devices LD-3: publishes the profile as the licensed device profile `templateKey` (`isTemplateKey`), or unpublishes it
   * (`null`; refused while the host still uses it as a factory profile). Answers the profile with its `platformTemplate` mark.
   */
  setTemplate?(profileId: string, templateKey: string | null): Promise<DeviceProfile>;
  /**
   * NB 00 §0.3 (P0-E25): a copy of a platform template learns that the template changed and takes the changes the viewer picks. `get`
   * answers null when there is nothing newer (or the profile is no copy). `apply` writes the template's values of `fields` (an empty list
   * keeps every value of the copy) and records `toVersion` as seen; the host refuses it when the template moved past `toVersion`
   * meanwhile, and with `expectedVersion` when the profile was saved since it was read (code `stale`). Answers the saved profile.
   */
  templateUpdate?: {
    get(profileId: string, signal?: AbortSignal): Promise<TemplateUpdate | null>;
    apply(profileId: string, input: { toVersion: number; fields: string[]; expectedVersion?: number }): Promise<DeviceProfile>;
  };
}

/**
 * The provisioning of a profile (NB `iot_device_profile` 02 §2.2, OD-1), for a viewer with `canManageProvisioning`: the keys and what
 * the host serves, the strategy, a rotation (the new secret answered once) and a revocation (the key id typed again, a reason).
 */
export interface IotProvisioningApi {
  get(profileId: string, signal?: AbortSignal): Promise<ProvisioningInfo>;
  /** Sets the strategy (the editor's Save sends it here instead of in the profile patch); answers the stored one. */
  setStrategy?(profileId: string, strategy: ProvisionStrategy): Promise<ProvisionStrategy>;
  /** Sets the settings beside the strategy (only the changed ones; the editor's Save sends them here); answers the stored settings. */
  setSettings?(profileId: string, patch: Partial<ProvisioningSettings>): Promise<ProvisioningSettings>;
  /** A new active key; the previous active key is retired with `graceDays` (absent: the host's default). The secret is in the answer only. */
  rotate(profileId: string, input: { graceDays?: number }): Promise<IssuedProvisionKey>;
  /** Immediate and final; `confirmKeyId` is the key id the viewer typed again. */
  revoke(profileId: string, input: { provisionKeyId: string; confirmKeyId: string; reason: string }): Promise<ProvisionKey>;
}

/**
 * What a rule save answers: the stored rules, and how many open alarms of the rules it removed or switched off it left for the host's
 * later clean-up (`resolvePending`, absent or 0 when none; NB resolves at most 5,000 per save and the rest daily).
 */
export type AlarmRuleSaveResult = { rules: AlarmRuleRecord[]; resolvePending?: number };

/** The alarm rules of a profile (NB `iot_alarm`): read, and replace the whole set (types unique in a profile). */
export interface IotAlarmRulesApi {
  list(profileId: string, signal?: AbortSignal): Promise<AlarmRuleRecord[]>;
  /**
   * Replaces the whole set. `expectedSet`: the rules the edit started from, as `list` returned them (their ids and versions): a host
   * that checks it refuses a set that moved meanwhile with the `stale` code, so a save never overwrites another editor's rules
   * (NB 41-ui-fixes/24 1.1). Answers the stored rules, or them with `resolvePending` (a host that answers only the list left nothing).
   */
  replace(profileId: string, rules: AlarmRuleDefinition[], opts?: { expectedSet?: ReadonlyArray<Pick<AlarmRuleRecord, 'ruleId' | 'version'>> }): Promise<AlarmRuleRecord[] | AlarmRuleSaveResult>;
}

/** The command catalog of a profile (NB `iot_rpc`): one command at a time, or the whole catalog as JSON (import / export). */
export interface IotRpcCatalogApi {
  list(profileId: string, signal?: AbortSignal): Promise<{ commands: RpcCatalogCommand[]; supported: boolean }>;
  create(profileId: string, command: RpcCommandInput): Promise<RpcCatalogCommand>;
  /**
   * Every field but the method (a renamed method is a new command); the editor sends only the fields it changed. With `expectedVersion`
   * (the command's `version` as the editor read it) a host refuses a command someone changed meanwhile with `stale` (NB 41-ui-fixes/23 1.17).
   */
  update(profileId: string, commandId: string, patch: Partial<Omit<RpcCommandInput, 'method'>>, options?: { expectedVersion?: number }): Promise<RpcCatalogCommand>;
  remove(profileId: string, commandId: string): Promise<void>;
  /** The import shape (no ids). */
  exportAll(profileId: string): Promise<RpcCommandInput[]>;
  /** Replaces the whole catalog. */
  importAll(profileId: string, commands: RpcCommandInput[]): Promise<RpcCatalogCommand[]>;
  /** Commands the host's own features send (a board control's `scada.set_value`): "New command" offers them as a start. */
  templates?: readonly RpcCommandTemplate[];
}

/**
 * A credential to give a device ("Set credential", NB 41-ui-fixes/22 1.1). An access token is generated; MQTT basic takes a username
 * (1–128 printable characters, not `provision`), an optional client id it is pinned to and an optional password (generated when left
 * out, and only a generated one comes back); X.509 names a certificate of the host's certificate authority.
 */
export type SetCredentialInput =
  | { type: 'ACCESS_TOKEN' }
  | { type: 'MQTT_BASIC'; username: string; clientId?: string | null; password?: string | null }
  | { type: 'X509_CERTIFICATE'; certificateId: string };

/** A certificate a device's X.509 credential can be bound to (its subject names the device). */
export type CertificateOption = { id: string; subject: string; expiresAt?: Date | string | null; fingerprint?: string | null };

export interface IotCredentialsApi {
  get(deviceId: string, signal?: AbortSignal): Promise<DeviceCredential | null>;
  /** A new secret of the same type, returned once; the old one stops working at once. */
  rotate(deviceId: string): Promise<{ credential: DeviceCredential | null; secret: IssuedSecret | null }>;
  /**
   * Gives the device a credential (of any type its profile allows), replacing the active one: the old one stops working at once and its
   * session ends. A generated token or password is answered once. Absent: the host cannot set credentials here.
   */
  set?(deviceId: string, input: SetCredentialInput): Promise<{ credential: DeviceCredential | null; secret: IssuedSecret | null }>;
  /** Revokes the active credential at once (its session ends); the device cannot connect until it is given one. */
  revoke?(deviceId: string): Promise<void>;
  /**
   * The certificates an X.509 credential of this device may name (the host's certificate authority, the ones whose subject is the
   * device's serial). Absent, or the viewer lacks `canAttachCertificates`: X.509 is shown but cannot be picked here.
   */
  certificates?(device: { deviceId: string; serial?: string | null }, signal?: AbortSignal): Promise<CertificateOption[]>;
  /** Where the device connects (host, port, the HTTPS base, its profile's keys): the "Connection details" card. Absent: no card. */
  connection?(deviceId: string, signal?: AbortSignal): Promise<DeviceConnectionInfo>;
}

export interface IotAttributesApi {
  list(deviceId: string, scope: AttributeScope, signal?: AbortSignal): Promise<AttributeEntry[]>;
  save(deviceId: string, scope: Exclude<AttributeScope, 'CLIENT'>, values: Record<string, unknown>): Promise<void>;
  remove(deviceId: string, scope: Exclude<AttributeScope, 'CLIENT'>, keys: string[]): Promise<void>;
}

// ── alarms (phase 03) ────────────────────────────────────────────────────────────────────────────────────────────────

/** `active` = not resolved (the default list); `any` needs a bounded time range (OD-31). */
export type AlarmStatusFilter = 'active' | AlarmStatus | 'any';

/** The alarm list's sortable columns (severity: the most severe first when descending). */
export const ALARM_SORT_KEYS = ['severity', 'title', 'device', 'status', 'opened'] as const;
export type AlarmSortKey = (typeof ALARM_SORT_KEYS)[number];

export type AlarmListQuery = {
  page: number;
  pageSize: number;
  sort?: IotListSort<AlarmSortKey>;
  status?: AlarmStatusFilter;
  severity?: AlarmSeverity[];
  deviceId?: string;
  search?: string;
  /** `me`: assigned to the person looking; `none`: assigned to nobody (NB iot-alarm 04). */
  assignee?: 'me' | 'none';
  /** ISO times; a resolved or all-status list always sends a range (default last 7 days). */
  from?: string;
  to?: string;
};

export type AlarmTransition = 'created' | 'updated' | 'acknowledged' | 'cleared';

/**
 * One alarm transition as the live topic carries it: the alarm as it is now and what happened. `severityChange` comes with an
 * `updated` that moved the severity (the bell moves the alarm between its severity counts without asking the host).
 */
export type AlarmLiveEvent = {
  alarm: Alarm;
  transition: AlarmTransition;
  severityChange?: { from: AlarmSeverity; to: AlarmSeverity };
};

export interface IotAlarmsApi {
  list(query: AlarmListQuery, signal?: AbortSignal): Promise<Page<Alarm>>;
  get(alarmId: string, signal?: AbortSignal): Promise<Alarm>;
  events(alarmId: string, signal?: AbortSignal): Promise<AlarmEvent[]>;
  /** Per-id results: an alarm that changed meanwhile is reported, not thrown. */
  acknowledge(alarmIds: string[], note?: string): Promise<AlarmBulkResult[]>;
  /** "Clear" here = "resolve" in NB. */
  clear(alarmIds: string[], note?: string): Promise<AlarmBulkResult[]>;
  comment(alarmId: string, text: string): Promise<void>;
  counts(scope?: { deviceId?: string }, signal?: AbortSignal): Promise<AlarmCounts>;
  /**
   * Gives one alarm to a member, to the person looking (`me`) or to nobody (null); throws the host's refusal (for one, the person
   * cannot see the alarm's device). Absent: the screens offer no assignment.
   */
  assign?(alarmId: string, userId: string | 'me' | null): Promise<void>;
  /** The same for many alarms: per-id results (an alarm the assignee cannot see is skipped, not thrown). */
  assignMany?(alarmIds: string[], userId: string | 'me' | null): Promise<AlarmBulkResult[]>;
  /** The people an alarm may be given to, found by name (the host lists only those who can see it). */
  assignable?(alarmId: string, search: string, signal?: AbortSignal): Promise<AlarmAssigneeOption[]>;
  /** A download address of the list as a CSV file with every note, for this query. Absent: no export button. */
  exportUrl?(query: AlarmListQuery): string;
  /**
   * An `alarms` live payload as an event, or null when it is not one. With it the bell (`useAlarmBell`) follows the events
   * without asking again; without it, it re-reads after an event (at most once per 30 s).
   */
  parseLive?(payload: unknown): AlarmLiveEvent | null;
}

// ── RPC (phase 04) ───────────────────────────────────────────────────────────────────────────────────────────────────

/** The columns a request history sorts by on the host. */
export const RPC_SORT_KEYS = ['method', 'status', 'source', 'createdAt', 'completedAt'] as const;
export type RpcSortKey = (typeof RPC_SORT_KEYS)[number];

/**
 * One page of a request history. The console sends the list query of its table (`page`, `pageSize`, `search` over the method,
 * `sort`, `statuses`, `sources`) and the host answers that page with `total`; `cursor` / `limit` keep an older keyset host working
 * (`limit` is the page size).
 */
export type RpcListQuery = {
  /** Absent: the fleet log (every device of the tenant), when the host offers it. */
  deviceId?: string;
  status?: RpcStatus;
  statuses?: readonly RpcStatus[];
  sources?: readonly string[];
  method?: string;
  /** 1-based page of `pageSize` rows. */
  page?: number;
  pageSize?: number;
  search?: string;
  sort?: IotListSort<RpcSortKey>;
  cursor?: string | null;
  limit: number;
};

export type RpcCatalog = {
  commands: RpcCommand[];
  /** The viewer may send methods outside the catalog (raw RPC). */
  canSendRaw: boolean;
  /** False when the device cannot take RPC at all (OD-85: a Legacy-scheme profile); `reason` says why. */
  supported: boolean;
  reason?: string;
  /**
   * The host's own rule for a parameter name that is a secret whatever the catalog says (NB: `iot_rpc`'s `isSecretParam`; `raw`: a method
   * outside the catalog, where the host may hold more names secret). The panel types such a parameter in a password field and hides it in
   * the confirmation; "Send again" leaves it out. Absent: only the commands' `maskedParams` (NB 41-ui-fixes/23 C7).
   */
  isSecretParam?(name: string, raw: boolean): boolean;
};

/**
 * A live state change. A host leaves out what its event does not carry (a live event carries no params or answer, and may carry no
 * one-way or persistent flag): the view keeps what it already read for those (NB 41-ui-fixes/23 N3).
 */
export type RpcLiveEvent = { request: RpcRequest };

export interface IotRpcApi {
  /** The device's catalog with what the viewer may send. */
  methods(deviceId: string, signal?: AbortSignal): Promise<RpcCatalog>;
  /** Sends; answers the request as it stands (often QUEUED; the rest arrives live or by `get`). */
  send(deviceId: string, input: RpcSendInput): Promise<RpcRequest>;
  /** One page; `total` (the rows across every page) lets the table page, sort and filter on the host. */
  list(query: RpcListQuery, signal?: AbortSignal): Promise<{ items: RpcRequest[]; nextCursor: string | null; total?: number }>;
  get(rpcId: string, signal?: AbortSignal): Promise<RpcRequest>;
  /**
   * QUEUED or SENT only. A SENT request may already be on the device: the answer's `errorReason` `cancelled_after_sent` says so, and the
   * view words it that way.
   */
  cancel(rpcId: string): Promise<RpcRequest>;
  /** An `rpc` live payload (a state change, no params or answer) as an event, or null. */
  parseLive?(payload: unknown): RpcLiveEvent | null;
  /**
   * An `rpc` snapshot (sent on every (re)subscribe: the requests as they stand now) as requests, or null. The console merges it, so
   * changes made while the connection was down are not missed (NB 41-ui-fixes/23 1.12).
   */
  parseSnapshot?(payload: unknown): RpcRequest[] | null;
}

// ── sites and assets (phase 08) ─────────────────────────────────────────────────────────────────────────────────────

export type PlacedDeviceQuery = {
  page: number;
  pageSize: number;
  /** Devices on descendants too (default true). */
  recursive?: boolean;
  /** Name, label or the node it sits on. */
  search?: string;
  /** `name`: the device's name; `connection`: online first, then the most recently active. Default: by name. */
  sort?: IotListSort<'name' | 'connection'>;
  /** Only online (`true`) or offline (`false`) devices. */
  online?: boolean;
};

/** The columns the Sites & assets table sorts by on the host (no sort: tree order, each site followed by what is under it). */
export const ASSET_SORT_KEYS = ['name', 'kind', 'location', 'children', 'devices', 'alarms'] as const;
export type AssetSortKey = (typeof ASSET_SORT_KEYS)[number];

/**
 * The Sites & assets table's query (owner 2026-10-27, option B): paging, sort, search (name, code or place), the kind, a site's
 * subtree (`site`, the node itself included), the direct children of a node (`parentId`) and "only with active alarms". `asset` (the
 * open asset drawer) and `map` (the map drawer is open) are the view's own state, kept by a host in its URL; never sent to the host API.
 */
export type AssetListQuery = {
  page: number;
  pageSize: number;
  sort?: IotListSort<AssetSortKey>;
  search?: string;
  kind?: string;
  site?: string;
  parentId?: string;
  alarmed?: boolean;
  asset?: string;
  map?: boolean;
};

/** What a place did: devices placed (of them `moved` from another asset) and devices that were already on the asset (left alone). */
export type PlaceDevicesResult = { placed: number; moved: number; alreadyHere: number };

/**
 * The topology (NB `iot_asset`): the tree, one asset, its devices and relations, and a device's placement. A host refuses a move
 * under the asset itself or a descendant (`validation`), a delete while children remain or another module still points at the
 * asset (`conflict`, the message names it), an edit of an asset that changed since it was read (`stale`, with `expectedUpdatedAt`), and
 * a second placement of a device is a move, never a second parent.
 */
export interface IotAssetsApi {
  /** The whole tree (a host may bound it; `truncated` says it did: then `list` finds the rest): the Move and placement pickers. */
  tree(signal?: AbortSignal): Promise<{ nodes: AssetNode[]; truncated: boolean }>;
  /** One page of the Sites & assets table, filtered and sorted by the host; `alarms` false when it shows no alarm counts. */
  list(query: AssetListQuery, signal?: AbortSignal): Promise<Page<AssetRow> & { alarms: boolean }>;
  /** The page's KPI row and its sites on the map. */
  summary(signal?: AbortSignal): Promise<AssetSummary>;
  get(assetId: string, signal?: AbortSignal): Promise<AssetRecord>;
  create(input: AssetInput): Promise<{ assetId: string }>;
  /**
   * Only the changed fields; never the parent (that is `move`). `expectedUpdatedAt` (ISO): the asset's `updatedAt` as read; a host refuses
   * the edit when the asset changed since (`stale`).
   */
  update(assetId: string, patch: Partial<Omit<AssetInput, 'parentId'>>, opts?: { expectedUpdatedAt?: string }): Promise<void>;
  /** `null` = to the top level. */
  move(assetId: string, parentId: string | null): Promise<void>;
  remove(assetId: string): Promise<void>;
  /** The devices placed on the asset or (recursive) any descendant. */
  devices(assetId: string, query: PlacedDeviceQuery, signal?: AbortSignal): Promise<Page<PlacedDevice>>;
  /**
   * Places the devices on the asset (each moved from where it was) and says what it did (a host that answers nothing: every device
   * counts as placed). A refusal for devices that no longer exist names them in `details.deviceIds`.
   */
  place(assetId: string, deviceIds: string[]): Promise<void | PlaceDevicesResult>;
  placement(deviceId: string, signal?: AbortSignal): Promise<DevicePlacement>;
  /** Where each of these devices is placed now (a device placed nowhere is absent): the place dialog says so before it moves one. */
  placements?(deviceIds: string[], signal?: AbortSignal): Promise<Record<string, DevicePlacement>>;
  /**
   * `null` removes the placement. `expectedAssetId`: where the device was placed as read (`null`: nowhere); a host refuses the write
   * when the placement changed since (`stale`), so a stale screen never moves or removes a placement its viewer did not see
   * (NB 41-ui-fixes/26 1.13).
   */
  setPlacement(deviceId: string, assetId: string | null, opts?: { expectedAssetId?: string | null }): Promise<DevicePlacement>;
  /** Relations with the entity at either end. */
  relations?(entity: { type: RelationEntityType; id: string }, signal?: AbortSignal): Promise<AssetRelation[]>;
  /** The same a page at a time with the total, so none is dropped unseen (a host that bounds `relations` gives it; a view prefers it). */
  relationsPage?(entity: { type: RelationEntityType; id: string }, query: { page: number; pageSize: number; search?: string; sort?: IotListSort<'from' | 'type' | 'to' | 'createdAt'>; type?: string }, signal?: AbortSignal): Promise<Page<AssetRelation>>;
  createRelation?(input: AssetRelationInput): Promise<AssetRelation>;
  removeRelation?(relationId: string): Promise<void>;
  /**
   * The tree's changes as they happen (a host's live source). While `onLive(true)` the Sites & assets view does not poll; without `watch`,
   * or while it is not live (a viewer the source refuses, a dropped connection), it reads again every `pollMs`. Returns the unsubscribe.
   */
  watch?(handlers: AssetWatchHandlers): () => void;
}

// ── telemetry (the device page's Telemetry tab) ───────────────────────────────────────────────────────────────────────

/** A value a device sends for one key: a number, a flag, a word, or a JSON object or list. */
export type TelemetryValue = number | boolean | string | Record<string, unknown> | unknown[];
/**
 * One key's latest value and when it was sent (epoch ms). `label` and `unit` are the host's words for the key (its profile's schema),
 * shown instead of the key and beside the value when given (next-boilerplate's e2e round 2: a tab of codes without names or units).
 */
export type TelemetryLatest = { key: string; ts: number; value: TelemetryValue; label?: string; unit?: string };
/** One point of a numeric series (a bucket's value when the host aggregates). */
export type TelemetryPoint = { ts: number; value: number };
export type TelemetrySeriesQuery = { keys: string[]; from: number; to: number };
/**
 * A series answer that says whether the host cut it (it holds at most so many points per key, the oldest kept): the chart then says the
 * newest part of the window is missing (NB 41-ui-fixes/22 1.2). A host may answer the bare record instead.
 */
export type TelemetrySeriesPage = { series: Record<string, TelemetryPoint[]>; truncated: boolean };
export type TelemetrySeriesAnswer = Record<string, TelemetryPoint[]> | TelemetrySeriesPage;

/** Either answer of `series` as the record and whether it was cut (a record's values are arrays, so `truncated` cannot be a key's). */
export function seriesPageOf(a: TelemetrySeriesAnswer): TelemetrySeriesPage {
  const maybe = a as Partial<TelemetrySeriesPage>;
  if (typeof maybe.truncated === 'boolean' && maybe.series && typeof maybe.series === 'object' && !Array.isArray(maybe.series)) {
    return { series: maybe.series, truncated: maybe.truncated };
  }
  return { series: a as Record<string, TelemetryPoint[]>, truncated: false };
}

/** The resolution an export asks (NB `/api/telemetry/series` buckets): the host's choice by window, raw readings, minute, hour or day aggregates. */
export type TelemetryExportResolution = 'auto' | 'raw' | '1m' | '1h' | '1d';
/** The aggregate of each bucket of an export (ignored for raw readings). */
export type TelemetryExportAggregate = 'avg' | 'min' | 'max' | 'last' | 'sum' | 'count';
export type TelemetryExportQuery = { keys: string[]; from: number; to: number; resolution: TelemetryExportResolution; aggregate: TelemetryExportAggregate };
/** An exported file: its content, the name the host gives it, and whether the host cut a key at its point cap. */
export type TelemetryExportFile = { blob: Blob; fileName: string; truncated: boolean };
/** Whole UTC days `[from, to)`, epoch ms on UTC midnights (NB TQ-2: the host's hour and day aggregates cannot be cut inside a bucket). */
export type TelemetryDayRange = { from: number; to: number };
/** A reading entered by hand (NB 2026-12-14): key → number or text, at `ts` (epoch ms; absent: the host's now). */
export type ManualTelemetryReading = { values: Record<string, number | string>; ts?: number };
/** What the host stored: the time, the keys, and whether the same reading was already there (nothing changed). */
export type ManualTelemetryResult = { ts: number; keys: string[]; duplicate: boolean };

/**
 * A device's telemetry (NB `telemetry` + `iot_telemetry`): every key's latest value, and numeric series over a window. A host
 * aggregates a long window into buckets (its choice of resolution); a key that is not numeric answers an empty series.
 */
export interface IotTelemetryApi {
  /** Every key the device has a latest value for. */
  latest(deviceId: string, signal?: AbortSignal): Promise<TelemetryLatest[]>;
  /** One series per key over `[from, to)`, oldest first; a `TelemetrySeriesPage` says when the host cut it. */
  series(deviceId: string, query: TelemetrySeriesQuery, signal?: AbortSignal): Promise<TelemetrySeriesAnswer>;
  /**
   * Delete keys of the device with their whole history (latest value, readings, rollups); answers the keys it found. A key the device
   * sends again starts afresh. Absent: the Telemetry tab offers no delete (and it also needs `canDeleteTelemetry`). With `range` (NB
   * iot-telemetry 03 §3.4): only the readings of those whole UTC days go, and a key whose latest value lay in them shows the newest
   * reading before them (the tab's "Delete data" drawer).
   */
  deleteKeys?(deviceId: string, keys: string[], range?: TelemetryDayRange): Promise<{ deleted: string[] }>;
  /**
   * Some keys over a window as one CSV file at a resolution (NB `/api/telemetry/series?format=csv`, the same caps as a chart's read).
   * Absent: the Telemetry tab offers no export.
   */
  exportSeries?(deviceId: string, query: TelemetryExportQuery): Promise<TelemetryExportFile>;
  /**
   * Store one reading of the device entered by hand (NB 2026-12-14: a value the device cannot send, such as its `lat` / `lng`), through
   * the host's own write path and rules. A refusal is an `IotApiError` whose `details.reason` names the host's rule (`too_old`,
   * `key_limit`, `key_reserved`, …). Absent: the Telemetry tab offers no "Add reading" (it also needs `canWriteTelemetry`).
   */
  write?(deviceId: string, reading: ManualTelemetryReading): Promise<ManualTelemetryResult>;
}

// ── restricted access (NB restricted IoT access) ─────────────────────────────────────────────────────────────────────

/**
 * Who may see which IoT sites, assets and devices: grants of a site or asset (it and everything below it) or a device to a member
 * or a group. Members whose role sees every IoT site and device, and members of the Full IoT view group, see everything without a
 * grant. The host refuses a write from a viewer who may not manage access (`forbidden`) and a grant that already exists (`conflict`);
 * a view offers the writes only with `canManageAccess`.
 */
export interface IotAccessApi {
  /** One page of grants, narrowed by subject and / or target (the panels ask for one subject's or one target's). */
  listGrants(query: IotAccessGrantQuery, signal?: AbortSignal): Promise<Page<IotAccessGrant>>;
  /** Gives the subject the target; answers the stored grant. */
  createGrant(input: IotAccessGrantInput): Promise<IotAccessGrant>;
  /** Removes one grant (the subject may still see the target through another grant, their role or the Full IoT view group). */
  deleteGrant(grantId: string): Promise<void>;
  /** What one member sees now (the preview of a member's access). */
  effective(userId: string, signal?: AbortSignal): Promise<IotEffectiveAccess>;
  /** Members and groups matching the text (empty text: the first ones), merged by the host: the subject pickers. */
  searchSubjects(text: string, signal?: AbortSignal): Promise<IotAccessSubject[]>;
}

// ── entity controls and command bindings (NB 42-telemetry/14, iot-rpc 04) ───────────────────────────────────────────────────────────

/** A record's controls: what it declares and what is bound, and the send (one press, one idempotency key). */
export interface IotEntityControlsApi {
  describe(kind: string, entityId: string, signal?: AbortSignal): Promise<EntityControlsView>;
  /** `idempotencyKey`: one per press, the same for a retry of that press. */
  send(kind: string, entityId: string, control: string, body: ControlSendBody, idempotencyKey: string): Promise<ControlSendResult>;
}

export const COMMAND_BINDING_SORT_KEYS = ['updatedAt', 'control', 'targetKind', 'position'] as const;
export type CommandBindingSortKey = (typeof COMMAND_BINDING_SORT_KEYS)[number];
export type CommandBindingQuery = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: IotListSort<CommandBindingSortKey>;
  deviceId?: string;
  targetKind?: string;
  targetEntityId?: string;
  control?: string;
  targetType?: CommandBindingTargetType;
  tier?: ControlTier;
  enabled?: boolean;
  state?: CommandBindingState;
};

/** Command bindings: a record's control to a device's catalog command or shared values. The host judges every rule again. */
export interface IotCommandBindingsApi {
  list(query: CommandBindingQuery, signal?: AbortSignal): Promise<Page<CommandBinding>>;
  create(input: CommandBindingInput): Promise<CommandBinding>;
  update(bindingId: string, patch: Partial<CommandBindingInput>, version: number): Promise<CommandBinding>;
  remove(bindingId: string, version: number): Promise<void>;
  /** The problems of a draft in words, without saving (`bindingId` when editing one). */
  check(input: CommandBindingInput, bindingId?: string): Promise<CommandBindingProblem[]>;
  kinds(signal?: AbortSignal): Promise<BindableKind[]>;
  targets(kind: string, o: { search?: string; ids?: readonly string[] }, signal?: AbortSignal): Promise<Array<{ id: string; label: string }>>;
  commands(deviceId: string, kind: string, control: string, signal?: AbortSignal): Promise<{ commands: BindableCommand[]; attributesAllowed: boolean }>;
}

// ── capabilities ─────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * What the viewer may do (00 §0.2): views hide or disable actions from it; the server still judges every call. There is no
 * capability for a remote factory reset (OD-8).
 */
export type IotCapabilities = {
  canCreateDevice: boolean;
  canEditDevice: boolean;
  canDeleteDevice: boolean;
  canViewCredentials: boolean;
  canReadAttributes: boolean;
  canWriteAttributes: boolean;
  canActivateDevice: boolean;
  canReleaseDevice: boolean;
  canReadAlarms: boolean;
  canAcknowledge: boolean;
  canClear: boolean;
  canComment: boolean;
  /** The viewer may send at least one catalog tier (the catalog says which). */
  canSendRpc: boolean;
  /** Create, edit, delete profiles and make one the default. */
  canManageProfiles: boolean;
  /** Edit a platform template profile (`platformTemplate`): its own permission beside `canManageProfiles`. */
  canManageTemplates: boolean;
  /**
   * NB 63-licensed-devices LD-3: publish a profile as a licensed device profile (a platform template every workspace may copy) and
   * unpublish it. Only the platform's own workspace with the template permission.
   */
  canPublishTemplates: boolean;
  /** Manage a profile's provisioning: its strategy and keys (rotate, revoke). */
  canManageProvisioning: boolean;
  /** Edit the alarm rules of a profile. */
  canManageAlarmRules: boolean;
  /** Edit the command catalog of a profile (create, edit, delete, import). */
  canManageRpcCommands: boolean;
  /** Create, edit, move and delete sites and assets. */
  canManageAssets: boolean;
  /** Place devices on assets and manage relations. */
  canPlaceDevices: boolean;
  /** Read devices (the devices placed under an asset, links to a device, the place dialog's device list). */
  canReadDevices: boolean;
  /** Read a device's telemetry (its latest values and series). */
  canReadTelemetry: boolean;
  /** Delete a device's telemetry keys with their data (the Telemetry tab's delete; destructive, so its own capability). */
  canDeleteTelemetry: boolean;
  /** Add a reading to a device's telemetry by hand (the Telemetry tab's "Add reading"). */
  canWriteTelemetry: boolean;
  /** Pick a certificate of the host's certificate authority for an X.509 credential (the authority is there and the viewer may read it). */
  canAttachCertificates: boolean;
  /** Give and remove members' and groups' access to sites, assets and devices (an administrator who sees everything). */
  canManageAccess: boolean;
};

/** Fail closed: nothing until the host says so. */
export const NO_CAPABILITIES: IotCapabilities = {
  canCreateDevice: false,
  canEditDevice: false,
  canDeleteDevice: false,
  canViewCredentials: false,
  canReadAttributes: false,
  canWriteAttributes: false,
  canActivateDevice: false,
  canReleaseDevice: false,
  canReadAlarms: false,
  canAcknowledge: false,
  canClear: false,
  canComment: false,
  canSendRpc: false,
  canManageProfiles: false,
  canManageTemplates: false,
  canPublishTemplates: false,
  canManageProvisioning: false,
  canManageAlarmRules: false,
  canManageRpcCommands: false,
  canManageAssets: false,
  canPlaceDevices: false,
  canReadDevices: false,
  canReadTelemetry: false,
  canDeleteTelemetry: false,
  canWriteTelemetry: false,
  canAttachCertificates: false,
  canManageAccess: false,
};

export interface IotAdapter {
  /** Shown in the demo settings ("Demo, in memory"). */
  name?: string;
  devices?: IotDevicesApi;
  profiles?: IotProfilesApi;
  provisioning?: IotProvisioningApi;
  credentials?: IotCredentialsApi;
  attributes?: IotAttributesApi;
  alarms?: IotAlarmsApi;
  rpc?: IotRpcApi;
  alarmRules?: IotAlarmRulesApi;
  rpcCatalog?: IotRpcCatalogApi;
  assets?: IotAssetsApi;
  telemetry?: IotTelemetryApi;
  /** Restricted access: grants, a member's effective access, the subject search. Absent: the access panels draw nothing. */
  access?: IotAccessApi;
  /** A record's named controls (NB 42-telemetry/14). Absent: the controls drawer draws nothing. */
  entityControls?: IotEntityControlsApi;
  /** Command bindings (NB iot-rpc 04). Absent: the record-controls drawer draws nothing. */
  commandBindings?: IotCommandBindingsApi;
  capabilities?(signal?: AbortSignal): Promise<Partial<IotCapabilities>>;
}

/** The credential types a "New device" form can offer (01 §1.1). */
export type NewDeviceCredentialType = CredentialType;
