'use client';
import { useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { PricingPlanCard, type PricingLabels } from './PricingPlanCard';
import type { PricingPlan, PlanInterval } from '../types';

type PricingGridProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  plans: PricingPlan[];
  showIntervalToggle?: boolean;
  /** Visible words, for another language; English by default. The cards' words, and the switch between monthly and yearly. */
  labels?: Partial<PricingLabels & { showMonthly: string; showYearly: string; toggle: string; save: string }>;
  /** How the prices are written ("tr-TR"); "en-US" by default. */
  locale?: string;
  className?: string;
};

export function PricingGrid({
  eyebrow,
  title,
  subtitle,
  plans,
  showIntervalToggle = true,
  labels,
  locale,
  className,
}: PricingGridProps) {
  const [interval, setInterval] = useState<PlanInterval>('MONTHLY');

  const hasYearly = plans.some((p) => p.interval === 'YEARLY');
  const showToggle = showIntervalToggle && hasYearly;

  const visiblePlans = showToggle
    ? plans.filter((p) => p.interval === interval || p.interval === 'ONCE')
    : plans;

  // Five or more plans do not fit one row: a single contact-sales plan leaves the row and becomes a full-width band under it.
  const contactPlans = visiblePlans.filter((p) => p.contactSales);
  const bandPlan = visiblePlans.length > 4 && contactPlans.length === 1 ? contactPlans[0] : null;
  const gridPlans = bandPlan ? visiblePlans.filter((p) => p !== bandPlan) : visiblePlans;

  return (
    <section className={cn('py-16 lg:py-24 bg-surface-base', className)}>
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl mx-auto text-center mb-10">
          {eyebrow && (
            <span className="inline-block text-xs font-semibold uppercase tracking-widest text-primary mb-3">
              {eyebrow}
            </span>
          )}
          <h2 className="text-3xl sm:text-4xl font-bold text-text-primary tracking-tight">{title}</h2>
          {subtitle && (
            <p className="mt-3 text-base text-text-secondary leading-relaxed">{subtitle}</p>
          )}
        </div>

        {showToggle && (
          <div className="flex items-center justify-center gap-3 mb-10">
            <span className={cn('text-sm font-medium', interval === 'MONTHLY' ? 'text-text-primary' : 'text-text-secondary')}>
              {labels?.showMonthly ?? 'Monthly'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={interval === 'YEARLY'}
              aria-label={labels?.toggle ?? 'Toggle yearly billing'}
              onClick={() => setInterval((prev) => prev === 'MONTHLY' ? 'YEARLY' : 'MONTHLY')}
              className={cn(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                interval === 'YEARLY' ? 'bg-primary' : 'bg-surface-sunken',
              )}
            >
              <span
                className={cn(
                  'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
                  interval === 'YEARLY' ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1',
                )}
              />
            </button>
            <span className={cn('text-sm font-medium', interval === 'YEARLY' ? 'text-text-primary' : 'text-text-secondary')}>
              {labels?.showYearly ?? 'Yearly'}
              <span className="ms-1.5 rounded-full bg-success-subtle px-2 py-0.5 text-xs font-semibold text-success-fg">
                {labels?.save ?? 'Save 20%'}
              </span>
            </span>
          </div>
        )}

        <div className={cn(
          'grid gap-6',
          gridPlans.length === 2 && 'sm:grid-cols-2 max-w-2xl mx-auto',
          gridPlans.length === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
          gridPlans.length >= 4 && 'sm:grid-cols-2 lg:grid-cols-4',
        )}>
          {gridPlans.map((plan) => (
            <PricingPlanCard key={plan.planId} plan={plan} labels={labels} locale={locale} />
          ))}
          {bandPlan && <PricingPlanCard plan={bandPlan} labels={labels} locale={locale} variant="band" className="sm:col-span-full" />}
        </div>
      </div>
    </section>
  );
}
