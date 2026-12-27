'use client';
import { cn } from '@/libs/utils/cn';
import { CRM_DEAL_ACTIVITY_STATES, type CrmDealActivityState } from './pipeline';

type ActivityBarProps = {
  /** Deals per state; a state without deals is not drawn. */
  counts: Record<CrmDealActivityState, number>;
  /** The state the column shows alone. */
  value: CrmDealActivityState | null;
  /** A part was pressed; the pressed one again gives `null`. */
  onChange: (value: CrmDealActivityState | null) => void;
  label: string;
  /** Name of a part: the state in words with its count. */
  partLabel: (state: CrmDealActivityState, count: number) => string;
  className?: string;
};

const TONE: Record<CrmDealActivityState, string> = {
  overdue: 'bg-error',
  today: 'bg-warning',
  planned: 'bg-success',
  none: 'bg-border-strong',
};

/** The bar of next activities on a stage's header: a part per state, as wide as its share, that filters the column. */
export function ActivityBar({ counts, value, onChange, label, partLabel, className }: ActivityBarProps) {
  const states = CRM_DEAL_ACTIVITY_STATES.filter((s) => counts[s] > 0);
  return (
    // The buttons are 24px high to be easy to hit; the negative margin leaves the row as high as the 8px bar.
    <div role="group" aria-label={label} className={cn('-my-2 flex h-6 items-center gap-0.5', className)} data-part="activity-bar">
      {states.length === 0 && <span aria-hidden="true" className="h-2 flex-1 rounded-full bg-border" />}
      {states.map((state) => {
        const text = partLabel(state, counts[state]);
        return (
          <button
            key={state}
            type="button"
            title={text}
            aria-label={text}
            aria-pressed={value === state}
            onClick={() => onChange(value === state ? null : state)}
            style={{ flexGrow: counts[state] }}
            className="group/part flex h-6 min-w-2 basis-0 items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            data-state={state}
          >
            <span
              aria-hidden="true"
              className={cn(
                'h-2 w-full transition-opacity group-first/part:rounded-s-full group-last/part:rounded-e-full',
                TONE[state],
                value !== null && value !== state && 'opacity-30',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
