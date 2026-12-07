'use client';
import { useId, useState } from 'react';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { DescriptionList, type DescriptionItem } from '@/modules/ui/DescriptionList';
import { RadioGroup } from '@/modules/ui/RadioGroup';
import { Textarea } from '@/modules/ui/Textarea';
import { fillPartnerText, formatDiscount, formatFigureAmount, formatPartnerDate } from '../format';
import { decisionForSuggestion, levelAfterDecision, levelIndex } from './levelReview';
import type { LevelDecision, LevelReviewDecision, PartnerLevel, PartnerLevelReview } from '../types';

export type LevelReviewMessages = {
  title: string;
  /** `{name}` */
  subtitle: string;
  periodDefault: string;
  currentLevel: string;
  suggestedLevel: string;
  reviewDue: string;
  purchases: string;
  /** `{total}`, `{threshold}` */
  purchaseOf: string;
  thresholdMet: string;
  thresholdNotMet: string;
  certified: string;
  /** `{count}`, `{required}` */
  certifiedOf: string;
  activity: string;
  met: string;
  notMet: string;
  decisionTitle: string;
  decisionLegend: string;
  keep: string;
  up: string;
  down: string;
  newLevel: string;
  /** Level option: `{name}`, `{discount}`. */
  levelOption: string;
  note: string;
  noteHint: string;
  noteRequired: string;
  submit: string;
};

export const DEFAULT_LEVEL_REVIEW_MESSAGES: LevelReviewMessages = {
  title: 'Level review',
  subtitle: '{name}',
  periodDefault: 'Last 12 months',
  currentLevel: 'Current level',
  suggestedLevel: 'Suggested level',
  reviewDue: 'Review due',
  purchases: 'Purchases',
  purchaseOf: '{total} of {threshold}',
  thresholdMet: 'Met',
  thresholdNotMet: 'Below',
  certified: 'Certified people',
  certifiedOf: '{count} of {required}',
  activity: 'Activity',
  met: 'Met',
  notMet: 'Not met',
  decisionTitle: 'Decision',
  decisionLegend: 'Level after the review',
  keep: 'Keep the level',
  up: 'Move up',
  down: 'Move down',
  newLevel: 'New level',
  levelOption: '{name} ({discount})',
  note: 'Note',
  noteHint: 'Kept in the membership history.',
  noteRequired: 'Write a note for a level change.',
  submit: 'Save decision',
};

