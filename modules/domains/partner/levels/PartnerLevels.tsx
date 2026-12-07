'use client';
import { useId } from 'react';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faCircleCheck, faMinus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { fillPartnerText, formatDiscount } from '../format';
import type { PartnerLevel, PartnerRequirement } from '../types';

export type PartnerLevelsMessages = {
  /** The discount line under the name: `{discount}` ("30 %"). */
  discount: string;
  requirements: string;
  benefits: string;
  /** Marker of the company's current level. */
  current: string;
  /** Marker of the level the company was accepted at. */
  accepted: string;
  /** Accessible text of a met / not yet met requirement. */
  met: string;
  notMet: string;
  /** The list's accessible name. */
  listLabel: string;
};

export const DEFAULT_PARTNER_LEVELS_MESSAGES: PartnerLevelsMessages = {
  discount: '{discount} discount',
  requirements: 'To reach and keep it',
  benefits: 'Benefits',
  current: 'Your level',
  accepted: 'Accepted at',
  met: 'Met',
  notMet: 'Not met yet',
  listLabel: 'Partner levels',
};

type PartnerLevelsProps = {
  levels: PartnerLevel[];
  /** Key of the company's current level (highlighted). */
  current?: string;
  /** Key of the level the company was accepted at (marked). */
  accepted?: string;
  /** Percent format, `{value}` (default "{value} %"). */
  percentFormat?: string;
  /** An action under each level (an "Apply" button, a link to the requirements). */
  renderAction?: (level: PartnerLevel) => React.ReactNode;
  messages?: Partial<PartnerLevelsMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLUListElement>, 'children'>;

function requirementOf(r: string | PartnerRequirement): PartnerRequirement {
  return typeof r === 'string' ? { label: r } : r;
}

/** The programme's levels side by side: name, discount, requirements and benefits; the current level highlighted. */
export function PartnerLevels({
  levels,
  current,
  accepted,
  percentFormat,
  renderAction,
  messages,
  className,
  ...rest
}: PartnerLevelsProps) {
  const m = { ...DEFAULT_PARTNER_LEVELS_MESSAGES, ...messages };
  const uid = useId();
  const columns = levels.length >= 3 ? 'md:grid-cols-3' : levels.length === 2 ? 'md:grid-cols-2' : '';

  return (
    <ul aria-label={m.listLabel} className={cn('grid grid-cols-1 gap-4', columns, className)} {...rest}>
      {levels.map((level) => {
        const isCurrent = level.key === current;
        const isAccepted = level.key === accepted;
        const headingId = `${uid}-level-${level.key}`;
        const requirements = (level.requirements ?? []).map(requirementOf);
        const benefits = level.benefits ?? [];
        return (
          <li
            key={level.key}
            aria-labelledby={headingId}
            aria-current={isCurrent ? 'true' : undefined}
            className={cn(
              'flex flex-col rounded-xl border bg-surface-raised p-5',
              isCurrent ? 'border-primary ring-2 ring-primary' : 'border-border',
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              {isCurrent && <Badge variant="primary" size="sm">{m.current}</Badge>}
              {isAccepted && <Badge variant="neutral" size="sm">{m.accepted}</Badge>}
            </div>
            <h3 id={headingId} className={cn('text-base font-semibold text-text-primary', (isCurrent || isAccepted) && 'mt-2')}>
              {level.name}
            </h3>
            <p className="mt-1 text-2xl font-bold text-primary tabular-nums">
              {fillPartnerText(m.discount, { discount: formatDiscount(level.discount, percentFormat) })}
            </p>
            {level.description && <p className="mt-1 text-sm text-text-secondary">{level.description}</p>}

            {requirements.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.requirements}</h4>
                <ul className="mt-2 space-y-1.5">
                  {requirements.map((r, i) => (
                    <li key={r.id ?? i} className="flex items-start gap-2 text-sm text-text-primary">
                      {r.met === undefined ? (
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-text-secondary" />
                      ) : (
                        <FontAwesomeIcon
                          icon={r.met ? faCircleCheck : faMinus}
                          className={cn('mt-0.5 h-4 w-4 shrink-0', r.met ? 'text-success' : 'text-text-disabled')}
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {r.label}
                        {r.met !== undefined && <span className="sr-only"> ({r.met ? m.met : m.notMet})</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {benefits.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.benefits}</h4>
                <ul className="mt-2 space-y-1.5">
                  {benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-text-primary">
                      <FontAwesomeIcon icon={faCheck} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {renderAction && <div className="mt-auto pt-5">{renderAction(level)}</div>}
          </li>
        );
      })}
    </ul>
  );
}
