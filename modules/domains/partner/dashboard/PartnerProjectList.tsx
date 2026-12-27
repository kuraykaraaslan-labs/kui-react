'use client';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Table } from '@/modules/ui/Table';
import type { Column } from '@/modules/ui/Table';
import { formatPartnerDate } from '../format';
import type { PartnerProject } from '../types';

export type PartnerProjectListMessages = {
  title: string;
  customer: string;
  country: string;
  status: string;
  date: string;
  register: string;
  empty: string;
};

export const DEFAULT_PARTNER_PROJECT_LIST_MESSAGES: PartnerProjectListMessages = {
  title: 'Latest projects',
  customer: 'Customer',
  country: 'Country',
  status: 'Status',
  date: 'Date',
  register: 'Register a deal',
  empty: 'No projects yet. Register a deal to protect your customer; it appears here.',
};

type PartnerProjectListProps = {
  projects: PartnerProject[];
  /** Shows "Register a deal". */
  onRegister?: () => void;
  locale?: string;
  messages?: Partial<PartnerProjectListMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

type Row = PartnerProject & Record<string, unknown>;

/** The partner's latest deal registrations; a distributor's integrators are named under the customer. */
export function PartnerProjectList({ projects, onRegister, locale, messages, className, ...rest }: PartnerProjectListProps) {
  const m = { ...DEFAULT_PARTNER_PROJECT_LIST_MESSAGES, ...messages };
  const columns: Column<Row>[] = [
    {
      key: 'customer',
      header: m.customer,
      render: (p) => (
        <div className="min-w-0">
          <span className="font-medium text-text-primary">{p.customer}</span>
          {p.registeredBy && <p className="text-xs text-text-secondary">{p.registeredBy}</p>}
        </div>
      ),
    },
    { key: 'country', header: m.country, render: (p) => p.country ?? '—' },
    { key: 'status', header: m.status, render: (p) => <Badge variant={p.tone ?? 'neutral'} size="sm" dot>{p.statusLabel}</Badge> },
    { key: 'date', header: m.date, align: 'right', render: (p) => <span className="tabular-nums">{formatPartnerDate(p.date, locale)}</span> },
  ];
  return (
    <section aria-label={m.title} className={cn('space-y-3', className)} {...rest}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-text-primary">{m.title}</h3>
        {onRegister && <Button variant="outline" size="sm" onClick={onRegister}>{m.register}</Button>}
      </div>
      <Table<Row> columns={columns} rows={projects as Row[]} caption={m.title} emptyMessage={m.empty} />
    </section>
  );
}
