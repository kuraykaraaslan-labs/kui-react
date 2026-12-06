'use client';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { Stepper } from '@/modules/ui/Stepper';
import { PARTNER_STEP_STATE_LABELS, toStepperState } from '../status';
import type { PartnerStep, PartnerStepState } from '../types';

type PartnerStepsProps = {
  /** The programme's steps in order (e.g. Sign → Train → Register → Grow) with their state. */
  steps: PartnerStep[];
  orientation?: 'horizontal' | 'vertical';
  /** The group's accessible name. */
  label?: string;
  /** Screen-reader words for the step states. */
  stateLabels?: Partial<Record<PartnerStepState, string>>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>;

/** The steps of becoming and growing as a partner, each done, current or upcoming. */
export function PartnerSteps({
  steps,
  orientation = 'horizontal',
  label = 'Partner steps',
  stateLabels,
  className,
  ...rest
}: PartnerStepsProps) {
  const words = { ...PARTNER_STEP_STATE_LABELS, ...stateLabels };
  const current = steps.find((s) => (s.state ?? 'upcoming') === 'current');
  const done = steps.filter((s) => s.state === 'done').length;

  return (
    <div role="group" aria-label={label} className={cn('w-full', className)} {...rest}>
      <Stepper
        orientation={orientation}
        steps={steps.map((s) => ({
          label: s.label,
          description: s.description,
          state: toStepperState(s.state ?? 'upcoming'),
        }))}
      />
      <p className="sr-only">
        {current ? `${words.current}: ${current.label}. ` : ''}
        {`${words.done}: ${done} / ${steps.length}`}
      </p>
    </div>
  );
}
