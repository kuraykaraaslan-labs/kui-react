import { iotTopics } from '../api/live';
import type { AlarmListQuery as IotAlarmListQuery, AlarmSortKey as IotAlarmSortKey, IotAlarmsApi } from '../api/adapter';
import { fill } from '../format';
import type { IotMessages, IotMessagesInput } from '../messages';
import type { Alarm as IotAlarm } from '../types/alarm';
import { ALARM_SORT_KEYS, type AlarmApi, type AlarmListQuery, type AlarmScope } from '../../common/alarm/adapter';
import { ALARM_MESSAGE_GROUPS, type AlarmMessagesInput } from '../../common/alarm/messages';
import type { Alarm, AlarmFact } from '../../common/alarm/types';

/*
 * The IoT kit's alarms as the platform's (NB docs/concepts/alarm 03): its alarm API mapped onto the platform's alarm adapter, its alarms onto
 * the source-based alarm (a device is the source), its list queries both ways and its texts onto the platform's groups. With these the IoT
 * alarm screens are the platform's views (`domains/common/alarm`) over the IoT sources, reading and behaving as before.
 */

/** The source type of an alarm about a device (NB `iot_alarm`'s `alarm:source`). */
export const IOT_DEVICE_SOURCE = 'iot.device';

/** The pages an IoT alarm links to: its device, the rule or the flow block that raised it. */
export type IotAlarmHrefs = {
  device?: (deviceId: string) => string;
  rule?: (profileId: string, ruleId: string) => string;
  flow?: (flowId: string, nodeId: string) => string;
};

export type IotAlarmBridgeOptions = { m: IotMessages; hrefs: IotAlarmHrefs };

/** What raised an IoT alarm and the topic it came on, as the platform's facts (`raisedBy`, `topic`). */
export function iotAlarmFacts(a: IotAlarm, { m, hrefs }: IotAlarmBridgeOptions): AlarmFact[] {
  const origin = a.origin;
  const raisedBy = !origin ? m.related.unknown
    : origin.kind === 'profileRule' ? fill(m.related.profileRule, { name: origin.ruleName ?? origin.ruleId })
      : origin.kind === 'flow' ? fill(m.related.flow, { flow: origin.flowName ?? origin.flowId, node: origin.nodeName ?? origin.nodeId })
        : m.related.operator;
  const raisedHref = origin?.kind === 'profileRule' ? hrefs.rule?.(origin.profileId, origin.ruleId)
    : origin?.kind === 'flow' ? hrefs.flow?.(origin.flowId, origin.nodeId) : undefined;
  return [
    { id: 'raisedBy', label: m.related.raisedBy, value: raisedBy, href: raisedHref ?? null },
    ...(a.topic ? [{ id: 'topic', label: m.alarm.topic, value: a.topic, code: true }] : []),
  ];
}

/** An IoT alarm as the platform's: its device is the source (its site where it sits); what raised it and its topic are facts; its rule's runbook comes along. */
export function alarmFromIot(a: IotAlarm, o: IotAlarmBridgeOptions): Alarm {
  return {
    alarmId: a.alarmId,
    type: a.type,
    severity: a.severity,
    status: a.status,
    title: a.title,
    message: a.message,
    sourceType: IOT_DEVICE_SOURCE,
    sourceLabel: null,
    sourceId: a.deviceId,
    sourceName: a.deviceName,
    sourceHref: a.deviceId && o.hrefs.device ? o.hrefs.device(a.deviceId) : null,
    sourceContext: a.siteName ?? null,
    openedAt: a.openedAt,
    acknowledgedAt: a.acknowledgedAt,
    resolvedAt: a.resolvedAt,
    occurrences: a.occurrences,
    flapping: a.flapping,
    backfilled: a.backfilled,
    assigneeUserId: a.assigneeUserId,
    assigneeName: a.assigneeName,
    assignedToMe: a.assignedToMe,
    facts: iotAlarmFacts(a, o),
    runbook: a.runbook ?? null,
  };
}

