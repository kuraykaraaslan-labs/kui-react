// Barrel exports for the CRM domain vertical (directory records, leads, deals, activities, merges, segments, consent,
// service cases, code cases (checklist, case rate), dashboard, and the partner portal's "My customers").
export * from './types';
export {
  fillCrmText, toCrmDate, formatCrmDate, formatCrmDateTime, formatCrmAmount, formatCrmMoney, sumByCurrency, formatMoneyList,
  dueState, hoursUntil,
} from './format';
export type { CrmDueState } from './format';
export {
  CRM_ACTIVITY_ICON, CRM_ACTIVITY_TONE, DEFAULT_CRM_ACTIVITY_KIND_LABELS,
} from './activity/activityKinds';
export type { CrmActivityKindLabels } from './activity/activityKinds';
export {
  pipelineTotals, weightedForecast, isRotting, dealActivityState, formatDealDay, matchesDeal, CRM_DEAL_ACTIVITY_STATES,
  CRM_QUOTE_STATUS_VARIANT, DEFAULT_CRM_QUOTE_STATUS_LABELS,
} from './pipeline/pipeline';
export type { CrmStageTotals, CrmDealActivityState, CrmQuoteStatusLabels } from './pipeline/pipeline';
export { defaultMergeChoice, mergePreview, mergeConflicts, isSameValue } from './merge/merge';
export type { CrmMergeChoice } from './merge/merge';
export {
  CRM_SEGMENT_OPERATORS, DEFAULT_CRM_SEGMENT_OPERATOR_LABELS, operatorNeedsValue, newCondition, newGroup, emptySegment,
  validateSegment, describeSegment, matchesSegment,
} from './segment/segment';
export type { CrmSegmentErrorCode, CrmSegmentOperatorLabels } from './segment/segment';
export { CRM_CONSENT_CHANNELS, CRM_CONSENT_PURPOSES, consentState, hasConsent } from './consent/consent';
export type { CrmConsentState } from './consent/consent';

export { RecordHeader, DEFAULT_RECORD_HEADER_MESSAGES } from './record/RecordHeader';
export type { RecordHeaderMessages, RecordHeaderProps } from './record/RecordHeader';
export { ActivityTimeline, DEFAULT_ACTIVITY_TIMELINE_MESSAGES } from './activity/ActivityTimeline';
export type { ActivityTimelineMessages, ActivityTimelineProps } from './activity/ActivityTimeline';
export { ActivityComposer, DEFAULT_ACTIVITY_COMPOSER_MESSAGES, smsParts } from './activity/ActivityComposer';
export type { ActivityComposerMessages, ActivityComposerProps, ActivityComposerValue, ActivityComposerTemplate } from './activity/ActivityComposer';
export { TaskList, DEFAULT_TASK_LIST_MESSAGES, countTasksByState } from './activity/TaskList';
export type { TaskListMessages, TaskListProps } from './activity/TaskList';
export { DueCalendar, DEFAULT_DUE_CALENDAR_MESSAGES } from './activity/DueCalendar';
export type { DueCalendarMessages, DueCalendarProps, DueCalendarView } from './activity/DueCalendar';
export { DealCard, DEFAULT_DEAL_CARD_MESSAGES } from './pipeline/DealCard';
export type { DealCardMessages, DealCardProps } from './pipeline/DealCard';
export { PipelineBoard, DEFAULT_PIPELINE_BOARD_MESSAGES, DEFAULT_QUICK_ADD_FIELDS } from './pipeline/PipelineBoard';
export type { PipelineBoardMessages, PipelineBoardProps, PipelineMoveExtra, PipelineQuickAddField, PipelineQuickAddValues } from './pipeline/PipelineBoard';
export { LeadCard, DEFAULT_LEAD_CARD_MESSAGES, CRM_LEAD_STATUS_VARIANT, leadSla } from './lead/LeadCard';
export type { LeadCardMessages, LeadCardProps, CrmLeadSla } from './lead/LeadCard';
export { MergeDialog, DEFAULT_MERGE_DIALOG_MESSAGES } from './merge/MergeDialog';
export type { MergeDialogMessages, MergeDialogProps, MergeDialogResult } from './merge/MergeDialog';
export { SegmentBuilder, DEFAULT_SEGMENT_BUILDER_MESSAGES } from './segment/SegmentBuilder';
export type { SegmentBuilderMessages, SegmentBuilderProps } from './segment/SegmentBuilder';
export { ConsentList, DEFAULT_CONSENT_LIST_MESSAGES } from './consent/ConsentList';
export type { ConsentListMessages, ConsentListProps } from './consent/ConsentList';
export { CaseThread, DEFAULT_CASE_THREAD_MESSAGES, CRM_CASE_STATUS_VARIANT } from './case/CaseThread';
export type { CaseThreadMessages, CaseThreadProps } from './case/CaseThread';
export { CaseChecklist, DEFAULT_CASE_CHECKLIST_MESSAGES, caseChecklistState, caseItemCounts } from './case/CaseChecklist';
export type { CaseChecklistMessages, CaseChecklistProps, CaseChecklistSummary } from './case/CaseChecklist';
export { CaseRateCard, DEFAULT_CASE_RATE_CARD_MESSAGES, caseRate } from './case/CaseRateCard';
export type { CaseRateCardMessages, CaseRateCardProps } from './case/CaseRateCard';
export { CrmDashboard, DEFAULT_CRM_DASHBOARD_MESSAGES } from './dashboard/CrmDashboard';
export type { CrmDashboardMessages, CrmDashboardProps, CrmDashboardCard, CrmDashboardSla } from './dashboard/CrmDashboard';
export { PartnerCustomerList, DEFAULT_PARTNER_CUSTOMER_LIST_MESSAGES } from './partner/PartnerCustomerList';
export type { PartnerCustomerListMessages, PartnerCustomerListProps } from './partner/PartnerCustomerList';
