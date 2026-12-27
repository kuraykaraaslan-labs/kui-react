'use client';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBuilding, faCalendarDay, faHandshake, faHourglassHalf } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Avatar } from '@/modules/ui/Avatar';
import { Badge } from '@/modules/ui/Badge';
import { StarRating } from '@/modules/ui/StarRating';
import { CRM_ACTIVITY_ICON, DEFAULT_CRM_ACTIVITY_KIND_LABELS, type CrmActivityKindLabels } from '../activity/activityKinds';
import { fillCrmText, formatCrmDate, formatCrmMoney } from '../format';
import {
  CRM_QUOTE_STATUS_VARIANT, DEFAULT_CRM_QUOTE_STATUS_LABELS, dealActivityState, formatDealDay, isRotting,
  type CrmDealActivityState, type CrmQuoteStatusLabels,
} from './pipeline';
import type { CrmDeal, CrmStage } from '../types';

export type DealCardMessages = {
  /** `{days}` */
  idle: string;
  /** `{date}` */
  closes: string;
  /** `{partner}` */
  partner: string;
  next: string;
  unassigned: string;
  /** `{probability}` */
  probability: string;
  /** Name of the priority stars. */
  priority: string;
  /** One star's name, and the whole when it cannot be changed: `{priority}`. */
  priorityOf: string;
  today: string;
  /** Read out before an overdue activity's date. */
  overdue: string;
  /** `{number}`, `{version}` */
  quoteVersion: string;
};

export const DEFAULT_DEAL_CARD_MESSAGES: DealCardMessages = {
  idle: 'Idle {days} days',
  closes: 'Closes {date}',
  partner: 'Via {partner}',
  next: 'Next:',
  unassigned: 'Unassigned',
  probability: '{probability} %',
  priority: 'Priority',
  priorityOf: 'Priority {priority} of 3',
  today: 'Today',
  overdue: 'Overdue',
  quoteVersion: '{number} v{version}',
};

const ACTIVITY_ICON_TONE: Record<CrmDealActivityState, string> = {
  overdue: 'text-error',
  today: 'text-warning',
  planned: 'text-text-secondary',
  none: 'text-text-secondary',
};
/** The day in words: the state's colour with a step toward the text, since amber on white is 2.1:1. */
const ACTIVITY_DAY_TONE: Record<CrmDealActivityState, string> = {
  overdue: 'font-semibold text-[color-mix(in_srgb,var(--error)_75%,var(--text-primary))]',
  today: 'font-semibold text-[color-mix(in_srgb,var(--warning)_60%,var(--text-primary))]',
  planned: 'text-text-secondary',
  none: 'text-text-secondary',
};