type LevelReviewProps = {
  review: PartnerLevelReview;
  /** The programme's levels, lowest first. */
  levels: PartnerLevel[];
  locale?: string;
  percentFormat?: string;
  /** A level change needs a note (default true). */
  requireNoteForChange?: boolean;
  onDecide?: (decision: LevelReviewDecision) => void | Promise<void>;
  deciding?: boolean;
  messages?: Partial<LevelReviewMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;


/**
 * Admin: a partner's yearly review: its twelve-month purchases per currency, certified people and activity checks,
 * the current and suggested level, and the decision (keep, up, down) with a note.
 */
export function LevelReview({
  review,
  levels,
  locale,
  percentFormat,
  requireNoteForChange = true,
  onDecide,
  deciding = false,
  messages,
  className,
  ...rest
}: LevelReviewProps) {
  const m = { ...DEFAULT_LEVEL_REVIEW_MESSAGES, ...messages };
  const uid = useId();
  const current = levels.find((l) => l.key === review.currentLevelKey);
  const suggested = levels.find((l) => l.key === review.suggestedLevelKey);
  const currentIndex = levelIndex(levels, review.currentLevelKey);

  const initialDecision = decisionForSuggestion(levels, review.currentLevelKey, review.suggestedLevelKey);
  const [decision, setDecision] = useState<LevelDecision>(initialDecision);
  const [levelKey, setLevelKey] = useState<string>(
    initialDecision === 'keep' ? review.currentLevelKey : (review.suggestedLevelKey ?? review.currentLevelKey),
  );
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string | undefined>();

  const purchases = review.purchases ?? [];
  const activity = review.activity ?? [];
  const label = (l: PartnerLevel | undefined) =>
    l ? fillPartnerText(m.levelOption, { name: l.name, discount: formatDiscount(l.discount, percentFormat) }) : '—';

  const choices = levels.filter((_, i) =>
    decision === 'up' ? i > currentIndex : decision === 'down' ? i < currentIndex : false,
  );

  function pickDecision(d: LevelDecision) {
    setDecision(d);
    setNoteError(undefined);
    if (d === 'keep') setLevelKey(review.currentLevelKey);
    else if (d === 'up' && review.suggestedLevelKey && levelIndex(levels, review.suggestedLevelKey) > currentIndex) setLevelKey(review.suggestedLevelKey);
    else if (d === 'down' && review.suggestedLevelKey && levelIndex(levels, review.suggestedLevelKey) < currentIndex) setLevelKey(review.suggestedLevelKey);
    else setLevelKey(levelAfterDecision(levels, review.currentLevelKey, d));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (deciding) return;
    if (decision !== 'keep' && requireNoteForChange && !note.trim()) {
      setNoteError(m.noteRequired);
      return;
    }
    setNoteError(undefined);
    await onDecide?.({ decision, levelKey, note: note.trim() });
  }

  const summary: DescriptionItem[] = [
    { id: 'current', label: m.currentLevel, value: label(current) },
    {
      id: 'suggested',
      label: m.suggestedLevel,
      value: suggested ? <Badge variant="info" size="md">{label(suggested)}</Badge> : '—',
      hidden: !review.suggestedLevelKey,
    },
    { id: 'due', label: m.reviewDue, value: formatPartnerDate(review.reviewDueAt, locale), hidden: !review.reviewDueAt },
  ];

  return (
    <section className={cn('grid grid-cols-1 gap-6 lg:grid-cols-5', className)} aria-labelledby={`${uid}-title`} {...rest}>
      <div className="lg:col-span-3 space-y-5 rounded-xl border border-border bg-surface-raised p-5">
        <header>
          <h3 id={`${uid}-title`} className="text-base font-semibold text-text-primary">
            {fillPartnerText(m.subtitle, { name: review.partnerName })}
          </h3>
          <p className="text-xs text-text-secondary">{m.title} · {review.periodLabel ?? m.periodDefault}</p>
        </header>

        <DescriptionList items={summary} columns={3} layout="stacked" dense />

        {purchases.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.purchases}</h4>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {purchases.map((p) => {
                const hasThreshold = p.threshold !== undefined;
                const ok = hasThreshold && p.total >= (p.threshold ?? 0);
                return (
                  <li key={p.currency} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="font-medium text-text-primary">{p.label ?? p.currency}</span>
                    <span className="inline-flex items-center gap-2 tabular-nums text-text-secondary">
                      {hasThreshold
                        ? fillPartnerText(m.purchaseOf, { total: formatFigureAmount(p.total, p, locale), threshold: formatFigureAmount(p.threshold ?? 0, p, locale) })
                        : formatFigureAmount(p.total, p, locale)}
                      {hasThreshold && (
                        <Badge variant={ok ? 'success' : 'warning'} size="sm">{ok ? m.thresholdMet : m.thresholdNotMet}</Badge>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {review.certified && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.certified}</h4>
            <span className="tabular-nums text-text-primary">
              {review.certified.required !== undefined
                ? fillPartnerText(m.certifiedOf, { count: review.certified.count, required: review.certified.required })
                : review.certified.count}
            </span>
          </div>
        )}

        {activity.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.activity}</h4>
            <ul className="space-y-1.5">
              {activity.map((a) => (
                <li key={a.id} className="flex items-start gap-2 text-sm text-text-primary">
                  <FontAwesomeIcon
                    icon={a.met ? faCircleCheck : faCircleXmark}
                    className={cn('mt-0.5 h-4 w-4 shrink-0', a.met ? 'text-success' : 'text-error')}
                    aria-hidden="true"
                  />
                  <span>
                    {a.label}
                    <span className="sr-only"> ({a.met ? m.met : m.notMet})</span>
                    {a.hint && <span className="block text-xs text-text-secondary">{a.hint}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={deciding || undefined}
        aria-labelledby={`${uid}-decision`}
        className="lg:col-span-2 space-y-4 rounded-xl border border-border bg-surface-raised p-5 self-start"
      >
        <h4 id={`${uid}-decision`} className="text-base font-semibold text-text-primary">{m.decisionTitle}</h4>
        <RadioGroup
          name={`${uid}-decision-choice`}
          legend={m.decisionLegend}
          value={decision}
          onChange={(v) => pickDecision(v as LevelDecision)}
          disabled={deciding}
          options={[
            { value: 'keep', label: m.keep, hint: label(current) },
            { value: 'up', label: m.up, disabled: currentIndex < 0 || currentIndex >= levels.length - 1 },
            { value: 'down', label: m.down, disabled: currentIndex <= 0 },
          ]}
        />
        {decision !== 'keep' && choices.length > 0 && (
          <RadioGroup
            name={`${uid}-level`}
            legend={m.newLevel}
            variant="card"
            value={levelKey}
            onChange={setLevelKey}
            disabled={deciding}
            options={choices.map((l) => ({ value: l.key, label: label(l), hint: l.key === review.suggestedLevelKey ? m.suggestedLevel : undefined }))}
          />
        )}
        <Textarea
          id={`${uid}-note`}
          label={m.note}
          hint={m.noteHint}
          error={noteError}
          required={decision !== 'keep' && requireNoteForChange}
          rows={3}
          value={note}
          disabled={deciding}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button type="submit" variant="primary" loading={deciding} disabled={deciding || !onDecide} fullWidth>
          {m.submit}
        </Button>
      </form>
    </section>
  );
}
