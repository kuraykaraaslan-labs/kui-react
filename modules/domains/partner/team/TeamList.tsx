'use client';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCertificate, faUserMinus, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Avatar } from '@/modules/ui/Avatar';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Table } from '@/modules/ui/Table';
import type { Column } from '@/modules/ui/Table';
import { fillPartnerText, formatPartnerDate } from '../format';
import type { PartnerPerson, PartnerPortalRole } from '../types';

export type TeamListMessages = {
  title: string;
  caption: string;
  person: string;
  role: string;
  certification: string;
  actions: string;
  partner_admin: string;
  member: string;
  /** `{date}` */
  certifiedOn: string;
  notCertified: string;
  requestAdd: string;
  /** Accessible name of a row's remove request: `{name}`. */
  requestRemove: string;
  removeLabel: string;
  /** Under the list when changes go through an administrator. */
  requestHint: string;
  empty: string;
};

export const DEFAULT_TEAM_LIST_MESSAGES: TeamListMessages = {
  title: 'Team',
  caption: 'People of the company',
  person: 'Person',
  role: 'Portal role',
  certification: 'Certification',
  actions: 'Actions',
  partner_admin: 'Partner admin',
  member: 'Member',
  certifiedOn: 'Certified {date}',
  notCertified: 'Not certified',
  requestAdd: 'Request to add a person',
  requestRemove: 'Request to remove {name}',
  removeLabel: 'Request removal',
  requestHint: 'Changes are sent as a request; an administrator approves them.',
  empty: 'No people yet.',
};

type TeamListProps = {
  people: PartnerPerson[];
  locale?: string;
  /** Shows "Request to add a person". */
  onRequestAdd?: () => void;
  /** Shows a remove request per row (not for `currentPersonId`). */
  onRequestRemove?: (person: PartnerPerson) => void;
  /** The signed-in person (no remove request on their own row). */
  currentPersonId?: string;
  /** Hides the heading (the page has its own). */
  hideTitle?: boolean;
  messages?: Partial<TeamListMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

type Row = PartnerPerson & Record<string, unknown>;

/** The company's people: name, e-mail, portal role and certification, with add / remove requests. */
export function TeamList({
  people,
  locale,
  onRequestAdd,
  onRequestRemove,
  currentPersonId,
  hideTitle = false,
  messages,
  className,
  ...rest
}: TeamListProps) {
  const m = { ...DEFAULT_TEAM_LIST_MESSAGES, ...messages };
  const roleLabel = (r: PartnerPortalRole) => (r === 'partner_admin' ? m.partner_admin : m.member);

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: m.person,
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={p.name} src={p.avatar} size="sm" />
          <div className="min-w-0">
            <p className="font-medium text-text-primary truncate">{p.name}</p>
            <a
              href={`mailto:${p.email}`}
              className="text-xs text-text-secondary hover:text-text-primary rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {p.email}
            </a>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: m.role,
      render: (p) => <Badge variant={p.role === 'partner_admin' ? 'primary' : 'neutral'} size="sm">{roleLabel(p.role)}</Badge>,
    },
    {
      key: 'certifiedAt',
      header: m.certification,
      render: (p) =>
        p.certifiedAt ? (
          <span className="inline-flex flex-col gap-0.5">
            <Badge variant="success" size="sm" className="inline-flex items-center gap-1 w-fit">
              <FontAwesomeIcon icon={faCertificate} className="h-3 w-3" aria-hidden="true" />
              {fillPartnerText(m.certifiedOn, { date: formatPartnerDate(p.certifiedAt, locale) })}
            </Badge>
            {p.certification && <span className="text-xs text-text-secondary">{p.certification}</span>}
          </span>
        ) : (
          <span className="text-xs text-text-secondary">{m.notCertified}</span>
        ),
    },
  ];

  if (onRequestRemove) {
    columns.push({
      key: 'actions',
      header: <span className="sr-only">{m.actions}</span>,
      align: 'right',
      render: (p) =>
        p.id === currentPersonId ? null : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRequestRemove(p)}
            aria-label={fillPartnerText(m.requestRemove, { name: p.name })}
            iconLeft={<FontAwesomeIcon icon={faUserMinus} className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {m.removeLabel}
          </Button>
        ),
    });
  }

  return (
    <section aria-label={m.title} className={cn('space-y-3', className)} {...rest}>
      {(!hideTitle || onRequestAdd) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!hideTitle ? <h3 className="text-base font-semibold text-text-primary">{m.title}</h3> : <span />}
          {onRequestAdd && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRequestAdd}
              iconLeft={<FontAwesomeIcon icon={faUserPlus} className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {m.requestAdd}
            </Button>
          )}
        </div>
      )}
      <Table<Row> columns={columns} rows={people as Row[]} caption={m.caption} emptyMessage={m.empty} />
      {(onRequestAdd || onRequestRemove) && <p className="text-xs text-text-secondary">{m.requestHint}</p>}
    </section>
  );
}
