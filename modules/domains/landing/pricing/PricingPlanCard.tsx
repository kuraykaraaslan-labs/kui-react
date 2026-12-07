'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faStar } from '@fortawesome/free-solid-svg-icons';
import type { PricingPlan } from '../types';

type PricingPlanCardProps = {
  plan: PricingPlan;
  /**
   * 'card' (default): a column card. 'band': a full-width card for a plan below a full row of cards, with the name and
   * price on the left, the features in two columns and the button on the right; it stacks like a card on small screens.
   */
  variant?: 'card' | 'band';
  className?: string;
};

const INTERVAL_LABEL: Record<string, string> = {
  MONTHLY: '/ mo',
  YEARLY: '/ yr',
  ONCE: 'one-time',
};

export function PricingPlanCard({ plan, variant = 'card', className }: PricingPlanCardProps) {
  const interval = plan.interval ?? 'MONTHLY';
  const currency = plan.currency ?? 'USD';
  const band = variant === 'band';

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(plan.price);

  return (
    <div
      data-variant={variant}
      className={cn(
        'relative flex flex-col rounded-2xl border p-7 transition-shadow',
        band && 'sm:grid sm:grid-cols-[minmax(12rem,1fr)_2fr] sm:items-center sm:gap-x-10 sm:gap-y-5 lg:grid-cols-[minmax(12rem,1fr)_2fr_auto]',
        plan.isPopular
          ? 'border-primary shadow-lg shadow-primary/10 bg-surface-raised'
          : 'border-border bg-surface-base hover:shadow-md',
        className,
      )}
    >
      {plan.isPopular && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1 text-xs font-semibold text-primary-fg">
          <FontAwesomeIcon icon={faStar} className="w-2.5 h-2.5" aria-hidden="true" />
          Most Popular
        </span>
      )}

      <div className={cn(band && 'sm:mb-0')}>
        <div className="mb-5">
          <h3 className="text-lg font-bold text-text-primary">{plan.name}</h3>
          {plan.description && (
            <p className="mt-1 text-sm text-text-secondary">{plan.description}</p>
          )}
        </div>

        <div className={cn('mb-6 flex items-baseline gap-1.5', band && 'sm:mb-0')}>
          {plan.contactSales ? (
            <span className="text-4xl font-extrabold text-text-primary tracking-tight">Custom</span>
          ) : (
            <>
              <span className="text-4xl font-extrabold text-text-primary tracking-tight">{formattedPrice}</span>
              <span className="text-sm text-text-secondary">{INTERVAL_LABEL[interval]}</span>
            </>
          )}
        </div>
      </div>

      {plan.features.length > 0 && (
        <ul className={cn('mb-8 flex-1 space-y-3', band && 'sm:mb-0 sm:columns-2 sm:gap-x-8')}>
          {plan.features.map((feat) => (
            <li key={feat} className={cn('flex items-start gap-2.5 text-sm text-text-primary', band && 'sm:break-inside-avoid')}>
              <FontAwesomeIcon
                icon={faCheck}
                className="w-3.5 h-3.5 text-success mt-0.5 flex-shrink-0"
                aria-hidden="true"
              />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      )}

      {plan.cta && (
        <a
          href={plan.cta.href}
          className={cn(
            'mt-auto inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
            band && 'sm:mt-0 sm:col-span-full sm:justify-self-end lg:col-span-1',
            plan.isPopular
              ? 'bg-primary text-primary-fg hover:bg-primary-hover active:bg-primary-active'
              : 'border border-border bg-surface-base text-text-primary hover:bg-surface-overlay',
          )}
        >
          {plan.cta.label}
        </a>
      )}
    </div>
  );
}
