// Numbers, dates and changes of a report in the reader's language, shared by the analytics and AI verticals.

export type InsightsFormat = {
  int: (v: number) => string
  compact: (v: number) => string
  percent: (fraction: number) => string
  position: (v: number) => string
  signedPercent: (fraction: number) => string
  day: (iso: string) => string
  date: (iso: string) => string
  dateTime: (iso: string) => string
}

/** Locale-aware number and date formats for the view (Intl only, no library). */
export function insightsFormat(locale?: string): InsightsFormat {
  const int = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  const pct = new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const signed = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' })
  const pos = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
  const asDate = (iso: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00Z` : iso)
  const safe = (f: Intl.DateTimeFormat, iso: string) => {
    const d = asDate(iso)
    return Number.isNaN(d.getTime()) ? iso : f.format(d)
  }
  return {
    int: (v) => int.format(v),
    compact: (v) => (Math.abs(v) >= 10000 ? compact.format(v) : int.format(v)),
    percent: (v) => pct.format(v),
    position: (v) => (v > 0 ? pos.format(v) : '–'),
    signedPercent: (v) => signed.format(v),
    day: (iso) => safe(day, iso),
    date: (iso) => safe(date, iso),
    dateTime: (iso) => safe(dateTime, iso),
  }
}

/**
 * The change from `previous` to `current` as a fraction (0.12 = +12 %), or null when there is nothing to compare
 * (no previous value). `lowerIsBetter` (average position) flips which direction is good.
 */
export function insightsDelta(current: number, previous: number | undefined, lowerIsBetter = false): { change: number; good: boolean | null } | null {
  if (previous === undefined || !Number.isFinite(previous) || previous <= 0 || !Number.isFinite(current)) return null
  const change = (current - previous) / previous
  if (change === 0) return { change: 0, good: null }
  return { change, good: lowerIsBetter ? change < 0 : change > 0 }
}
