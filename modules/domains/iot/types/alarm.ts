import { z } from 'zod';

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

export const ALARM_SEVERITIES = ['CRITICAL', 'MAJOR', 'MINOR', 'WARNING', 'INFO'] as const;
export const AlarmSeverityEnum = z.enum(ALARM_SEVERITIES);
export type AlarmSeverity = z.infer<typeof AlarmSeverityEnum>;

export const ALARM_STATUSES = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const;
export const AlarmStatusEnum = z.enum(ALARM_STATUSES);
export type AlarmStatus = z.infer<typeof AlarmStatusEnum>;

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

/**
 * What a timeline row says happened. `opened` … `note` are the NB `iot_alarm_events` kinds; `automation` is a flow
 * acting on the alarm. Unknown kinds render as a neutral line, so a newer server never breaks the timeline.
 */
export const ALARM_EVENT_KINDS = [
  'opened', 'severity_changed', 'acknowledged', 'resolved', 'reopened_suppressed', 'notified', 'throttled', 'muted',
  'automation', 'note', 'flapping', 'assigned', 'unassigned',
] as const;
export type AlarmEventKind = (typeof ALARM_EVENT_KINDS)[number];

export type AlarmEvent = {
  eventId: string;
  kind: AlarmEventKind | (string & {});
  /** Who did it: a user's display name, a flow, or the platform. */
  by: string;
  at: Date | string;
  note?: string;
  /** For `severity_changed`. */
  from?: AlarmSeverity;
  to?: AlarmSeverity;
  /** The step was recorded from readings that arrived late (after an outage), dated by the readings. */
  backfilled?: boolean;
  /**
   * Why it happened, for a `resolved` step: `manual` (a person), `clear` (its rule or a flow), `originator_deleted` (its device is gone),
   * `rule_deleted` / `rule_disabled` (its rule was removed or switched off). The timeline names the known ones; another is not shown.
   */
  reason?: string;
  /** For `assigned`: the new assignee; for `unassigned`: the person it was taken from (name null: no longer a member, or unknown). */
  assignee?: { userId: string | null; name: string | null };
};

/** Counts of the alarms that are not resolved, by status and severity (`alarms.counts`). */
export type AlarmCounts = {
  open: number;
  acknowledged: number;
  bySeverity: Record<AlarmSeverity, number>;
  /** The OPEN alarms alone by severity (the bell's badge takes its colour from them); absent: the bell reads it from its list. */
  openBySeverity?: Record<AlarmSeverity, number>;
  /** The alarms not resolved that are assigned to the person looking (NB iot-alarm 04); absent: the host does not assign. */
  assignedToMe?: number;
};

/** A person an alarm may be given to (`alarms.assignable`): the host lists only people who can see the alarm. */
export type AlarmAssigneeOption = { userId: string; name: string | null };

/** One id of a bulk acknowledge / clear and what happened to it (some may have changed meanwhile). */
export type AlarmBulkResult = {
  alarmId: string;
  ok: boolean;
  /** Why nothing changed: `not_active`, `already_acknowledged`, `not_found`, … */
  reason?: string;
};
