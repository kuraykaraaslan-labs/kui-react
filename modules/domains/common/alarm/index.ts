// Barrel of the platform's alarm domain (NB docs/concepts/alarm): one set of alarm components for every source. The IoT kit
// (`domains/iot`) re-exports these and adds its own (the rule editor, the device tab).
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
