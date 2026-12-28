// Barrel of the platform's alarm domain (NB docs/concepts/alarm): one set of alarm components for every source. The IoT kit
// (`domains/iot`) re-exports these and adds its own (the rule editor, the device tab); its list and detail views are these over the IoT
// sources (`domains/iot/alarm/iot-alarm-bridge.ts`).
export * from './types';
export * from './messages';
export { AlarmTextProvider, useAlarmText } from './AlarmText';
export type { AlarmTextProviderProps } from './AlarmText';
export * from './alarm-severity';
export { AlarmSeverityBadge } from './AlarmSeverityBadge';
export type { AlarmSeverityBadgeProps } from './AlarmSeverityBadge';
export { AlarmStatusPill } from './AlarmStatusPill';
export type { AlarmStatusPillProps } from './AlarmStatusPill';
export { AlarmEventTimeline } from './AlarmEventTimeline';
export type { AlarmEventTimelineProps } from './AlarmEventTimeline';
export { AlarmAssigneeControl } from './AlarmAssigneeControl';
export type { AlarmAssigneeControlProps } from './AlarmAssigneeControl';
export { unchangedText, actionFailedText, acknowledgeAllNotice } from './alarm-results';
export * from './adapter';
export { AlarmAdapterProvider, useAlarmApi, useAlarmCapabilities, useAlarmNotify, useAlarmLiveOrPoll } from './AlarmAdapterProvider';
export type { AlarmAdapterProviderProps, AlarmCapabilitiesState } from './AlarmAdapterProvider';
export { compareMarks, markOf, type AlarmMark } from './alarm-marks';
export { acknowledgeAllOpen, ACKNOWLEDGE_ALL_MAX_ROUNDS } from './acknowledgeAll';
export type { AcknowledgeAllScope, AcknowledgeAllResult, AcknowledgeAllApi } from './acknowledgeAll';
export { AlarmListView, ALARM_SEARCH_MAX, ALARM_LIVE_REREAD_MS } from './AlarmListView';
export type { AlarmListViewProps } from './AlarmListView';
export { AlarmDetailHeader } from './AlarmDetailHeader';
export type { AlarmDetailHeaderProps } from './AlarmDetailHeader';
export { AlarmDetailView, mergeLiveAlarm } from './AlarmDetailView';
export type { AlarmDetailViewProps } from './AlarmDetailView';
export { useAlarmDeps, type AlarmDeps } from './AlarmAdapterProvider';
export {
  AlarmBellSync, EMPTY_ALARM_BELL, SEEN_MAX, ALARM_BELL_GRACE_MS, ALARM_BELL_POLL_MS, ALARM_BELL_REFRESH_MS, ALARM_BELL_REPAIR_MS,
  ALARM_BELL_START_WAIT_MS, alarmBellFrom, alarmCountsBehind, alarmsRunShort, applyAlarmEvent, compareAlarms,
} from './alarm-bell-state';
export type { AlarmBellApi, AlarmBellState, AlarmBellSyncOptions, AlarmEventResult, BellAlarm, BellAlarmEvent } from './alarm-bell-state';
export {
  AlarmBellMenu, AlarmBellPanel, AlarmBellSection, AlarmBellSource, useAlarmBell, useAlarmBellSource, worstOpen,
} from './AlarmBellMenu';
export type { AlarmBell, AlarmBellItem, AlarmBellMenuProps, AlarmBellSourceOptions, AlarmNotificationSource } from './AlarmBellMenu';
