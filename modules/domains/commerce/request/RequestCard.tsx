'use client';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { DescriptionList, type DescriptionItem } from '@/modules/ui/DescriptionList';
import { Timeline, type TimelineItem } from '@/modules/ui/Timeline';
import { RequestStatusBadge } from './RequestStatusBadge';
import { fillRequestText, formatRequestDate, requestStatusMeta } from './requestStatus';
import type { MemberRequest } from './types';

export type RequestCardMessages = {
  /** `{date}` */
  protectedUntil: string;
  protected: string;
  products: string;
  /** `{qty}`, `{title}` */
  productLine: string;
  yes: string;
  history: string;
};

export const DEFAULT_REQUEST_CARD_MESSAGES: RequestCardMessages = {
  protectedUntil: 'Protected until {date}',
  protected: 'Protected',
  products: 'Products',
  productLine: '{qty} × {title}',
  yes: 'Yes',
  history: 'History',
};

type RequestCardProps = {
  request: MemberRequest;
  locale?: string;
  /** Shows the status history (for the request's own people). */
  showHistory?: boolean;
  /** Labels of the default statuses (translations). */
  statusLabels?: Partial<Record<string, string>>;
  /** Buttons under the request (a confirmer's confirm / reject). */
  actions?: React.ReactNode;
  messages?: Partial<RequestCardMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

/** One request: title and status, kind · date · protection, the fields, the products and the history. */
export function RequestCard({
  request: r,
  locale,
  showHistory = true,
  statusLabels,
  actions,
  messages,
  className,
  ...rest
}: RequestCardProps) {
  const m = { ...DEFAULT_REQUEST_CARD_MESSAGES, ...messages };
  const until = formatRequestDate(r.protectedUntil, locale);
  const protection = r.protected ? (until ? fillRequestText(m.protectedUntil, { date: until }) : m.protected) : '';

  const items: DescriptionItem[] = (r.fields ?? [])
    .filter((f) => f.value !== '')
    .map((f, i) => ({ id: `f${i}`, label: f.label, value: f.value === 'true' ? m.yes : f.value }));
  if (r.products && r.products.length > 0) {
    items.push({
      id: 'products',
      label: m.products,
      wide: true,
      value: r.products.map((p) => fillRequestText(m.productLine, { qty: p.qty, title: p.title })).join(', '),
    });
  }

  const history: TimelineItem[] = (r.history ?? []).map((h) => {
    const meta = requestStatusMeta(h.status, { label: h.statusLabel }, statusLabels);
    return {
      id: h.id,
      at: h.at,
      title: meta.label,
      body: h.note,
      tone: meta.tone === 'success' ? 'success' : meta.tone === 'error' ? 'error' : meta.tone === 'warning' ? 'warning' : 'default',
    };
  });

  return (
    <article
      className={cn('rounded-lg border border-border bg-surface-raised p-4 space-y-3', className)}
      aria-labelledby={`req-${r.id}-title`}
      {...rest}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <h4 id={`req-${r.id}-title`} className="font-semibold text-text-primary">
          {r.title}
        </h4>
        <RequestStatusBadge status={r.status} label={r.statusLabel} tone={r.tone} labels={statusLabels} />
      </header>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-secondary">
        <span>{r.kindLabel}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={r.createdAt}>{formatRequestDate(r.createdAt, locale)}</time>
        {protection && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-success-fg">
              <FontAwesomeIcon icon={faShieldHalved} className="h-3 w-3" aria-hidden="true" />
              {protection}
            </span>
          </>
        )}
      </p>
      {items.length > 0 && <DescriptionList items={items} columns={2} layout="stacked" />}
      {showHistory && history.length > 1 && (
        <details className="group rounded-md border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-text-primary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
            {m.history}
          </summary>
          <div className="px-3 pb-3">
            <Timeline items={history} order="newest" />
          </div>
        </details>
      )}
      {actions && <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>}
    </article>
  );
}
