import { z } from 'zod';

/*
 * The platform's alarm (NB docs/concepts/alarm: one record for every alarm, whatever module raised it). The severities, statuses, timeline
 * kinds, counts and results are shared by every source; the IoT kit's alarm (`domains/iot/types/alarm.ts`) re-exports them and keeps its
 * device fields. An alarm here names its source instead: the kind of thing it is about (`sourceType`, labelled by the host), which one
 * (`sourceId`, named and linked by the host) and the source's own facts.
 *
 * OD-9 (owner, 2026-10-04): the term is Alarm and the ladder has exactly five levels. Status OPEN → ACKNOWLEDGED → RESOLVED, no re-open (a
 * new occurrence is a new row). kui-react's "clear" is NB's "resolve"; the adapter maps the words, the data model does not change.
 *
 * Self-contained on purpose (zod only): a copy of the alarm components carries nothing else.
 */

export const ALARM_SEVERITIES = ['CRITICAL', 'MAJOR', 'MINOR', 'WARNING', 'INFO'] as const;
export const AlarmSeverityEnum = z.enum(ALARM_SEVERITIES);
export type AlarmSeverity = z.infer<typeof AlarmSeverityEnum>;

export const ALARM_STATUSES = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const;
export const AlarmStatusEnum = z.enum(ALARM_STATUSES);
export type AlarmStatus = z.infer<typeof AlarmStatusEnum>;

/** One fact a source adds to an alarm's detail (the rule that raised it, the topic it came on), already in words. */
export type AlarmFact = {
  /** A stable name of the fact (`raisedBy`, `topic`), when the source gives one: a host may place a known fact elsewhere. */
  id?: string;
  label: string;
  value: string;
  /** The page the fact names, in the host's address space. */
  href?: string | null;
  /** An identifier (a topic, a key): shown as code. */
  code?: boolean;
};

export const AlarmSchema = z.object({
  alarmId: z.string().min(1),
  /** The alarm's type (`high_temperature`, `line_stopped`, …): one open alarm per source item and type. */
  type: z.string(),
  severity: AlarmSeverityEnum,
  status: AlarmStatusEnum,
  title: z.string(),
  message: z.string().optional(),
  /** The kind of thing it is about (`iot.device`, `mes.work_centre`) and the host's word for it ("Device", "Work centre"). */
  sourceType: z.string(),
  sourceLabel: z.string().nullable().optional(),
  /** Which one, its name now and the page it lives on, when the host knows them. */
  sourceId: z.string().nullable(),
  sourceName: z.string().nullable(),
  sourceHref: z.string().nullable().optional(),
  /** Where the source sits (a site, a plant), when the host knows it: the bell shows it after the source's name. */
  sourceContext: z.string().nullable().optional(),
  openedAt: z.coerce.date(),
  acknowledgedAt: z.coerce.date().nullable().optional(),
  resolvedAt: z.coerce.date().nullable().optional(),
  /** How many times the condition fired while the alarm was open. */
  occurrences: z.number().int().nonnegative().default(1),
  /** The source held a clear back (its condition flips too often). */
  flapping: z.boolean().default(false),
  /** Opened from readings that arrived late (after an outage) and recorded as history: nobody was told when it happened. */
  backfilled: z.boolean().optional(),
  /** The member it is assigned to (a user id; null = unassigned) and their name when the host knows it. */
  assigneeUserId: z.string().nullable().optional(),
  assigneeName: z.string().nullable().optional(),
  /** Assigned to the person looking: the host says so (the kit never knows the user's id). */
  assignedToMe: z.boolean().optional(),
});
export type Alarm = z.infer<typeof AlarmSchema> & {
  /** The source's own facts for the detail page (the rule that raised it, a flow), already in words. */
  facts?: AlarmFact[];
  /**
   * What to do about it (plain text), when the source keeps one (an IoT rule's runbook). Present, even null, the detail page offers the
   * runbook (null: the general steps); absent, it offers none.
   */
  runbook?: string | null;
};

/**
 * What a timeline row says happened. `opened` … `note` are the platform's `alarm_events` kinds; `automation` is a flow acting on the
 * alarm. Unknown kinds render as a neutral line, so a newer server never breaks the timeline.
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
   * Why it happened, for a `resolved` step: `manual` (a person), `clear` (its rule or a flow), `originator_deleted` (what it was about is
   * gone), `rule_deleted` / `rule_disabled` (its rule was removed or switched off). The timeline names the known ones; another is not shown.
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
  /** The alarms not resolved that are assigned to the person looking; absent: the host does not assign. */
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

/** The message of a failure, else the caller's words. */
export function errorMessage(e: unknown, fallback: string): string {
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}
