import type { RequestTone } from './types';

/** The statuses every kind has, and the confirmer's two. A kind's own statuses come with their label and tone. */
export const DEFAULT_REQUEST_STATUSES: Record<string, { label: string; tone: RequestTone }> = {
  awaiting: { label: 'Awaiting confirmation', tone: 'warning' },
  new: { label: 'New', tone: 'info' },
  progress: { label: 'In progress', tone: 'info' },
  quoted: { label: 'Quote sent', tone: 'primary' },
  approved: { label: 'Approved', tone: 'success' },
  won: { label: 'Won', tone: 'success' },
  lost: { label: 'Lost', tone: 'neutral' },
  rejected: { label: 'Rejected', tone: 'error' },
  expired: { label: 'Expired', tone: 'neutral' },
};

/** Label and tone of a status: the request's own, else the defaults (merged with `labels`), else the key itself. */
export function requestStatusMeta(
  status: string,
  own?: { label?: string; tone?: RequestTone },
  labels?: Partial<Record<string, string>>,
): { label: string; tone: RequestTone } {
  const base = DEFAULT_REQUEST_STATUSES[status];
  return {
    label: own?.label ?? labels?.[status] ?? base?.label ?? status,
    tone: own?.tone ?? base?.tone ?? 'neutral',
  };
}

export function fillRequestText(template: string, values: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

/** A date-only or ISO date as a short date, in UTC so the day never shifts; '' when not a date. */
export function formatRequestDate(value: string | null | undefined, locale = 'en-US', timeZone = 'UTC'): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone }).format(d);
}
