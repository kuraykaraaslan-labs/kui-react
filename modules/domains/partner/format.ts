import type { PartnerLevelRef, PartnerMoneyValue } from './types';

/** Replaces `{name}` placeholders in a message. Unknown placeholders stay as written. */
export function fillPartnerText(template: string, values: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

/** A date input as a Date, or null when absent or not a real date. */
export function toPartnerDate(value: string | Date | undefined | null): Date | null {
  if (value === undefined || value === null || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * A calendar date ("Mar 1, 2027"). Date-only strings (`2027-03-01`) are UTC midnight, so the default time zone is UTC:
 * the day never shifts with the viewer's zone. Pass `timeZone` for instants.
 */
export function formatPartnerDate(
  value: string | Date | undefined | null,
  locale = 'en-US',
  timeZone = 'UTC',
): string {
  const d = toPartnerDate(value);
  if (!d) return '';
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone }).format(d);
}

/** A money value: a host-formatted string as is, `{ amount, currency }` with Intl and no decimals. */
export function formatPartnerMoney(value: PartnerMoneyValue | undefined | null, locale = 'en-US'): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  return formatPartnerAmount(value.amount, value.currency, locale);
}

/** An amount in major units of a currency code, no decimals. Falls back to "1,500 XYZ" for a code Intl rejects. */
export function formatPartnerAmount(amount: number, currency: string, locale = 'en-US'): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(amount);
  } catch {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount)} ${currency}`;
  }
}

/** "30 %" (the programme writes a space before the sign; `percentFormat` overrides, `{value}`). */
export function formatDiscount(discount: number | undefined, percentFormat = '{value} %'): string {
  if (discount === undefined) return '';
  return fillPartnerText(percentFormat, { value: discount });
}

/** "Registered integrator, 30 %" or just the name when the discount is unknown. */
export function formatLevelRef(level: PartnerLevelRef | undefined, percentFormat?: string): string {
  if (!level) return '';
  if (level.discount === undefined) return level.name;
  return `${level.name}, ${formatDiscount(level.discount, percentFormat)}`;
}

/** Whole days from `now` to `date` (negative when past; null when no date). */
export function daysUntil(date: string | Date | undefined | null, now: Date | number = Date.now()): number | null {
  const d = toPartnerDate(date);
  if (!d) return null;
  const nowMs = typeof now === 'number' ? now : now.getTime();
  return Math.ceil((d.getTime() - nowMs) / 86_400_000);
}

/** Share of `total` against `threshold` in percent, clamped to 0–100 (100 when there is no positive threshold). */
export function progressPercent(total: number, threshold: number | undefined): number {
  if (threshold === undefined || threshold <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((total / threshold) * 100)));
}

/** An amount of a purchase figure: with its host label ("250,000 TL") when given, else formatted from the code. */
export function formatFigureAmount(amount: number, figure: { currency: string; label?: string }, locale = 'en-US'): string {
  if (figure.label) return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount)} ${figure.label}`;
  return formatPartnerAmount(amount, figure.currency, locale);
}
