/*
 * Every text of the platform's alarm components (NB docs/concepts/alarm), in English, grouped by area. The groups and keys are the IoT kit's
 * alarm groups (`domains/iot/messages.ts`: `severity`, `status`, `common`, `alarm`, `event`, `alarms`, `runbook`, `related`, `bell`), so the IoT kit hands its own, translated
 * texts to these components unchanged (`IotAdapterProvider` → `AlarmTextProvider`); where the IoT words name a device, the platform's name
 * the source. A host passes translations as `AlarmMessagesInput` (a group may be partial) to `AlarmTextProvider` or a component's
 * `messages`; `{name}` placeholders are filled by the component (`fill`).
 */

export const ALARM_MESSAGES = {
  severity: { CRITICAL: 'Critical', MAJOR: 'Major', MINOR: 'Minor', WARNING: 'Warning', INFO: 'Info' },
  status: { OPEN: 'Open', ACKNOWLEDGED: 'Acknowledged', RESOLVED: 'Resolved' },
  common: {
    close: 'Close',
    cancel: 'Cancel',
    loading: 'Loading…',
    retry: 'Retry',
    capabilitiesError: 'What you may change here could not be read, so nothing can be changed yet.',
    staleRead: 'This may be out of date: reading it again failed. It shows what was read at {time}.',
    live: 'Live',
    polling: 'Updates every 30 s',
    selectAll: 'Select all rows on this page',
    selectRow: 'Select {name}',
  },
  alarm: {
    source: 'Source',
    opened: 'Opened {time}',
    acknowledge: 'Acknowledge',
    clear: 'Clear',
    moreActions: 'More actions',
    withNote: 'With a note',
    acknowledgeWithNote: 'Acknowledge with a note…',
    clearWithNote: 'Clear with a note…',
    runbook: 'Runbook',
    noteTitle: 'What did you do?',
    noteLabel: 'Note (optional)',
    acknowledged: 'Alarm acknowledged',
    cleared: 'Alarm cleared',
    unchanged: 'Nothing changed: the alarm was already {status}.',
    unchanged_already_acknowledged: 'Nothing changed: the alarm was already acknowledged.',
    unchanged_not_active: 'Nothing changed: the alarm was already cleared.',
    unchanged_not_found: 'Nothing changed: this alarm no longer exists.',
    unchanged_moved: 'Nothing changed: the alarm had changed meanwhile.',
    failed: 'The action failed: {message}',
    acknowledgeFailed: 'The alarm could not be acknowledged.',
    clearFailed: 'The alarm could not be cleared.',
    clearConfirm: 'Clear "{title}"?',
    clearHint: 'If a rule raised it and its condition is still true, the rule does not open it again: a new alarm opens only after the condition has been false once.',
    working: 'Working…',
    occurrences: 'Fired {n} times',
    occurrences_one: 'Fired once',
    flapping: 'Flapping',
    backfilled: 'Backfilled',
    topic: 'Topic',
    type: 'Type',
    ariaLabel: 'Alarm: {title}',
    loadError: 'The alarm could not be read.',
    assignee: 'Assignee',
    unassigned: 'Unassigned',
    assignedToYou: 'You',
    formerMember: 'A former member',
    takeIt: 'Take it',
    assign: 'Assign…',
    unassign: 'Unassign',
    unassignConfirm: 'Take "{title}" from {name}?',
    unassignHint: 'Nobody will be assigned to this alarm until someone takes it.',
    assignTitle: 'Assign this alarm',
    assignSearch: 'Person',
    assignPlaceholder: 'Type a name',
    assignHint: 'Only people who can see this alarm are listed. They are told in the app and by e-mail.',
    assignNoResults: 'Nobody with that name can see this alarm.',
    assigned: 'Alarm assigned',
    unassignedDone: 'Alarm unassigned',
    assignFailed: 'The alarm could not be assigned.',
  },

  event: {
    opened: 'Alarm opened',
    severity_changed: 'Severity changed: {from} → {to}',
    acknowledged: 'Acknowledged',
    resolved: 'Cleared',
    reopened_suppressed: 'Re-open held back after a manual clear',
    notified: 'Notified',
    throttled: 'Notification held back (throttle)',
    muted: 'Muted: nobody was notified',
    automation: 'Automation',
    note: 'Note',
    flapping: 'Flapping: clears held back',
    assigned: 'Assigned to {name}',
    unassigned: 'Taken from {name}',
    other: 'Event',
    reason: 'Why: {reason}',
    reason_manual: 'cleared by hand',
    reason_clear: 'its condition ended',
    reason_originator_deleted: 'what it was about was deleted',
    reason_rule_deleted: 'its rule was removed',
    reason_rule_disabled: 'its rule was switched off',
    backfilled: 'from late readings',
    by: 'by {by}',
    label: 'Alarm event history',
    addNote: 'Add a note',
    notePlaceholder: 'Write a note for the timeline',
    post: 'Add note',
    noteAdded: 'Note added',
    noteFailed: 'The note could not be added.',
    noteAddedStale: 'The note was added, but the timeline could not be read again: it may not show it yet.',
    empty: 'No events yet.',
  },

  alarms: {
    title: 'Alarms',
    subtitle: 'Every alarm you can see, whatever raised it: acknowledge, assign, clear and follow it up.',
    active: 'Not resolved',
    anyStatus: 'All statuses (last 7 days)',
    status: 'Status',
    severity: 'Severity',
    search: 'Search alarms',
    alarm: 'Alarm',
    source: 'Source',
    sourceAny: 'Any source',
    opened: 'Opened',
    openCount: 'Open ({n})',
    acknowledgedCount: 'Acknowledged ({n})',
    bulkAcknowledge: 'Acknowledge ({n})',
    bulkClear: 'Clear ({n})',
    bulkClearHint: 'If a rule raised an alarm and its condition is still true, the rule does not open it again: a new alarm opens only after the condition has been false once.',
    bulkDone: '{done} done, {skipped} skipped',
    acknowledgeAll: 'Acknowledge all ({n})',
    acknowledgeAllDone: '{n} alarms acknowledged',
    acknowledgeAllDone_one: '{n} alarm acknowledged',
    acknowledgeAllTitle: 'Acknowledge {n} open alarms?',
    acknowledgeAllTitle_one: 'Acknowledge {n} open alarm?',
    acknowledgeAllHint_all: 'Every alarm open now is acknowledged, with the note below. Acknowledged alarms send no more reminders; an alarm that opens meanwhile stays open.',
    acknowledgeAllHint_source: 'Every alarm of this item open now is acknowledged, with the note below. Acknowledged alarms send no more reminders; an alarm that opens meanwhile stays open.',
    acknowledgeAllHint_filtered: 'Every alarm open now that matches these filters is acknowledged, with the note below. Acknowledged alarms send no more reminders; an alarm that opens meanwhile stays open.',
    acknowledgeAllStopped: 'Acknowledge all stopped part way: {n} acknowledged. {message}',
    acknowledgeAllMore: '{n} alarms acknowledged. Some may still be open: press Acknowledge all again to go on.',
    acknowledgeAllMore_one: '{n} alarm acknowledged. Some may still be open: press Acknowledge all again to go on.',
    acknowledgeFailed: 'The alarms could not be acknowledged.',
    clearFailed: 'The alarms could not be cleared.',
    newPill: '{n} new alarms: show',
    newPill_one: '{n} new alarm: show',
    empty: 'No alarms match these filters.',
    loadError: 'The alarms could not be read.',
    assignee: 'Assignee',
    assigneeAny: 'Anyone',
    assigneeMe: 'Assigned to me',
    assigneeNone: 'Unassigned',
    assignedToMeCount: 'Assigned to me ({n})',
    bulkAssignMe: 'Assign to me ({n})',
    bulkUnassign: 'Unassign ({n})',
    assignFailed: 'The alarms could not be assigned.',
    export: 'Export CSV',
  },

  runbook: {
    title: 'Runbook',
    generic: 'No runbook text is set for this alarm. Look at what it is about and what it reported last, fix the cause, then clear the alarm with a note.',
  },

  related: {
    title: 'Related',
  },

  bell: {
    label: 'Alarms',
    count: '{n} alarms not resolved',
    viewAll: 'View all alarms',
    none: 'No open alarms',
    worst: 'most severe open: {severity}',
  },
} as const;

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type AlarmMessages = Widen<typeof ALARM_MESSAGES>;
export type AlarmMessagesInput = { [K in keyof AlarmMessages]?: Partial<AlarmMessages[K]> };

/** The groups of these texts: what the IoT kit hands over. */
export const ALARM_MESSAGE_GROUPS = Object.keys(ALARM_MESSAGES) as Array<keyof AlarmMessages>;

/** Defaults with a host's (partial) translations on top, group by group; a key these texts do not know is kept (harmless). */
export function mergeAlarmMessages(...layers: Array<AlarmMessagesInput | Record<string, Record<string, string> | undefined> | undefined>): AlarmMessages {
  const out: Record<string, Record<string, string>> = {};
  for (const [group, texts] of Object.entries(ALARM_MESSAGES)) out[group] = { ...texts };
  for (const layer of layers) {
    if (!layer) continue;
    for (const [group, texts] of Object.entries(layer)) {
      if (texts && out[group]) Object.assign(out[group], texts);
    }
  }
  return out as unknown as AlarmMessages;
}
