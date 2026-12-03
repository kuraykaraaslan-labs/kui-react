'use client';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import type { ProductLifecycle } from '../types';

/**
 * ProductLifecycleBadge — where a hardware product is in its life: new, active, not recommended for new designs
 * (NRND) or end of life (EOL). An NRND or EOL product names its replacement, and the dates buyers plan around
 * (last order, end of support) can follow the badge.
 */
export type ProductLifecycleMessages = Record<ProductLifecycle, string> & {
  replacement: string;
  lastOrder: string;
  supportUntil: string;
};

const DEFAULT_MESSAGES: ProductLifecycleMessages = {
  NEW: 'New',
  ACTIVE: 'Active',
  NRND: 'Not recommended for new designs',
  EOL: 'End of life',
  replacement: 'Replaced by',
  lastOrder: 'Last order',
  supportUntil: 'Supported until',
};

const VARIANT: Record<ProductLifecycle, 'primary' | 'success' | 'warning' | 'error'> = {
  NEW: 'primary',
  ACTIVE: 'success',
  NRND: 'warning',
  EOL: 'error',
};

type ProductLifecycleBadgeProps = {
  status: ProductLifecycle;
  /** The product to use instead (NRND / EOL). */
  replacement?: { label: string; href: string };
  /** ISO dates. */
  lastOrder?: string;
  supportUntil?: string;
  /** Badge only, without the replacement and dates line. */
  compact?: boolean;
  messages?: Partial<ProductLifecycleMessages>;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>;

export function ProductLifecycleBadge({
  status,
  replacement,
  lastOrder,
  supportUntil,
  compact = false,
  messages,
  className,
  ...rest
}: ProductLifecycleBadgeProps) {
  const m = { ...DEFAULT_MESSAGES, ...messages };
  const ending = status === 'NRND' || status === 'EOL';
  const details = !compact && ending && (replacement || lastOrder || supportUntil);
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-sm', className)} {...rest}>
      <Badge variant={VARIANT[status]} size="sm" dot>
        {m[status]}
      </Badge>
      {details && (
        <span className="text-text-secondary">
          {replacement && (
            <>
              {m.replacement}{' '}
              <a
                href={replacement.href}
                className="font-medium text-primary hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {replacement.label}
              </a>
            </>
          )}
          {lastOrder && <span className="ms-3">{m.lastOrder}: <time dateTime={lastOrder}>{lastOrder}</time></span>}
          {supportUntil && <span className="ms-3">{m.supportUntil}: <time dateTime={supportUntil}>{supportUntil}</time></span>}
        </span>
      )}
    </div>
  );
}
