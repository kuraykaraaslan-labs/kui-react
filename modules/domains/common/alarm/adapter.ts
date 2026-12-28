import type { ListSort } from '../list-table';
import type { LiveTopic } from '../live/live';
import type { Alarm, AlarmAssigneeOption, AlarmBulkResult, AlarmCounts, AlarmEvent, AlarmSeverity, AlarmStatus } from './types';

/*
 * The platform's alarm adapter (NB docs/concepts/alarm 03): what the alarm views read and write, whatever raised the alarms. A host maps
 * it onto its API (NB: the `alarm` module's `/api/alarms` routes); the IoT kit maps its own alarm API onto it (`domains/iot/alarm/
 * iot-alarm-bridge.ts`), so the IoT screens are these views over the IoT sources. Naming between the host and these types (NB "resolve" =
 * "clear" here) is mapped inside the adapter, never in a component.
 */

/** `active` = not resolved (the default list); `any` and `RESOLVED` need a bounded time range (OD-31): the views always send one. */
export type AlarmStatusFilter = 'active' | AlarmStatus | 'any';

/** The list's sortable columns; a host says which it sorts by (`AlarmApi.sortKeys`). Severity descending: the most severe first. */
export const ALARM_SORT_KEYS = ['severity', 'title', 'source', 'status', 'opened'] as const;
export type AlarmSortKey = (typeof ALARM_SORT_KEYS)[number];
export type AlarmListSort = ListSort<AlarmSortKey>;

/** The sort keys a host sorts by when it does not say: the source's name needs the source (NB's core API cannot sort by it, AL-E7). */
export const DEFAULT_ALARM_SORT_KEYS: readonly AlarmSortKey[] = ['severity', 'title', 'status', 'opened'];

/** One originator: a list or a count of its alarms only (a device's tab, a work centre's). */
export type AlarmScope = { sourceType: string; sourceId: string };

export type AlarmListQuery = {
  page: number;
  pageSize: number;
  sort?: AlarmListSort;
  status?: AlarmStatusFilter;
  severity?: AlarmSeverity[];
  /** One kind of source (`iot.device`): the Source filter, or the scope's kind. */
  sourceType?: string;
  /** One originator (with its `sourceType`): the scope. */
  sourceId?: string;
  search?: string;
  /** `me`: assigned to the person looking; `none`: assigned to nobody. */
  assignee?: 'me' | 'none';
  /** ISO times; a resolved or all-status list always sends a range (default last 7 days). */
  from?: string;
  to?: string;
};

export type AlarmPage = { items: Alarm[]; total: number };

/** A kind of source the viewer sees alarms about, for the Source filter (NB `GET /api/alarms/sources`), named in the viewer's language. */
export type AlarmSourceOption = { sourceType: string; label: string };

export type AlarmTransition = 'created' | 'updated' | 'acknowledged' | 'cleared';

/**
 * One alarm transition as a live topic carries it: the alarm as it is now and what happened. `severityChange` comes with an `updated`
 * that moved the severity.
 */
export type AlarmLiveEvent = {
  alarm: Alarm;
  transition: AlarmTransition;
  severityChange?: { from: AlarmSeverity; to: AlarmSeverity };
};

export interface AlarmApi {
  list(query: AlarmListQuery, signal?: AbortSignal): Promise<AlarmPage>;
  get(alarmId: string, signal?: AbortSignal): Promise<Alarm>;
  events(alarmId: string, signal?: AbortSignal): Promise<AlarmEvent[]>;
  /** Per-id results: an alarm that changed meanwhile is reported, not thrown. */
  acknowledge(alarmIds: string[], note?: string): Promise<AlarmBulkResult[]>;
  /** "Clear" here = "resolve" in NB. */
  clear(alarmIds: string[], note?: string): Promise<AlarmBulkResult[]>;
  comment(alarmId: string, text: string): Promise<void>;
  /** The alarms not resolved, counted for every source or one originator. */
  counts(scope?: AlarmScope, signal?: AbortSignal): Promise<AlarmCounts>;
  /** Gives one alarm to a member, to the person looking (`me`) or to nobody (null); throws the host's refusal. Absent: no assignment. */
  assign?(alarmId: string, userId: string | 'me' | null): Promise<void>;
  /** The same for many alarms: per-id results (an alarm the assignee cannot see is skipped, not thrown). */
  assignMany?(alarmIds: string[], userId: string | 'me' | null): Promise<AlarmBulkResult[]>;
  /** The people an alarm may be given to, found by name (the host lists only those who can see it). */
  assignable?(alarmId: string, search: string, signal?: AbortSignal): Promise<AlarmAssigneeOption[]>;
  /** A download address of the list as a CSV file with every note, for this query. Absent: no export button. */
  exportUrl?(query: AlarmListQuery): string;
  /** The kinds of source the viewer sees alarms about; with more than one, the list offers a Source filter. Absent: no filter. */
  sources?(signal?: AbortSignal): Promise<AlarmSourceOption[]>;
  /** The keys the host sorts the list by (default `DEFAULT_ALARM_SORT_KEYS`). */
  sortKeys?: readonly AlarmSortKey[];
  /**
   * The live topic of every alarm the viewer sees (no scope) or of one originator's, on the provider's live source; null or absent: the views
   * re-read every 30 s instead.
   */
  liveTopic?(scope?: AlarmScope): LiveTopic | null;
  /** A live payload of that topic as an event, or null when it is not one. */
  parseLive?(payload: unknown): AlarmLiveEvent | null;
}

/** What the person looking may do to alarms. A host that cannot tell per source says what its own permissions allow; refusals come per id. */
export type AlarmCapabilities = {
  /** The viewer may read alarms (the bell shows only then; a page that lists them is already guarded by its route). */
  canRead: boolean;
  canAcknowledge: boolean;
  canClear: boolean;
  canComment: boolean;
};

/** Fail closed: nothing until the host says so. */
export const NO_ALARM_CAPABILITIES: AlarmCapabilities = { canRead: false, canAcknowledge: false, canClear: false, canComment: false };

export type AlarmNotice = { tone: 'success' | 'error' | 'info'; message: string };
export type AlarmNotify = (notice: AlarmNotice) => void;

/** An alarm the list's query takes (the live rows): its status, severity, source and assignee. */
export function matchesAlarm(a: Alarm, q: AlarmListQuery): boolean {
  const status = q.status ?? 'active';
  if (status === 'active' && a.status === 'RESOLVED') return false;
  if (status !== 'active' && status !== 'any' && a.status !== status) return false;
  if (q.severity?.length && !q.severity.includes(a.severity)) return false;
  if (q.sourceType && a.sourceType !== q.sourceType) return false;
  if (q.sourceId && a.sourceId !== q.sourceId) return false;
  if (q.assignee === 'me' && !a.assignedToMe) return false;
  if (q.assignee === 'none' && a.assigneeUserId) return false;
  return true;
}
