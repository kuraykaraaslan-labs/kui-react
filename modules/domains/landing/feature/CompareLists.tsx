'use client';
import type { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';

export type CompareListsSide = {
  /** The column's heading ("Today", "With us"). */
  label: string;
  items: ReactNode[];
};

type CompareListsProps = {
  /** The way things are done now: muted, each line marked with a cross. */
  before: CompareListsSide;
  /** The way with the product: in the primary colour, each line marked with a tick. */
  after: CompareListsSide;
  className?: string;
};

function Side({ side, tone }: { side: CompareListsSide; tone: 'before' | 'after' }) {
  const after = tone === 'after';
  return (
    <div className={cn('p-6', after ? 'bg-primary text-primary-fg' : 'bg-surface-sunken text-text-primary')} data-compare-side={tone}>
      <h3 className={cn('text-xs font-semibold uppercase tracking-wider', after ? 'opacity-80' : 'text-text-secondary')}>{side.label}</h3>
      <ul className="mt-4 grid gap-3">
        {side.items.slice(0, 8).map((item, i) => (
          <li key={i} className="flex gap-2.5 leading-snug">
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full',
                after ? 'bg-primary-fg text-primary' : 'bg-surface-overlay text-text-secondary',
              )}
            >
              <FontAwesomeIcon icon={after ? faCheck : faXmark} className="h-2.5 w-2.5" />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Two short lists side by side: how a job is done today and how it goes with the product ("Today: someone drives
 * out to read the meter" / "With us: every reading on one screen"). Sells the result instead of the parts, in a
 * hero or its own section. The lists stack on a narrow container. For pictures of a change, use BeforeAfter.
 */
export function CompareLists({ before, after, className }: CompareListsProps) {
  if (before.items.length === 0 && after.items.length === 0) return null;
  return (
    <div className={cn('@container w-full', className)}>
      <div className="grid overflow-hidden rounded-2xl border border-border @xl:grid-cols-2">
        <Side side={before} tone="before" />
        <Side side={after} tone="after" />
      </div>
    </div>
  );
}
