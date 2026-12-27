// Explicit named re-exports for every component in the ui layer.
// Using explicit names (not `export * from`) lets bundlers tree-shake
// unused components out of downstream consumer bundles.

// Atoms
export { Accordion } from './Accordion';
export type { AccordionItem } from './Accordion';
export { Avatar, AvatarGroup } from './Avatar';
export { Badge } from './Badge';
export { BrandLogo } from './BrandLogo';
export { Button } from './Button';
export { Checkbox } from './Checkbox';
export { Countdown, DEFAULT_COUNTDOWN_LABELS, countdownLabels, splitRemaining } from './Countdown';
export type { CountdownProps, CountdownLabels, CountdownParts } from './Countdown';
export { DatePicker } from './DatePicker';
export { FileInput } from './FileInput';
export { Input } from './Input';
export { Label } from './Label';
export { UiMessagesProvider, useUiMessages, RequiredText, DEFAULT_UI_MESSAGES } from './UiMessages';
export type { UiMessages } from './UiMessages';
export { Progress } from './Progress';
export { RangeSlider } from './RangeSlider';
export { ScrollArea } from './ScrollArea';
export { Select, DEFAULT_SELECT_MESSAGES } from './Select';
export type { SelectOption, SelectMessages } from './Select';
export { Separator } from './Separator';
export { SkipLink, LiveRegion, Announcer } from './SkipLink';
export { Spinner } from './Spinner';
export { StarRating } from './StarRating';
export { StatCard } from './StatCard';
export { Statistic } from './Statistic';
export { Textarea } from './Textarea';
export { Toggle } from './Toggle';
export { TypingText } from './TypingText';
export type { TypingTextProps } from './TypingText';
export { TimeWindowPicker, DEFAULT_TIME_WINDOW_MESSAGES } from './TimeWindowPicker';
export type { TimeWindowValue, TimeWindowMessages } from './TimeWindowPicker';
export {
  ControlTile, ControlButton, ControlSwitch, ControlSlider, ControlSetpoint,
  DEFAULT_CONTROL_MESSAGES, asBoolean, toRange, validateSetpoint, snapToStep,
} from './ControlTile';
export type {
  ControlTileProps, ControlMessages, ControlButtonProps, ControlButtonMessages, ControlConfirmation,
  ControlSwitchProps, ControlSliderProps, ControlSetpointProps, ControlSetpointMessages, NumericRange, SetpointCheck,
} from './ControlTile';

