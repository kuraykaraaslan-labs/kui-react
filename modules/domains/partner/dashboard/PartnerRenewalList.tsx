'use client';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { Table } from '@/modules/ui/Table';
import type { Column } from '@/modules/ui/Table';
import { fillPartnerText, formatPartnerDate } from '../format';
import type { PartnerRenewal } from '../types';

export type PartnerRenewalListMessages = {
  title: string;
  packageName: string;
  code: string;
  endsAt: string;
  /** `{days}` */
  empty: string;
};

export const DEFAULT_PARTNER_RENEWAL_LIST_MESSAGES: PartnerRenewalListMessages = {
  title: 'Renewals coming up',
  packageName: 'Package',
  code: 'Code',
  endsAt: 'Ends on',
  empty: 'No customer package ends in the next {days} days.',
};

type PartnerRenewalListProps = {
  /** The first to end first. */
  renewals: PartnerRenewal[];
  /** How far ahead the host looked; for the empty text. */
  days?: number;
  locale?: string;
  messages?: Partial<PartnerRenewalListMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

type Row = PartnerRenewal & Record<string, unknown>;

/** Customer packages that end soon: whom to ask about a renewal. */
export function PartnerRenewalList({ renewals, days = 90, locale, messages, className, ...rest }: PartnerRenewalListProps) {
  const m = { ...DEFAULT_PARTNER_RENEWAL_LIST_MESSAGES, ...messages };
  const columns: Column<Row>[] = [
    { key: 'packageName', header: m.packageName, render: (r) => <span className="font-medium text-text-primary">{r.packageName}</span> },
    { key: 'codeHint', header: m.code, render: (r) => (r.codeHint ? `…${r.codeHint}` : '—') },
    { key: 'endsAt', header: m.endsAt, align: 'right', render: (r) => <span className="tabular-nums">{formatPartnerDate(r.endsAt, locale)}</span> },
  ];
  return (
    <section aria-label={m.title} className={cn('space-y-3', className)} {...rest}>
      <h3 className="text-base font-semibold text-text-primary">{m.title}</h3>
      <Table<Row> columns={columns} rows={renewals as Row[]} caption={m.title} emptyMessage={fillPartnerText(m.empty, { days })} />
    </section>
  );
}
