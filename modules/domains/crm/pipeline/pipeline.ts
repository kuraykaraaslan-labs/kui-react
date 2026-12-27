import type { Money } from '../../common/MoneyTypes';
import { sumByCurrency, toCrmDate } from '../format';
import type { CrmDeal, CrmQuoteStatus, CrmStage } from '../types';

export type CrmStageTotals = {
  stageId: string;
  count: number;
  /** Per currency, in the order the currencies first appear. */
  total: Money[];
  /** `total` × the stage's probability. */
  weighted: Money[];
};

/** Count, total and weighted total of every stage (amounts in different currencies are kept apart). */
export function pipelineTotals(stages: CrmStage[], deals: CrmDeal[]): CrmStageTotals[] {
  return stages.map((stage) => {
    const inStage = deals.filter((d) => d.stageId === stage.id);
    const values = inStage.map((d) => d.value);
    return {
      stageId: stage.id,
      count: inStage.length,
      total: sumByCurrency(values),
      weighted: sumByCurrency(values, () => stage.probability / 100),
    };
  });
}

/** The open pipeline's weighted forecast (won and lost stages left out). */
export function weightedForecast(stages: CrmStage[], deals: CrmDeal[]): Money[] {
  const open = new Map(stages.filter((s) => (s.kind ?? 'open') === 'open').map((s) => [s.id, s.probability]));
  const inOpen = deals.filter((d) => open.has(d.stageId));
  return sumByCurrency(inOpen.map((d) => d.value), (i) => (open.get(inOpen[i].stageId) ?? 0) / 100);
}

/** A deal idle longer than its stage's rotting days. */
export function isRotting(deal: CrmDeal, stage: CrmStage | undefined): boolean {
  if (!stage?.rottingDays || deal.idleDays === undefined) return false;
  if ((stage.kind ?? 'open') !== 'open') return false;
  return deal.idleDays >= stage.rottingDays;
}

/** What a deal's next activity says: past its day, due today, planned (later, or without a date), or nothing planned. */
export type CrmDealActivityState = 'overdue' | 'today' | 'planned' | 'none';

export const CRM_DEAL_ACTIVITY_STATES: readonly CrmDealActivityState[] = ['overdue', 'today', 'planned', 'none'];

/** The calendar day (YYYY-MM-DD) of a time in `timeZone`; a date without a time is that day everywhere. */
function dayOf(value: string | Date | number, timeZone?: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = toCrmDate(value);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/**
 * The state of a deal's next activity against the server's `now`, by calendar day in `timeZone`: a call due this
 * morning is still today's work, not overdue (a task's own due state, `dueState`, goes by the hour).
 */
export function dealActivityState(deal: CrmDeal, now: string | Date | number, timeZone?: string): CrmDealActivityState {
  if (!deal.nextActivity) return 'none';
  const due = deal.nextActivity.dueAt ? dayOf(deal.nextActivity.dueAt, timeZone) : '';
  const today = dayOf(now, timeZone);
  if (due === '' || today === '' || due > today) return 'planned';
  return due === today ? 'today' : 'overdue';
}

/** A due day for a card: "Dec 28", with the year when it is not `now`'s. */
export function formatDealDay(value: string, locale = 'en-US', now?: string | Date | number, timeZone?: string): string {
  const day = dayOf(value, timeZone);
  if (day === '') return '';
  const sameYear = now === undefined || dayOf(now, timeZone).slice(0, 4) === day.slice(0, 4);
  return new Intl.DateTimeFormat(locale, {
    month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric', timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`));
}

/** Whether every word of the search is somewhere in what the deal's card shows. An empty search matches all. */
export function matchesDeal(deal: CrmDeal, search: string, locale = 'en-US'): boolean {
  const words = search.toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = [
    deal.title, deal.company, deal.person, deal.owner?.name, deal.partner, deal.nextStep, deal.nextActivity?.subject,
    deal.quote?.number, ...(deal.tags ?? []).map((t) => t.label),
  ].filter(Boolean).join('\n').toLocaleLowerCase(locale);
  return words.every((w) => text.includes(w));
}

/** The badge tone of a quote's status. */
export const CRM_QUOTE_STATUS_VARIANT: Record<CrmQuoteStatus, 'success' | 'warning' | 'info' | 'error' | 'neutral'> = {
  draft: 'neutral',
  approval: 'warning',
  approved: 'info',
  sent: 'info',
  accepted: 'success',
  ordered: 'success',
  paid: 'success',
  expired: 'warning',
  superseded: 'neutral',
  withdrawn: 'error',
};

export type CrmQuoteStatusLabels = Record<CrmQuoteStatus, string>;

export const DEFAULT_CRM_QUOTE_STATUS_LABELS: CrmQuoteStatusLabels = {
  draft: 'Draft',
  approval: 'Waiting for approval',
  approved: 'Approved',
  sent: 'Sent',
  accepted: 'Accepted',
  ordered: 'Ordered',
  paid: 'Paid',
  expired: 'Expired',
  superseded: 'Replaced by a newer version',
  withdrawn: 'Withdrawn',
};
