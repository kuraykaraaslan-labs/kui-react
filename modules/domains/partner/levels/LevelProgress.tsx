'use client';
import { useId } from 'react';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleXmark, faTrophy } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Progress } from '@/modules/ui/Progress';
import { fillPartnerText, formatFigureAmount, formatLevelRef, progressPercent } from '../format';
import type { PartnerActivityCheck, PartnerProgress, PartnerPurchaseFigure } from '../types';

export type LevelProgressMessages = {
  title: string;
  /** `{level}` */
  towards: string;
  topLevel: string;
  /** `{level}` */
  topLevelHint: string;
  periodDefault: string;
  purchases: string;
  /** `{total}`, `{threshold}` */
  purchaseOf: string;
  /** Accessible name of a purchase bar: `{currency}` */
  purchaseBar: string;
  /** `{total}` alone (top level, no threshold). */
  purchaseTotal: string;
  certified: string;
  /** `{count}`, `{required}` */
  certifiedOf: string;
  /** `{count}` alone (no requirement). */
  certifiedCount: string;
  activity: string;
  met: string;
  notMet: string;
  /** The level is within reach in at least one currency. */
  reached: string;
};

export const DEFAULT_LEVEL_PROGRESS_MESSAGES: LevelProgressMessages = {
  title: 'Progress to the next level',
  towards: 'Towards {level}',
  topLevel: 'Top level reached',
  topLevelHint: 'You are at {level}. Keep the figures below to keep it at the next review.',
  periodDefault: 'Last 12 months',
  purchases: 'Purchases',
  purchaseOf: '{total} of {threshold}',
  purchaseBar: 'Purchases in {currency}',
  purchaseTotal: '{total}',
  certified: 'Certified people',
  certifiedOf: '{count} of {required}',
  certifiedCount: '{count}',
  activity: 'Activity',
  met: 'Met',
  notMet: 'Not met',
  reached: 'Threshold reached',
};

type LevelProgressProps = {
  progress: PartnerProgress;
  locale?: string;
  percentFormat?: string;
  messages?: Partial<LevelProgressMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

function currencyName(p: PartnerPurchaseFigure): string {
  return p.label ?? p.currency;
}


/**
 * Progress toward the next level: purchases of the period per currency against its threshold, certified people
 * against the required count, and the activity checks. At the top level it says so and keeps showing the figures.
 */
export function LevelProgress({ progress, locale, percentFormat, messages, className, ...rest }: LevelProgressProps) {
  const m = { ...DEFAULT_LEVEL_PROGRESS_MESSAGES, ...messages };
  const uid = useId();
  const { currentLevel, nextLevel, certified } = progress;
  const purchases = progress.purchases ?? [];
  const activity: PartnerActivityCheck[] = progress.activity ?? [];
  const top = !nextLevel;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn('rounded-xl border border-border bg-surface-raised p-5 space-y-5', className)}
      {...rest}
    >
      <header className="space-y-1">
        <h3 id={`${uid}-title`} className="text-base font-semibold text-text-primary">
          {top ? m.topLevel : m.title}
        </h3>
        {top ? (
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <FontAwesomeIcon icon={faTrophy} className="h-4 w-4 text-warning" aria-hidden="true" />
            {fillPartnerText(m.topLevelHint, { level: formatLevelRef(currentLevel, percentFormat) })}
          </p>
        ) : (
          <p className="text-sm text-text-secondary">
            {fillPartnerText(m.towards, { level: formatLevelRef(nextLevel ?? undefined, percentFormat) })}
          </p>
        )}
        <p className="text-xs text-text-secondary">{progress.periodLabel ?? m.periodDefault}</p>
      </header>

      {purchases.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.purchases}</h4>
          <ul className="space-y-3">
            {purchases.map((p) => {
              const hasThreshold = !top && p.threshold !== undefined;
              const pct = progressPercent(p.total, hasThreshold ? p.threshold : undefined);
              const reached = hasThreshold && p.total >= (p.threshold ?? 0);
              const text = hasThreshold
                ? fillPartnerText(m.purchaseOf, { total: formatFigureAmount(p.total, p, locale), threshold: formatFigureAmount(p.threshold ?? 0, p, locale) })
                : fillPartnerText(m.purchaseTotal, { total: formatFigureAmount(p.total, p, locale) });
              return (
                <li key={p.currency} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-text-primary">{currencyName(p)}</span>
                    <span className="tabular-nums text-text-secondary">
                      {text}
                      {reached && <span className="ml-2 text-success-fg">· {m.reached}</span>}
                    </span>
                  </div>
                  {hasThreshold && (
                    <Progress
                      value={pct}
                      size="sm"
                      variant={reached ? 'success' : 'primary'}
                      label={fillPartnerText(m.purchaseBar, { currency: currencyName(p) })}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {certified && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.certified}</h4>
            <span className="tabular-nums text-text-secondary">
              {certified.required !== undefined
                ? fillPartnerText(m.certifiedOf, { count: certified.count, required: certified.required })
                : fillPartnerText(m.certifiedCount, { count: certified.count })}
            </span>
          </div>
          {certified.required !== undefined && certified.required > 0 && (
            <Progress
              value={progressPercent(certified.count, certified.required)}
              size="sm"
              variant={certified.count >= certified.required ? 'success' : 'primary'}
              label={m.certified}
            />
          )}
        </div>
      )}

      {activity.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.activity}</h4>
          <ul className="space-y-1.5">
            {activity.map((a) => (
              <li key={a.id} className="flex items-start gap-2 text-sm">
                <FontAwesomeIcon
                  icon={a.met ? faCircleCheck : faCircleXmark}
                  className={cn('mt-0.5 h-4 w-4 shrink-0', a.met ? 'text-success' : 'text-text-disabled')}
                  aria-hidden="true"
                />
                <span className="text-text-primary">
                  {a.label}
                  <span className="sr-only"> ({a.met ? m.met : m.notMet})</span>
                  {a.hint && <span className="block text-xs text-text-secondary">{a.hint}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