// Molecules
export { AdvancedDataTable } from './AdvancedDataTable';
export { AlertBanner } from './AlertBanner';
export type { AlertAction } from './AlertBanner';
export { Breadcrumb } from './Breadcrumb';
export type { BreadcrumbItem, BreadcrumbTone } from './Breadcrumb';
export { ButtonGroup } from './ButtonGroup';
export { Callout, CALLOUT_VARIANTS } from './Callout';
export type { CalloutVariant } from './Callout';
export type { ButtonGroupItem } from './ButtonGroup';
export { Card } from './Card';
export { CheckboxGroup } from './CheckboxGroup';
export { ComboBox, DEFAULT_COMBOBOX_MESSAGES } from './ComboBox';
export type { ComboBoxOption, ComboBoxMessages } from './ComboBox';
export { FlipTiles } from './FlipTiles';
export type { FlipTilesProps, FlipTileItem, FlipTileTone, FlipTilesSize } from './FlipTiles';
export { Terminal, DEFAULT_TERMINAL_MESSAGES } from './Terminal';
export type {
  TerminalProps, TerminalSeed, TerminalCommand, TerminalContext, TerminalMessages, TerminalOutput, TerminalTone,
} from './Terminal';
export { ContentScoreBar } from './ContentScoreBar';
export type { ScoreRule } from './ContentScoreBar';
export { DataTable } from './DataTable';
export { DescriptionList } from './DescriptionList';
export type { DescriptionItem, DescriptionListMessages } from './DescriptionList';
export { BarList } from './BarList';
export type { BarListItem } from './BarList';
export { OrgChart, buildOrgTree } from './OrgChart';
export type { OrgTreeNode, OrgChartMessages } from './OrgChart';
export type { DataTableProps } from './DataTable';
export type {
  DataTableRowAction,
  DataTableQuery,
  DataTableFetchArgs,
  DataTableFetchResult,
  DataTableFilterField,
  DataTableFilterValues,
  DataTableRowState,
  DataTableCardContext,
  DataTableMessages,
} from './Table/types';
export { resolveRowActions } from './Table/parts/RowActionsCell';
export { DateRangePicker, TimePicker } from './DateRangePicker';
export type { DateRange } from './DateRangePicker';
export { DocPager } from './DocPager';
export type { DocPagerLink } from './DocPager';
export { RestrictedMark } from './RestrictedMark';
export { CodeBlock, CodeTabs } from './CodeBlock';
export { ShareBar } from './ShareBar';
export { CookieConsent } from './CookieConsent';
export type { CookieConsentProps, CookieConsentLabels } from './CookieConsent';
export { hasConsent, getStoredConsent, saveConsent, openConsentSettings, parseConsent, serializeConsent, consentCookie, readCookie, allChoices, DEFAULT_CATEGORIES, CONSENT_COOKIE, CONSENT_EVENT, CONSENT_OPEN_EVENT } from './CookieConsent.store';
export type { ConsentCategory, ConsentChoices, ConsentState } from './CookieConsent.store';
export type { ShareNetwork } from './ShareBar';
export { Drawer } from './Drawer';
export { DropdownMenu, arrangeMenuItems, mergeMenuItems } from './DropdownMenu';
export type { DropdownItem, DropdownMenuItem, DropdownSeparator, DropdownHeading, DropdownMenuSearch, ArrangeMenuOptions } from './DropdownMenu';
export { EmptyState } from './EmptyState';
export { ContributionBoundary } from './ContributionBoundary';
export type { ContributionBoundaryProps, ContributionBoundaryFallback, ContributionBoundaryFallbackProps } from './ContributionBoundary';
export { UnavailableContribution, UNAVAILABLE_REASONS, UNAVAILABLE_REASON_IDS } from './UnavailableContribution';
export type {
  UnavailableContributionProps,
  UnavailableContributionContent,
  UnavailableContributionAction,
  UnavailableContributionSize,
  UnavailableReason,
  UnavailableReasonMeta,
  UnavailableTone,
} from './UnavailableContribution';
export { MapView, MapCanvas } from './MapView';
export type { MapVariant, MapTooltipField, MapTooltipData, MapMarker, MapZone, MapRoute, MapTiles, MapTilesConfig, MapCanvasProps } from './MapView';
export { Modal } from './Modal';
export { AnnouncementDialog } from './AnnouncementDialog';
export type { AnnouncementDialogProps, AnnouncementSeverity } from './AnnouncementDialog';
export { MultiSelect, DEFAULT_MULTI_SELECT_MESSAGES } from './MultiSelect';
export type { MultiSelectOption, MultiSelectMessages } from './MultiSelect';
export { PageHeader } from './PageHeader';
export type { PageHeaderAction } from './PageHeader';
export { Pagination } from './Pagination';
export { Popconfirm } from './Popconfirm';
export { Popover } from './Popover';
export { RadioGroup } from './RadioGroup';
export type { RadioOption } from './RadioGroup';
export { SearchBar } from './SearchBar';
export { ServerDataTable } from './ServerDataTable';
export { SkeletonLine, SkeletonAvatar, SkeletonText, SkeletonCard, SkeletonTableRow } from './Skeleton';
export { Slider } from './Slider';
export { Stepper } from './Stepper';
export type { StepItem, StepState } from './Stepper';
export { TabButton } from './TabButton';
export { TabGroup } from './TabGroup';
export type { Tab, TabErrorContext } from './TabGroup';
export { Table } from './Table';
export type { TableColumn } from './Table';
export { TableOfContents } from './TableOfContents';
export type { TocItem } from './TableOfContents';
export { TagInput } from './TagInput';
export { Toast, ToastProvider, ToastRegion } from './Toast';
export type { ToastAction, ToastPosition } from './Toast';
export { Tooltip } from './Tooltip';
export { TreeView, applyTreeMove, DEFAULT_TREE_MESSAGES } from './TreeView';
export type { TreeNode, TreeMoveTarget } from './TreeView';
export { VideoPlayer } from './VideoPlayer';
export type { QualityOption, SubtitleTrack, AudioTrackOption } from './VideoPlayer';
export { ViewToggle } from './ViewToggle';
export type { ViewOrientation } from './ViewToggle';

// Lazy wrappers (next/dynamic, ssr:false) for heavy components
export { LazyDataTable, LazyAdvancedDataTable, LazyServerDataTable, LazyDateRangePicker, LazyMapView, LazyVideoPlayer } from './lazy';

// Zustand toast store — programmatic API
export { useToastStore, toast, getEffectiveDuration } from './Toast.store';
export type { ToastItem, ToastVariant, ToastItemAction } from './Toast.store';
export { BulkActionTable } from './BulkActionTable';
export type { BulkActionTableProps, BulkAction } from './BulkActionTable';
export { Timeline } from './Timeline';
export type { TimelineProps, TimelineItem } from './Timeline';

