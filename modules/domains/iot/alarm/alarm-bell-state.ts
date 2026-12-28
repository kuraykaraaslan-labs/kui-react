import type { Alarm, AlarmCounts } from '../types/alarm';
import { alarmBellFrom as platformAlarmBellFrom } from '../../common/alarm/alarm-bell-state';
import type {
  AlarmBellApi as PlatformAlarmBellApi, AlarmBellState as PlatformAlarmBellState, AlarmBellSyncOptions as PlatformAlarmBellSyncOptions,
  AlarmEventResult as PlatformAlarmEventResult, BellAlarm,
} from '../../common/alarm/alarm-bell-state';

/*
 * The bell's alarms, kept from the live events (NB phase 40, D40-9): the platform's (`domains/common/alarm/alarm-bell-state.ts`, NB
 * docs/concepts/alarm 03.3), which says how the counts and the latest alarms follow the events and when the host is asked. Its types take the
 * IoT alarm here by default.
 */
export {
  ALARM_BELL_GRACE_MS, ALARM_BELL_POLL_MS, ALARM_BELL_REFRESH_MS, ALARM_BELL_REPAIR_MS, ALARM_BELL_START_WAIT_MS, AlarmBellSync, EMPTY_ALARM_BELL,
  SEEN_MAX, alarmCountsBehind, alarmsRunShort, applyAlarmEvent, compareAlarms, compareMarks, type AlarmMark, type BellAlarm,
} from '../../common/alarm/alarm-bell-state';

export type AlarmBellState<T extends BellAlarm = Alarm> = PlatformAlarmBellState<T>;
export type AlarmEventResult<T extends BellAlarm = Alarm> = PlatformAlarmEventResult<T>;
export type AlarmBellSyncOptions<T extends BellAlarm = Alarm> = PlatformAlarmBellSyncOptions<T>;
export type AlarmBellApi<T extends BellAlarm = Alarm> = PlatformAlarmBellApi<T>;

/** The state of an answer of the counts and the list (the list in the host's order), of IoT alarms. */
export function alarmBellFrom(counts: AlarmCounts, items: readonly Alarm[], limit: number): AlarmBellState {
  return platformAlarmBellFrom<Alarm>(counts, items, limit);
}
