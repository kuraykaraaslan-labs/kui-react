import type { SearchEngineId } from '../types'

/** Each engine's fixed series colour (validated set, `--chart-*` tokens). Identity follows the engine, never its rank. */
export const ENGINE_COLOR: Record<SearchEngineId, string> = {
  gsc: 'var(--chart-1)',
  bing: 'var(--chart-2)',
  yandex: 'var(--chart-3)',
}

/** A single-series chart (one source's metric) uses the first slot. */
export const SINGLE_SERIES_COLOR = 'var(--chart-1)'

export { insightsFormat, type InsightsFormat } from '@/modules/domains/common/metrics/metrics'