// Observability components (virtualised lists, trace and service views)
export { TraceWaterfall, DEFAULT_TRACE_WATERFALL_MESSAGES, buildTraceTree, criticalPathIds, rulerTicks } from './TraceWaterfall';
export type { TraceWaterfallProps, TraceWaterfallMessages, TraceSpan, TraceSpanInfo, SpanStatus } from './TraceWaterfall';
export { LogViewer, useLogStream, DEFAULT_LOG_VIEWER_MESSAGES } from './LogViewer';
export type { LogViewerProps, LogViewerMessages, LogLine, LogSeverity, LogFieldValue, LogStream, UseLogStreamOptions } from './LogViewer';
export { ServiceMap, DEFAULT_SERVICE_MAP_MESSAGES, layoutServiceMap } from './ServiceMap';
export type { ServiceMapProps, ServiceMapMessages, ServiceNode, ServiceEdge, ServiceHealth, MapLayout } from './ServiceMap';
export { CitationChip, EvidenceList, CitedText, evidenceDomId, DEFAULT_EVIDENCE_MESSAGES } from './Evidence';
export type { CitationChipProps, EvidenceListProps, CitedTextProps, EvidenceItem, EvidenceKind, DroppedClaim, EvidenceMessages } from './Evidence';
export { DayBarChart, dayStatus, meanAvailability, statusCounts, fillDays, DEFAULT_DAY_THRESHOLDS, DEFAULT_DAY_BAR_CHART_MESSAGES } from './DayBarChart';
export type { DayBarChartProps, DayBarChartMessages, DayBar, DayIncident, DayStatus, DayThresholds, DayIncidentSeverity } from './DayBarChart';
export { AiHumanDraftEditor, DEFAULT_AI_HUMAN_DRAFT_EDITOR_MESSAGES, buildSegments, applySegments } from './AiHumanDraftEditor';
export type { AiHumanDraftEditorProps, AiHumanDraftEditorMessages, Hunk, Segment } from './AiHumanDraftEditor';
export { ConversationTimeline, DEFAULT_CONVERSATION_TIMELINE_MESSAGES, computeTotals, formatCost } from './ConversationTimeline';
export type { ConversationTimelineProps, ConversationTimelineMessages, ConversationStep, StepType, StepStatus, StepTokens, Totals } from './ConversationTimeline';
export { InlineEditList, DEFAULT_INLINE_EDIT_LIST_MESSAGES } from './InlineEditList';
export type { InlineEditListProps, InlineEditListMessages, InlineEditItem, InlineEditChange, InlineEditorContext } from './InlineEditList';
export { LocaleSwitcher, localeDirection, DEFAULT_LOCALE_SWITCHER_MESSAGES, LOCALE_SEARCH_THRESHOLD, LocaleFlag, hasLocaleFlag, localeFlagKey, LOCALE_FLAGS } from './LocaleSwitcher';
export type { LocaleSwitcherProps, LocaleSwitcherMessages, LocaleOption, LocaleFlagProps } from './LocaleSwitcher';
export { IconPicker, DEFAULT_ICON_PICKER_MESSAGES, iconNameOf, iconValueOf, loadSolidIcons, clearRecentIcons } from './IconPicker';
export type { IconPickerProps, IconPickerMessages, SolidIcon } from './IconPicker';
export { TranslatableField, DEFAULT_TRANSLATABLE_FIELD_MESSAGES } from './TranslatableField';
export type { TranslatableFieldProps, TranslatableFieldMessages, TranslatableLanguage, TranslatableSuggestion } from './TranslatableField';
export { ChatThread, ChatBubble, ChatTypingIndicator, TypingDots, formatAttachmentSize, DEFAULT_CHAT_THREAD_MESSAGES } from './ChatThread';
export type { ChatThreadProps, ChatThreadMessages, ChatThreadMessage, ChatThreadAuthor, ChatThreadTyper, ChatBubbleProps, ChatTypingIndicatorProps, ChatAttachment, ChatDeliveryStatus, ChatMessageAction, ChatSide } from './ChatThread';
export { AssistantLauncher, AssistantSources, AssistantCard, AssistantQuickReplies, AssistantQuote, DEFAULT_ASSISTANT_LAUNCHER_MESSAGES, AssistantAskBox, DEFAULT_ASSISTANT_ASK_BOX_MESSAGES } from './AssistantLauncher';
export type { AssistantLauncherProps, AssistantLauncherMessages, AssistantConsent, AssistantTeaser, AssistantSource, AssistantSourcesProps, AssistantCardProps, AssistantQuickReply, AssistantQuickRepliesProps, AssistantQuoteProps, AssistantAskBoxProps, AssistantAskBoxMessages } from './AssistantLauncher';
export { ImportWizard } from './ImportWizard';
export type { ImportWizardProps, ImportAdapter, ImportTarget, ImportJob, ImportField, ImportFollowUp, ImportRowProblem, ImportStrategy } from './ImportWizard';
export { WorldMap, DEFAULT_WORLD_MAP_MESSAGES, WORLD_MAP_STEPS, regionName, sequentialFill, valueClasses, valueLevel } from './WorldMap';
export type { WorldMapProps, WorldMapMessages, WorldMapScale, WorldMapClass } from './WorldMap';
