import type { AlarmSeverity, AlarmStatus } from './types';

/** Where an alarm stands: a later state has a later status, or the same status after more occurrences. */
export type AlarmMark = { status: AlarmStatus; severity: AlarmSeverity; occurrences: number };

const RANK: Record<AlarmStatus, number> = { OPEN: 0, ACKNOWLEDGED: 1, RESOLVED: 2 };

/** An alarm's mark (no occurrences counted: one). */
export const markOf = (a: { status: AlarmStatus; severity: AlarmSeverity; occurrences?: number }): AlarmMark => (
  { status: a.status, severity: a.severity, occurrences: a.occurrences ?? 1 }
);

/** < 0: `a` is an older state of the alarm than `b`; 0: the same; > 0: newer. An alarm only moves forward, so an older event is late. */
export function compareMarks(a: AlarmMark, b: AlarmMark): number {
  return RANK[a.status] - RANK[b.status] || a.occurrences - b.occurrences;
}