export type DealCardProps = {
  deal: CrmDeal;
  /** The deal's stage: for the rotting mark and the probability. */
  stage?: CrmStage;
  /** Makes the title a button (outside a board; on a board the card itself opens). */
  onOpen?: (deal: CrmDeal) => void;
  /** Shows the stage probability beside the value. Default: only in the `board` variant, for an open stage. */
  showProbability?: boolean;
  /**
   * `board`: the card of the PipelineBoard's `board` variant, with a foot line for the priority, `footer` and the owner's
   * initials. Default `default`: the owner beside the title.
   */
  variant?: 'default' | 'board';
  /** Makes the priority stars buttons; pressing the star already chosen asks for 0. Without it they only show. */
  onPriorityChange?: (deal: CrmDeal, priority: number) => void;
  /** The server's "now": colours the next activity as overdue or today, by calendar day in `timeZone`. */
  now?: string | Date | number;
  timeZone?: string;
  /** Beside the stars (the board's "Move to" control). */
  footer?: React.ReactNode;
  /** Names of the activity kinds, for an activity without a subject. */
  kindLabels?: Partial<CrmActivityKindLabels>;
  quoteStatusLabels?: Partial<CrmQuoteStatusLabels>;
  locale?: string;
  messages?: Partial<DealCardMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

/**
 * DealCard — one deal: title, company and contact, value, expected close, owner, the partner of a registered deal, the
 * next step, the quote, the next activity with its state (overdue, today, planned), priority stars, tags, and a rotting
 * mark when it has been idle longer than its stage allows. Used on the PipelineBoard and in related lists.
 */
export function DealCard({
  deal,
  stage,
  onOpen,
  variant = 'default',
  showProbability,
  onPriorityChange,
  now,
  timeZone,
  footer,
  kindLabels,
  quoteStatusLabels,
  locale = 'en-US',
  messages,
  className,
  ...rest
}: DealCardProps) {
  const m = { ...DEFAULT_DEAL_CARD_MESSAGES, ...messages };
  const rotting = isRotting(deal, stage);
  const board = variant === 'board';
  const withProbability = showProbability ?? (board && (stage?.kind ?? 'open') === 'open');
  const badgeSize = board ? 'md' : 'sm';

  const activity = deal.nextActivity;
  const activityState = activity && now !== undefined ? dealActivityState(deal, now, timeZone) : 'planned';
  const quote = deal.quote;
  const priority = deal.priority ?? 0;
  const stars = onPriorityChange ? (
    <StarRating
      value={priority}
      max={3}
      size="sm"
      readonly={false}
      clearable
      onChange={(next) => onPriorityChange(deal, next)}
      starLabel={(n) => fillCrmText(m.priorityOf, { priority: n })}
      aria-label={m.priority}
      className="pointer-coarse:[&_button]:p-1.5"
    />
  ) : priority > 0 ? (
    <StarRating value={priority} max={3} size="sm" aria-label={fillCrmText(m.priorityOf, { priority })} />
  ) : null;

  const owner = deal.owner ? (
    <span title={deal.owner.name} className="shrink-0">
      <Avatar name={deal.owner.name} src={deal.owner.avatar} size="xs" />
      <span className="sr-only">{deal.owner.name}</span>
    </span>
  ) : board ? (
    <span title={m.unassigned} className="shrink-0">
      <Avatar name="" size="xs" className="border-border bg-surface-sunken text-text-secondary" />
      <span className="sr-only">{m.unassigned}</span>
    </span>
  ) : (
    <span className="shrink-0 text-[11px] text-text-secondary">{m.unassigned}</span>
  );

  return (
    <article
      className={cn('crm-deal-card text-start', board ? 'grid gap-1.5' : 'space-y-2', className)}
      data-rotting={rotting || undefined}
      data-variant={variant}
      {...rest}
    >
      <div className="flex items-start justify-between gap-2">
        {onOpen ? (
          <button
            type="button"
            onClick={() => onOpen(deal)}
            className="min-w-0 text-start text-sm font-semibold text-text-primary hover:text-primary rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {deal.title}
          </button>
        ) : (
          <h4 className="min-w-0 text-sm font-semibold text-text-primary">{deal.title}</h4>
        )}
        {!board && owner}
      </div>

      {(deal.company || deal.person) && (
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-text-secondary">
          {!board && <FontAwesomeIcon icon={faBuilding} className="h-3 w-3 shrink-0" aria-hidden="true" />}
          <span className="truncate">{[deal.company, deal.person].filter(Boolean).join(' · ')}</span>
        </p>
      )}

      <p className={cn('flex items-baseline', board ? 'gap-1' : 'gap-2')}>
        <span className={cn('font-semibold text-text-primary', board ? 'text-[0.9375rem] tabular-nums' : 'text-base')} data-part="value">{formatCrmMoney(deal.value, locale)}</span>
        {withProbability && stage && (
          <span className={cn('text-xs text-text-secondary', board && 'font-semibold')}>{fillCrmText(m.probability, { probability: stage.probability })}</span>
        )}
      </p>

      {deal.nextStep && (
        <p className="text-xs text-text-secondary">
          <span className="font-medium text-text-primary">{m.next}</span> {deal.nextStep}
        </p>
      )}

      {(!board || deal.expectedClose || rotting || deal.partner || quote || (deal.tags?.length ?? 0) > 0) && (
      <div className="flex flex-wrap items-center gap-1.5">
        {deal.expectedClose && (
          <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
            {!board && <FontAwesomeIcon icon={faCalendarDay} className="h-3 w-3" aria-hidden="true" />}
            {fillCrmText(m.closes, { date: formatCrmDate(deal.expectedClose, locale) })}
          </span>
        )}
        {rotting && (
          <Badge variant="warning" size={badgeSize} className="gap-1" data-part="rotting">
            {!board && <FontAwesomeIcon icon={faHourglassHalf} className="h-2.5 w-2.5" aria-hidden="true" />}
            {fillCrmText(m.idle, { days: deal.idleDays ?? 0 })}
          </Badge>
        )}
        {deal.partner && (
          <Badge variant="primary" size={badgeSize} className="gap-1">
            {!board && <FontAwesomeIcon icon={faHandshake} className="h-2.5 w-2.5" aria-hidden="true" />}
            {fillCrmText(m.partner, { partner: deal.partner })}
          </Badge>
        )}
        {quote && (
          <Badge variant={CRM_QUOTE_STATUS_VARIANT[quote.status]} size={badgeSize} data-part="quote">
            {quote.version === undefined ? quote.number : fillCrmText(m.quoteVersion, { number: quote.number, version: quote.version })}
            {' · '}
            {{ ...DEFAULT_CRM_QUOTE_STATUS_LABELS, ...quoteStatusLabels }[quote.status]}
          </Badge>
        )}
        {deal.tags?.map((t) => (
          <Badge key={t.id} variant={t.tone ?? 'neutral'} size={badgeSize}>{t.label}</Badge>
        ))}
      </div>
      )}

      {activity && (
        <p className="flex min-w-0 items-center gap-1.5 text-xs" data-part="next-activity" data-state={activityState}>
          <FontAwesomeIcon icon={CRM_ACTIVITY_ICON[activity.kind]} className={cn('h-3 w-3 shrink-0', ACTIVITY_ICON_TONE[activityState])} aria-hidden="true" />
          <span className="truncate text-text-primary">
            {activity.subject || { ...DEFAULT_CRM_ACTIVITY_KIND_LABELS, ...kindLabels }[activity.kind]}
          </span>
          <span className={cn('ms-auto shrink-0', ACTIVITY_DAY_TONE[activityState])}>
            {activityState === 'overdue' && <span className="sr-only">{m.overdue} </span>}
            {activityState === 'today' ? m.today : activity.dueAt ? formatDealDay(activity.dueAt, locale, now, timeZone) : ''}
          </span>
        </p>
      )}

      {(board || stars || footer) && (
        <div className="flex min-h-6 items-center gap-2" data-part="foot">
          {stars}
          {footer}
          {board && <span className="ms-auto inline-flex">{owner}</span>}
        </div>
      )}
    </article>
  );
}
