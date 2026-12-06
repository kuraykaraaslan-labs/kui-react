'use client';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faPhone } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Avatar } from '@/modules/ui/Avatar';
import { Badge } from '@/modules/ui/Badge';
import { Countdown } from '@/modules/ui/Countdown';
import { DescriptionList, type DescriptionItem } from '@/modules/ui/DescriptionList';
import { daysUntil, fillPartnerText, formatDiscount, formatLevelRef, formatPartnerDate } from '../format';
import { isDiscountPaused } from '../status';
import { useTodayMs } from '../useTodayMs';
import { PartnerStatusBadge } from './PartnerStatusBadge';
import type { PartnerMembership, PartnerMembershipStatus } from '../types';

export type PartnerMembershipCardMessages = {
  title: string;
  level: string;
  /** `{discount}` */
  discount: string;
  /** Shown beside a struck-through discount while suspended or ended. */
  discountPaused: string;
  status: string;
  acceptedAt: string;
  /** `{level}` and `{date}` */
  acceptedAtValue: string;
  memberSince: string;
  nextReview: string;
  /** Before the countdown of a near review. */
  reviewIn: string;
  endedAt: string;
  suspensionReason: string;
  accountManager: string;
  email: string;
  phone: string;
};

export const DEFAULT_PARTNER_MEMBERSHIP_CARD_MESSAGES: PartnerMembershipCardMessages = {
  title: 'Membership',
  level: 'Level',
  discount: '{discount} discount',
  discountPaused: 'Not applied while the membership is not active',
  status: 'Status',
  acceptedAt: 'Accepted at',
  acceptedAtValue: '{level} on {date}',
  memberSince: 'Member since',
  nextReview: 'Next review',
  reviewIn: 'In',
  endedAt: 'Ended on',
  suspensionReason: 'Reason',
  accountManager: 'Account manager',
  email: 'E-mail',
  phone: 'Phone',
};

type PartnerMembershipCardProps = {
  membership: PartnerMembership;
  locale?: string;
  /** "Now" for the review countdown (server time keeps the first render stable). */
  now?: string | Date;
  /** The countdown shows when the review is at most this many days away (default 30; 0 hides it). */
  countdownWithinDays?: number;
  percentFormat?: string;
  statusLabels?: Partial<Record<PartnerMembershipStatus, string>>;
  messages?: Partial<PartnerMembershipCardMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

/**
 * The company's membership at a glance: level and discount, status, the level and date it was accepted at, member
 * since, the next review (with a countdown when near) and the account manager.
 */
export function PartnerMembershipCard({
  membership,
  locale,
  now,
  countdownWithinDays = 30,
  percentFormat,
  statusLabels,
  messages,
  className,
  ...rest
}: PartnerMembershipCardProps) {
  const m = { ...DEFAULT_PARTNER_MEMBERSHIP_CARD_MESSAGES, ...messages };
  const { status, level, acceptedLevel, acceptedAt, memberSince, nextReviewAt, endedAt, suspensionReason, accountManager } = membership;
  const paused = isDiscountPaused(status);
  const today = useTodayMs(now);
  const reviewDays = today === null ? null : daysUntil(nextReviewAt, today);
  const showCountdown = nextReviewAt !== undefined && countdownWithinDays > 0 && reviewDays !== null && reviewDays >= 0 && reviewDays <= countdownWithinDays;

  const items: DescriptionItem[] = [
    {
      id: 'accepted',
      label: m.acceptedAt,
      value: fillPartnerText(m.acceptedAtValue, {
        level: formatLevelRef(acceptedLevel ?? level, percentFormat),
        date: formatPartnerDate(acceptedAt, locale),
      }),
      hidden: !acceptedAt,
    },
    { id: 'since', label: m.memberSince, value: formatPartnerDate(memberSince, locale), hidden: !memberSince },
    {
      id: 'review',
      label: m.nextReview,
      hidden: !nextReviewAt || status === 'ended',
      value: (
        <span className="inline-flex flex-wrap items-center gap-2">
          <span>{formatPartnerDate(nextReviewAt, locale)}</span>
          {showCountdown && (
            <span className="inline-flex items-center gap-1 text-text-secondary">
              <span>{m.reviewIn}</span>
              <Countdown endsAt={nextReviewAt!} now={now} variant="compact" size="sm" locale={locale} />
            </span>
          )}
        </span>
      ),
    },
    { id: 'ended', label: m.endedAt, value: formatPartnerDate(endedAt, locale), hidden: status !== 'ended' || !endedAt },
    { id: 'reason', label: m.suspensionReason, value: suspensionReason, hidden: status !== 'suspended' || !suspensionReason, wide: true },
  ];

  return (
    <section
      aria-label={m.title}
      className={cn('rounded-xl border border-border bg-surface-raised p-5 space-y-5', className)}
      {...rest}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.level}</p>
          <p className="mt-1 text-lg font-semibold text-text-primary">{level.name}</p>
          {level.discount !== undefined && (
            <p className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant={paused ? 'neutral' : 'primary'} size="lg" className={cn('tabular-nums', paused && 'line-through')}>
                {fillPartnerText(m.discount, { discount: formatDiscount(level.discount, percentFormat) })}
              </Badge>
              {paused && <span className="text-xs text-text-secondary">{m.discountPaused}</span>}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="sr-only">{m.status}</p>
          <PartnerStatusBadge status={status} labels={statusLabels} />
        </div>
      </div>

      <DescriptionList items={items} columns={2} layout="stacked" dense />

      {accountManager && (
        <div className="border-t border-border pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.accountManager}</p>
          <div className="mt-2 flex items-center gap-3">
            <Avatar name={accountManager.name} src={accountManager.avatar} size="md" />
            <div className="min-w-0 text-sm">
              <p className="font-medium text-text-primary">{accountManager.name}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-text-secondary">
                {accountManager.email && (
                  <a
                    href={`mailto:${accountManager.email}`}
                    className="inline-flex items-center gap-1.5 rounded hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <FontAwesomeIcon icon={faEnvelope} className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only">{m.email}: </span>
                    {accountManager.email}
                  </a>
                )}
                {accountManager.phone && (
                  <a
                    href={`tel:${accountManager.phone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <FontAwesomeIcon icon={faPhone} className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only">{m.phone}: </span>
                    {accountManager.phone}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
