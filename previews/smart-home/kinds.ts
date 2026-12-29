// The widget types this preview offers. Left out: whatever loads something from another site (maps, embedded pages,
// pictures, video) and the heavy ones it has no data for (the 3D viewer, process diagrams, forms).

import type { BuiltinKindSpec, WidgetKindView } from '@/modules/app/WidgetKit/kind';
import { BUILTIN_KINDS } from '@/modules/app/WidgetKit/templates';
import { CHART_LINE_VIEW } from '@/modules/app/WidgetKit/views/LineChartView';
import { CHART_BAR_VIEW } from '@/modules/app/WidgetKit/views/BarChartView';
import { CHART_AREA_VIEW } from '@/modules/app/WidgetKit/views/AreaChartView';
import { CHART_PIE_VIEW } from '@/modules/app/WidgetKit/views/PieChartView';
import { STAT_VALUE_VIEW } from '@/modules/app/WidgetKit/views/StatValueView';
import { STAT_SPARKLINE_VIEW } from '@/modules/app/WidgetKit/views/StatSparklineView';
import { PROGRESS_VIEW } from '@/modules/app/WidgetKit/views/ProgressView';
import { GAUGE_VIEW } from '@/modules/app/WidgetKit/views/GaugeView';
import { STATE_VIEW } from '@/modules/app/WidgetKit/views/StateView';
import { DATA_TABLE_VIEW } from '@/modules/app/WidgetKit/views/DataTableView';
import { DATA_FEED_VIEW } from '@/modules/app/WidgetKit/views/DataFeedView';
import { CONTENT_MARKDOWN_VIEW } from '@/modules/app/WidgetKit/views/ContentMarkdownView';
import { CONTROL_BUTTON_VIEW } from '@/modules/app/WidgetKit/views/ControlButtonView';
import { CONTROL_SWITCH_VIEW } from '@/modules/app/WidgetKit/views/ControlSwitchView';
import { CONTROL_SLIDER_VIEW } from '@/modules/app/WidgetKit/views/ControlSliderView';
import { CONTROL_SETPOINT_VIEW } from '@/modules/app/WidgetKit/views/ControlSetpointView';

export const VIEWS: Readonly<Record<string, WidgetKindView>> = {
  'chart.line': CHART_LINE_VIEW,
  'chart.bar': CHART_BAR_VIEW,
  'chart.area': CHART_AREA_VIEW,
  'chart.pie': CHART_PIE_VIEW,
  'stat.value': STAT_VALUE_VIEW,
  'stat.sparkline': STAT_SPARKLINE_VIEW,
  'progress': PROGRESS_VIEW,
  'gauge': GAUGE_VIEW,
  'state': STATE_VIEW,
  'data.table': DATA_TABLE_VIEW,
  'data.feed': DATA_FEED_VIEW,
  'content.markdown': CONTENT_MARKDOWN_VIEW,
  'control.button': CONTROL_BUTTON_VIEW,
  'control.switch': CONTROL_SWITCH_VIEW,
  'control.slider': CONTROL_SLIDER_VIEW,
  'control.setpoint': CONTROL_SETPOINT_VIEW,
};

export const KINDS: readonly BuiltinKindSpec[] = BUILTIN_KINDS.filter((k) => k.type in VIEWS);