const omit = <T extends object>(o: T, keys: readonly string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

/** A platform list query as the IoT adapter's: the scope's originator is the device; the Source column's sort is the device's. */
export function iotQueryOf(q: AlarmListQuery): IotAlarmListQuery {
  const out = omit(q, ['sourceType', 'sourceId', 'sort']) as IotAlarmListQuery;
  if (q.sourceId !== undefined) out.deviceId = q.sourceId;
  if (q.sort) out.sort = { key: (q.sort.key === 'source' ? 'device' : q.sort.key) as IotAlarmSortKey, dir: q.sort.dir };
  return out;
}

/** An IoT list query (a host's URL) as the platform's. */
export function alarmQueryOf(q: Partial<IotAlarmListQuery>): Partial<AlarmListQuery> {
  const out = omit(q, ['deviceId', 'sort']) as Partial<AlarmListQuery>;
  if (q.deviceId !== undefined) { out.sourceType = IOT_DEVICE_SOURCE; out.sourceId = q.deviceId; }
  if (q.sort) out.sort = { key: q.sort.key === 'device' ? 'source' : q.sort.key, dir: q.sort.dir };
  return out;
}

/**
 * The IoT alarm API as the platform's alarm adapter. Each call keeps its arguments as the views give them (a read without a signal is
 * passed on without one). `options` is read at every call: the texts and links of the moment, so the adapter itself stays the same.
 */
export function alarmApiFromIot(api: IotAlarmsApi, options: () => IotAlarmBridgeOptions): AlarmApi {
  const toAlarm = (a: IotAlarm) => alarmFromIot(a, options());
  const out: AlarmApi = {
    list: (q: AlarmListQuery, ...rest: [AbortSignal?]) => api.list(iotQueryOf(q), ...rest).then((p) => ({ ...p, items: p.items.map(toAlarm) })),
    get: (alarmId: string, ...rest: [AbortSignal?]) => api.get(alarmId, ...rest).then(toAlarm),
    events: (alarmId: string, ...rest: [AbortSignal?]) => api.events(alarmId, ...rest),
    acknowledge: (alarmIds: string[], ...rest: [string?]) => api.acknowledge(alarmIds, ...rest),
    clear: (alarmIds: string[], ...rest: [string?]) => api.clear(alarmIds, ...rest),
    comment: (alarmId, text) => api.comment(alarmId, text),
    // the bell asks for the counts with no argument at all, a list with its scope (or none): each is passed on as asked
    counts: (...args: [AlarmScope?, AbortSignal?]) => {
      if (args.length === 0) return api.counts();
      const [scope, ...rest] = args;
      return api.counts(scope ? { deviceId: scope.sourceId } : undefined, ...rest);
    },
    sortKeys: ALARM_SORT_KEYS,
    liveTopic: (scope) => iotTopics.alarms(scope ? { deviceId: scope.sourceId } : 'tenant'),
  };
  if (api.assign) out.assign = (alarmId, userId) => api.assign!(alarmId, userId);
  if (api.assignMany) out.assignMany = (alarmIds, userId) => api.assignMany!(alarmIds, userId);
  if (api.assignable) out.assignable = (alarmId, search, ...rest: [AbortSignal?]) => api.assignable!(alarmId, search, ...rest);
  if (api.exportUrl) out.exportUrl = (q) => api.exportUrl!(iotQueryOf(q));
  if (api.parseLive) {
    out.parseLive = (payload) => {
      const ev = api.parseLive!(payload);
      return ev ? { ...ev, alarm: toAlarm(ev.alarm) } : null;
    };
  }
  return out;
}

/**
 * The IoT texts as the platform's alarm texts: its alarm groups as they are, and its device words where the platform names the source (so
 * the IoT screens say "Device" in every language the host translated them to).
 */
export function alarmTextsFromIot(m: IotMessages | IotMessagesInput): AlarmMessagesInput {
  const src = m as unknown as Record<string, Record<string, string> | undefined>;
  const out: Record<string, Record<string, string>> = {};
  for (const group of ALARM_MESSAGE_GROUPS) if (src[group]) out[group] = { ...src[group] };
  if (src.alarm?.device !== undefined) out.alarm.source = src.alarm.device;
  if (src.alarms?.device !== undefined) out.alarms.source = src.alarms.device;
  if (src.alarms?.acknowledgeAllHint_device !== undefined) out.alarms.acknowledgeAllHint_source = src.alarms.acknowledgeAllHint_device;
  return out as AlarmMessagesInput;
}
