'use client';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { fillPartnerText, formatDiscount, formatPartnerDate, formatPartnerMoney } from '../format';
import type { PartnerMoneyValue, PartnerYearFigures } from '../types';

export type PartnerFiguresMessages = {
  title: string;
  completed: string;
  /** `{count}` */
  completedMore: string;
  renewals: string;
  /** `{days}` and `{count}` */
  renewalsMore: string;
  gain: string;
  /** `{amount}` */
  gainMore: string;
  gainNote: string;
  open: string;
  /** `{count}` */
  openMore: string;
  discount: string;
  since: string;
  /** `{date}` */
  sinceMore: string;
};

export const DEFAULT_PARTNER_FIGURES_MESSAGES: PartnerFiguresMessages = {
  title: 'Your year',
  completed: 'Projects completed this year',
  completedMore: 'In total: {count}',
  renewals: 'Renewals this year',
  renewalsMore: 'Ending in the next {days} days: {count}',
  gain: 'Estimated gain this year',
  gainMore: 'Since you joined: {amount}',
  gainNote:
    'Estimated gain: the list price of the codes you bought less what you paid, before VAT. It is what you earn when you sell at list price.',
  open: 'Open projects',
  openMore: 'Registered in total: {count}',
  discount: 'Your discount',
  since: 'Partner since',
  sinceMore: 'Next review: {date}',
};

type PartnerFiguresProps = {
  figures: PartnerYearFigures;
  locale?: string;
  percentFormat?: string;
  messages?: Partial<PartnerFiguresMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

type Tile = { id: string; label: string; value: string; more?: string };

/** The partner's year as tiles: completed projects, renewals, estimated gain, open projects, discount, partner since. */
export function PartnerFigures({ figures, locale = 'en-US', percentFormat, messages, className, ...rest }: PartnerFiguresProps) {
  const m = { ...DEFAULT_PARTNER_FIGURES_MESSAGES, ...messages };
  const { completed, open, renewals, gain, level, memberSince, nextReviewAt } = figures;
  const number = (n: number) => new Intl.NumberFormat(locale).format(n);
  // Currencies are never added up: "€720 + TRY 1,500".
  const money = (list: PartnerMoneyValue[]) => list.map((v) => formatPartnerMoney(v, locale)).join(' + ') || number(0);

  const tiles: Tile[] = [
    { id: 'completed', label: m.completed, value: number(completed.year), more: fillPartnerText(m.completedMore, { count: number(completed.total) }) },
  ];
  if (renewals) {
    tiles.push({
      id: 'renewals',
      label: m.renewals,
      value: number(renewals.year),
      more: fillPartnerText(m.renewalsMore, { days: renewals.days, count: number(renewals.ending) }),
    });
  }
  if (gain) {
    tiles.push({ id: 'gain', label: m.gain, value: money(gain.year), more: fillPartnerText(m.gainMore, { amount: money(gain.total) }) });
  }
  tiles.push({ id: 'open', label: m.open, value: number(open.count), more: fillPartnerText(m.openMore, { count: number(open.registered) }) });
  if (level?.discount !== undefined) {
    tiles.push({ id: 'discount', label: m.discount, value: formatDiscount(level.discount, percentFormat), more: level.name });
  }
  if (memberSince) {
    tiles.push({
      id: 'since',
      label: m.since,
      value: formatPartnerDate(memberSince, locale),
      more: nextReviewAt ? fillPartnerText(m.sinceMore, { date: formatPartnerDate(nextReviewAt, locale) }) : undefined,
    });
  }

  return (
    <section aria-label={m.title} className={cn('space-y-3', className)} {...rest}>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.id} className="flex flex-col gap-1 rounded-xl border border-border bg-surface-raised px-5 py-4">
            <dt className="text-xs text-text-secondary">{t.label}</dt>
            <dd className="text-2xl font-bold tabular-nums text-text-primary">{t.value}</dd>
            {t.more && <dd className="text-xs text-text-secondary">{t.more}</dd>}
          </div>
        ))}
      </dl>
      {gain && <p className="text-xs text-text-secondary">{m.gainNote}</p>}
    </section>
  );
}
