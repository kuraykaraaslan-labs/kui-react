'use client';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPaperPlane } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Table } from '@/modules/ui/Table';
import type { Column } from '@/modules/ui/Table';
import { fillPartnerText, formatDiscount } from '../format';
import { PartnerStatusBadge } from '../membership/PartnerStatusBadge';
import type { PartnerIntegrator, PartnerMembershipStatus } from '../types';

export type IntegratorListMessages = {
  title: string;
  caption: string;
  name: string;
  level: string;
  status: string;
  registrations: string;
  passedOn: string;
  /** `{discount}` */
  passedOnValue: string;
  noLevel: string;
  invite: string;
  /** Accessible name of a row's open link: `{name}`. */
  open: string;
  empty: string;
};

export const DEFAULT_INTEGRATOR_LIST_MESSAGES: IntegratorListMessages = {
  title: 'Integrators',
  caption: 'Integrators working through you',
  name: 'Integrator',
  level: 'Level',
  status: 'Status',
  registrations: 'Open registrations',
  passedOn: 'Discount passed on',
  passedOnValue: '{discount}',
  noLevel: '—',
  invite: 'Invite an integrator',
  open: 'Open {name}',
  empty: 'No integrators yet. Invite one to apply under you.',
};

type IntegratorListProps = {
  integrators: PartnerIntegrator[];
  /** Shows "Invite an integrator". */
  onInvite?: () => void;
  /** Makes each name a button (opens the integrator's details). */
  onOpen?: (integrator: PartnerIntegrator) => void;
  /** Shows the discount the distributor passes on (its own record). */
  showPassedOn?: boolean;
  percentFormat?: string;
  statusLabels?: Partial<Record<PartnerMembershipStatus, string>>;
  hideTitle?: boolean;
  messages?: Partial<IntegratorListMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

type Row = PartnerIntegrator & Record<string, unknown>;

/** A distributor's integrators: level, status, open registrations, and an invite. */
export function IntegratorList({
  integrators,
  onInvite,
  onOpen,
  showPassedOn = false,
  percentFormat,
  statusLabels,
  hideTitle = false,
  messages,
  className,
  ...rest
}: IntegratorListProps) {
  const m = { ...DEFAULT_INTEGRATOR_LIST_MESSAGES, ...messages };

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: m.name,
      sortable: true,
      render: (i) => (
        <div className="min-w-0">
          {onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(i)}
              aria-label={fillPartnerText(m.open, { name: i.name })}
              className="font-medium text-primary hover:underline rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {i.name}
            </button>
          ) : (
            <span className="font-medium text-text-primary">{i.name}</span>
          )}
          {i.country && <p className="text-xs text-text-secondary">{i.country}</p>}
        </div>
      ),
    },
    {
      key: 'level',
      header: m.level,
      sortValue: (i) => i.level?.discount ?? -1,
      sortable: true,
      render: (i) =>
        i.level ? (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="text-text-primary">{i.level.name}</span>
            {i.level.discount !== undefined && (
              <Badge variant="primary" size="sm" className="tabular-nums">{formatDiscount(i.level.discount, percentFormat)}</Badge>
            )}
          </span>
        ) : (
          <span className="text-text-secondary">{m.noLevel}</span>
        ),
    },
    {
      key: 'status',
      header: m.status,
      render: (i) => <PartnerStatusBadge status={i.status} labels={statusLabels} size="sm" />,
    },
    {
      key: 'openRegistrations',
      header: m.registrations,
      align: 'right',
      sortable: true,
      render: (i) => <span className="tabular-nums">{i.openRegistrations ?? 0}</span>,
    },
  ];

  if (showPassedOn) {
    columns.push({
      key: 'passedOnDiscount',
      header: m.passedOn,
      align: 'right',
      render: (i) =>
        i.passedOnDiscount !== undefined ? (
          <span className="tabular-nums">{fillPartnerText(m.passedOnValue, { discount: formatDiscount(i.passedOnDiscount, percentFormat) })}</span>
        ) : (
          <span className="text-text-secondary">{m.noLevel}</span>
        ),
    });
  }

  return (
    <section aria-label={m.title} className={cn('space-y-3', className)} {...rest}>
      {(!hideTitle || onInvite) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!hideTitle ? <h3 className="text-base font-semibold text-text-primary">{m.title}</h3> : <span />}
          {onInvite && (
            <Button
              variant="primary"
              size="sm"
              onClick={onInvite}
              iconLeft={<FontAwesomeIcon icon={faPaperPlane} className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {m.invite}
            </Button>
          )}
        </div>
      )}
      <Table<Row> columns={columns} rows={integrators as Row[]} caption={m.caption} emptyMessage={m.empty} />
    </section>
  );
}
