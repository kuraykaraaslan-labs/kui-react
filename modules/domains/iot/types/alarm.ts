import { z } from 'zod';
import { AlarmSeverityEnum, AlarmStatusEnum } from '../../common/alarm/types';

/*
 * The severities, statuses, timeline kinds, counts and results are the platform's alarm's (`domains/common/alarm/types.ts`, NB docs/concepts/alarm):
 * re-exported here, so the IoT kit's imports do not change. The IoT alarm below keeps its device fields.
 */
export {
  ALARM_SEVERITIES, AlarmSeverityEnum, ALARM_STATUSES, AlarmStatusEnum, ALARM_EVENT_KINDS,
  type AlarmSeverity, type AlarmStatus, type AlarmEventKind, type AlarmEvent, type AlarmCounts, type AlarmAssigneeOption, type AlarmBulkResult,
} from '../../common/alarm/types';

/*
 * Alarm entity (docs/concepts/iot-platform/phases/00-api-adapter-layer.md §0.1, 03-alarms.md §3.0).
 *
 * OD-9 (owner, 2026-10-04): the term is Alarm and the ladder has exactly five levels. Field names follow NB `iot_alarm`
 * (`docs/concepts/iot-alarm/phases/00`): status OPEN → ACKNOWLEDGED → RESOLVED, no re-open (a new occurrence is a new row).
 * kui-react's "clear" is NB's "resolve"; the adapter maps the words, the data model does not change.
 *
 * Self-contained on purpose (zod only): the alarm and device components import this file, never the vertical's
 * `types.ts` barrel, so a copy of them carries no rule-editor types.
 */

/** Where an alarm came from (OD-79 / OD-88): a profile rule run by the default flow, or an alarm block of a flow. */
export const AlarmOriginSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('profileRule'), profileId: z.string(), ruleId: z.string(), ruleName: z.string().optional() }),
  z.object({ kind: z.literal('flow'), flowId: z.string(), nodeId: z.string(), flowName: z.string().optional(), nodeName: z.string().optional() }),
  z.object({ kind: z.literal('operator') }),
]);
export type AlarmOrigin = z.infer<typeof AlarmOriginSchema>;

export const AlarmSchema = z.object({
  alarmId: z.string().min(1),
  /** The rule's alarm type (`high_temperature`, `device_offline`, …): one open alarm per device and type. */
  type: z.string(),
  severity: AlarmSeverityEnum,
  status: AlarmStatusEnum,
  title: z.string(),
  message: z.string().optional(),
  deviceId: z.string().nullable(),
  deviceName: z.string().nullable(),
  /** The site (or asset) the device sits in, when the host knows it: the bell shows it after the device. */
  siteName: z.string().nullable().optional(),
  profileId: z.string().nullable().optional(),
  origin: AlarmOriginSchema.optional(),
  /** OD-25 / OD-34: the `metadata.topic` of the triggering message, when it was not a default topic. */
  topic: z.string().nullable().optional(),
  openedAt: z.coerce.date(),
  acknowledgedAt: z.coerce.date().nullable().optional(),
  resolvedAt: z.coerce.date().nullable().optional(),
  /** How many times the condition fired while the alarm was open. */
  occurrences: z.number().int().nonnegative().default(1),
  /** The rule's dampening held a clear back (it flips too often). */
  flapping: z.boolean().default(false),
  /** Runbook text of the rule that raised it, when there is one (plain text). */
  runbook: z.string().nullable().optional(),
  /** Opened from readings that arrived late (after an outage) and recorded as history: nobody was told when it happened. */
  backfilled: z.boolean().optional(),
  /** The member it is assigned to (a user id; null = unassigned) and their name when the host knows it (NB iot-alarm 04). */
  assigneeUserId: z.string().nullable().optional(),
  assigneeName: z.string().nullable().optional(),
  /** Assigned to the person looking: the host says so (the kit never knows the user's id). */
  assignedToMe: z.boolean().optional(),
});
export type Alarm = z.infer<typeof AlarmSchema>;
