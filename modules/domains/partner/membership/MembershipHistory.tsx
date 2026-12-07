'use client';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faLayerGroup, faRotate } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Timeline, type TimelineItem } from '@/modules/ui/Timeline';
import { fillPartnerText } from '../format';
import type { MembershipHistoryEntry } from '../types';

export type MembershipHistoryMessages = {
  /** Kind labels in front of a change. */
  status: string;
  level: string;
  /** Who made the change: `{name}`. */
  by: string;
  /** Screen-reader word between from and to. */
  to: string;
  empty: string;
};

export const DEFAULT_MEMBERSHIP_HISTORY_MESSAGES: MembershipHistoryMessages = {
  status: 'Status',
  level: 'Level',
  by: 'by {name}',
  to: 'to',
  empty: 'No changes yet.',
};

type MembershipHistoryProps = {
  /** Append-only entries in any order; shown newest first. */
  entries: MembershipHistoryEntry[];
  locale?: string;
  timeZone?: string;
  /** Day headings (default false: each entry carries its own date). */
  groupByDay?: boolean;
  messages?: Partial<MembershipHistoryMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>;

/** Every status and level change of a membership: from → to, who, when and a note; newest first. */
export function MembershipHistory({
  entries,
  locale,
  timeZone,
  groupByDay = false,
  messages,
  className,
  ...rest
}: MembershipHistoryProps) {
  const m = { ...DEFAULT_MEMBERSHIP_HISTORY_MESSAGES, ...messages };

  const items: TimelineItem[] = entries.map((e) => ({
    id: e.id,
    at: e.at,
    tone: e.kind === 'level' ? 'info' : 'default',
    icon: <FontAwesomeIcon icon={e.kind === 'level' ? faLayerGroup : faRotate} className="h-3 w-3" aria-hidden="true" />,
    title: (
      <span className="inline-flex flex-wrap items-center gap-x-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
          {e.kind === 'level' ? m.level : m.status}
        </span>
        {e.from && (
          <>
            <span className="text-text-secondary line-through decoration-text-disabled">{e.from}</span>
            <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-text-secondary" aria-hidden="true" />
            <span className="sr-only">{m.to}</span>
          </>
        )}
        <span className="font-medium text-text-primary">{e.to}</span>
      </span>
    ),
    body: e.note ? <span className="whitespace-pre-line">{e.note}</span> : undefined,
    meta: e.by ? fillPartnerText(m.by, { name: e.by }) : undefined,
  }));

  return (
    <div className={cn('w-full', className)} {...rest}>
      <Timeline
        items={items}
        order="newest"
        locale={locale}
        timeZone={timeZone}
        groupByDay={groupByDay}
        emptyMessage={m.empty}
      />
    </div>
  );
}
