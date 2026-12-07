'use client';
import { Badge } from '@/modules/ui/Badge';
import { requestStatusMeta } from './requestStatus';
import type { RequestTone } from './types';

type RequestStatusBadgeProps = {
  status: string;
  /** A kind's own label / tone for the status. */
  label?: string;
  tone?: RequestTone;
  /** Labels for the default statuses (translations). */
  labels?: Partial<Record<string, string>>;
  size?: 'sm' | 'md';
  className?: string;
};

/** A request's status as a badge: awaiting confirmation, new, in progress, quote sent, won, lost, rejected… */
export function RequestStatusBadge({ status, label, tone, labels, size = 'sm', className }: RequestStatusBadgeProps) {
  const meta = requestStatusMeta(status, { label, tone }, labels);
  return (
    <Badge variant={meta.tone} size={size} dot className={className} data-status={status}>
      {meta.label}
    </Badge>
  );
}
