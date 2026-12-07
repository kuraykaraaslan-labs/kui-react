'use client';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { PARTNER_STATUS_LABELS, PARTNER_STATUS_TONE } from '../status';
import type { PartnerMembershipStatus } from '../types';

type PartnerStatusBadgeProps = {
  status: PartnerMembershipStatus;
  /** Translated labels; a missing status falls back to the English default. */
  labels?: Partial<Record<PartnerMembershipStatus, string>>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

/** The application / membership status as a coloured badge with a dot. */
export function PartnerStatusBadge({ status, labels, size = 'md', className }: PartnerStatusBadgeProps) {
  const label = labels?.[status] ?? PARTNER_STATUS_LABELS[status] ?? status;
  const tone = PARTNER_STATUS_TONE[status] ?? 'neutral';
  return (
    <Badge variant={tone} size={size} dot className={cn('whitespace-nowrap', className)}>
      {label}
    </Badge>
  );
}
