'use client';
import { cn } from '@/libs/utils/cn';
import type { ProductKeyFact } from '../types';

/**
 * ProductKeyFacts — the four to six numbers a buyer checks first (network, interfaces, temperature range, protection),
 * as a strip of tiles under the product's title. Value large, label small, so the strip scans in one glance.
 */
type ProductKeyFactsProps = {
  facts: ProductKeyFact[];
  /** Tiles per row from the small breakpoint up (one row of two on a phone). */
  columns?: 2 | 3 | 4;
  className?: string;
} & React.HTMLAttributes<HTMLDListElement>;

const COLUMNS = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

export function ProductKeyFacts({ facts, columns = 4, className, ...rest }: ProductKeyFactsProps) {
  if (facts.length === 0) return null;
  return (
    <dl className={cn('grid grid-cols-2 gap-3', COLUMNS[columns], className)} {...rest}>
      {facts.map((f) => (
        <div
          key={f.id ?? f.label}
          className="flex flex-col-reverse gap-0.5 rounded-xl border border-border bg-surface-raised px-3 py-2.5"
        >
          <dt className="text-xs text-text-secondary">{f.label}</dt>
          <dd className="text-sm font-semibold text-text-primary">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
