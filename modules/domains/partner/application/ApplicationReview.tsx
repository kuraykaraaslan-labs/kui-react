'use client';
import { useId, useState } from 'react';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import { DescriptionList, type DescriptionItem } from '@/modules/ui/DescriptionList';
import { Input } from '@/modules/ui/Input';
import { RadioGroup } from '@/modules/ui/RadioGroup';
import { Textarea } from '@/modules/ui/Textarea';
import { Toggle } from '@/modules/ui/Toggle';
import { fillPartnerText, formatDiscount, formatPartnerDate } from '../format';
import { PartnerStatusBadge } from '../membership/PartnerStatusBadge';
import { questionsFor } from './validateApplication';
import type {
  ApplicationAnswer,
  ApplicationDecision,
  ApplicationQuestion,
  PartnerApplication,
  PartnerApplyingAs,
  PartnerLevel,
  PartnerMembershipStatus,
} from '../types';

export type ApplicationReviewMessages = {
  answersTitle: string;
  decisionTitle: string;
  applyingAs: string;
  submittedBy: string;
  submittedAt: string;
  integrator: string;
  distributor: string;
  yes: string;
  no: string;
  noAnswer: string;
  actionLegend: string;
  accept: string;
  decline: string;
  ask: string;
  levelLegend: string;
  /** Level option: `{name}`, `{discount}`. */
  levelOption: string;
  /** Hint of the suggested level option. */
  suggested: string;
  declineReason: string;
  declineReasonHint: string;
  showReason: string;
  showReasonHint: string;
  reapplyAfter: string;
  reapplyAfterHint: string;
  question: string;
  questionHint: string;
  required: string;
  submitAccept: string;
  submitDecline: string;
  submitAsk: string;
  confirmDeclineTitle: string;
  confirmDeclineMessage: string;
  confirmDecline: string;
  cancel: string;
};

export const DEFAULT_APPLICATION_REVIEW_MESSAGES: ApplicationReviewMessages = {
  answersTitle: 'Application',
  decisionTitle: 'Decision',
  applyingAs: 'Applies as',
  submittedBy: 'Sent by',
  submittedAt: 'Sent on',
  integrator: 'Integrator',
  distributor: 'Distributor',
  yes: 'Yes',
  no: 'No',
  noAnswer: '—',
  actionLegend: 'What do you decide?',
  accept: 'Accept at a level',
  decline: 'Decline',
  ask: 'Ask for information',
  levelLegend: 'Level',
  levelOption: '{name} ({discount})',
  suggested: 'Suggested',
  declineReason: 'Reason',
  declineReasonHint: 'Kept on the application; shown to the applicant only when you allow it below.',
  showReason: 'Show the reason to the applicant',
  showReasonHint: 'Off: the applicant only sees that the application was not accepted.',
  reapplyAfter: 'May apply again after',
  reapplyAfterHint: 'Leave empty to allow a new application at any time.',
  question: 'Question to the applicant',
  questionHint: 'The applicant sees it with an answer box; the application waits for the answer.',
  required: 'This field is required.',
  submitAccept: 'Accept',
  submitDecline: 'Decline',
  submitAsk: 'Send question',
  confirmDeclineTitle: 'Decline this application?',
  confirmDeclineMessage: 'The company and its people are told by e-mail.',
  confirmDecline: 'Decline application',
  cancel: 'Cancel',
};

type ApplicationReviewProps = {
  application: PartnerApplication;
  /** The questions the answers belong to (labels and order). */
  questions: ApplicationQuestion[];
  /** Levels the reviewer may accept at. */
  levels: PartnerLevel[];
  /** Pre-selected level (e.g. the entry level for integrators). */
  suggestedLevelKey?: string;
  locale?: string;
  percentFormat?: string;
  onDecide?: (decision: ApplicationDecision) => void | Promise<void>;
  deciding?: boolean;
  /** No decision form (a decided application, or a reader without the right). */
  readOnly?: boolean;
  statusLabels?: Partial<Record<PartnerMembershipStatus, string>>;
  messages?: Partial<ApplicationReviewMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

type Action = ApplicationDecision['action'];

function answerText(q: ApplicationQuestion, a: ApplicationAnswer | undefined, m: ApplicationReviewMessages): string {
  if (a === undefined || a === '' || (Array.isArray(a) && a.length === 0)) return m.noAnswer;
  if (typeof a === 'boolean') return a ? m.yes : m.no;
  if (Array.isArray(a)) return a.join(', ');
  if (q.type === 'select') return q.options?.find((o) => o.value === a)?.label ?? a;
  return a;
}

/**
 * Admin: an application's answers and the decision: accept at a level, decline with a reason (optionally shown to the
 * applicant) and an apply-again date, or ask for information.
 */
export function ApplicationReview({
  application,
  questions,
  levels,
  suggestedLevelKey,
  locale,
  percentFormat,
  onDecide,
  deciding = false,
  readOnly = false,
  statusLabels,
  messages,
  className,
  ...rest
}: ApplicationReviewProps) {
  const m = { ...DEFAULT_APPLICATION_REVIEW_MESSAGES, ...messages };
  const uid = useId();
  const [action, setAction] = useState<Action>('accept');
  const [levelKey, setLevelKey] = useState<string>(suggestedLevelKey ?? levels[0]?.key ?? '');
  const [reason, setReason] = useState('');
  const [showReason, setShowReason] = useState(false);
  const [reapplyAfter, setReapplyAfter] = useState('');
  const [question, setQuestion] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);

  const applyingAsLabel: Record<PartnerApplyingAs, string> = { integrator: m.integrator, distributor: m.distributor };

  const infoItems: DescriptionItem[] = [
    { id: 'as', label: m.applyingAs, value: applyingAsLabel[application.applyingAs] },
    { id: 'by', label: m.submittedBy, value: application.submittedBy, hidden: !application.submittedBy },
    { id: 'at', label: m.submittedAt, value: formatPartnerDate(application.submittedAt, locale), hidden: !application.submittedAt },
  ];
  const answerItems: DescriptionItem[] = questionsFor(questions, application.applyingAs).map((q) => ({
    id: q.id,
    label: q.label,
    value: <span className="whitespace-pre-line">{answerText(q, application.answers?.[q.id], m)}</span>,
    wide: q.type === 'textarea',
  }));

  function decision(): ApplicationDecision | null {
    const found: Record<string, string> = {};
    if (action === 'accept' && !levelKey) found.level = m.required;
    if (action === 'decline' && !reason.trim()) found.reason = m.required;
    if (action === 'ask' && !question.trim()) found.question = m.required;
    setErrors(found);
    if (Object.keys(found).length > 0) return null;
    if (action === 'accept') return { action, levelKey };
    if (action === 'decline') return { action, reason: reason.trim(), showReason, reapplyAfter: reapplyAfter || undefined };
    return { action, question: question.trim() };
  }

  async function send(d: ApplicationDecision) {
    await onDecide?.(d);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (deciding) return;
    const d = decision();
    if (!d) return;
    if (d.action === 'decline') {
      setConfirming(true);
      return;
    }
    void send(d);
  }

  const submitLabel = action === 'accept' ? m.submitAccept : action === 'decline' ? m.submitDecline : m.submitAsk;

  return (
    <section className={cn('grid grid-cols-1 gap-6 lg:grid-cols-5', className)} aria-labelledby={`${uid}-title`} {...rest}>
      <div className="lg:col-span-3 space-y-4 rounded-xl border border-border bg-surface-raised p-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <h3 id={`${uid}-title`} className="text-base font-semibold text-text-primary">
            {application.companyName ?? m.answersTitle}
          </h3>
          <PartnerStatusBadge status={application.status} labels={statusLabels} />
        </header>
        <DescriptionList items={infoItems} columns={3} layout="stacked" dense />
        <div className="border-t border-border pt-4">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">{m.answersTitle}</h4>
          <DescriptionList items={answerItems} columns={1} layout="inline" divided />
        </div>
      </div>

      {!readOnly && (
        <form
          noValidate
          onSubmit={handleSubmit}
          aria-busy={deciding || undefined}
          aria-labelledby={`${uid}-decision`}
          className="lg:col-span-2 space-y-4 rounded-xl border border-border bg-surface-raised p-5 self-start"
        >
          <h4 id={`${uid}-decision`} className="text-base font-semibold text-text-primary">{m.decisionTitle}</h4>
          <RadioGroup
            name={`${uid}-action`}
            legend={m.actionLegend}
            value={action}
            onChange={(v) => { setAction(v as Action); setErrors({}); }}
            disabled={deciding}
            options={[
              { value: 'accept', label: m.accept },
              { value: 'decline', label: m.decline },
              { value: 'ask', label: m.ask },
            ]}
          />

          {action === 'accept' && (
            <RadioGroup
              name={`${uid}-level`}
              legend={m.levelLegend}
              variant="card"
              value={levelKey}
              onChange={setLevelKey}
              disabled={deciding}
              error={errors.level}
              options={levels.map((l) => ({
                value: l.key,
                label: fillPartnerText(m.levelOption, { name: l.name, discount: formatDiscount(l.discount, percentFormat) }),
                hint: l.key === suggestedLevelKey ? m.suggested : undefined,
              }))}
            />
          )}

          {action === 'decline' && (
            <div className="space-y-4">
              <Textarea
                id={`${uid}-reason`}
                label={m.declineReason}
                hint={m.declineReasonHint}
                error={errors.reason}
                required
                rows={3}
                value={reason}
                disabled={deciding}
                onChange={(e) => setReason(e.target.value)}
              />
              <Toggle
                id={`${uid}-show-reason`}
                label={m.showReason}
                description={m.showReasonHint}
                checked={showReason}
                onChange={setShowReason}
                disabled={deciding}
              />
              <Input
                id={`${uid}-reapply`}
                type="date"
                label={m.reapplyAfter}
                hint={m.reapplyAfterHint}
                value={reapplyAfter}
                disabled={deciding}
                onChange={(e) => setReapplyAfter(e.target.value)}
              />
            </div>
          )}

          {action === 'ask' && (
            <Textarea
              id={`${uid}-question`}
              label={m.question}
              hint={m.questionHint}
              error={errors.question}
              required
              rows={4}
              value={question}
              disabled={deciding}
              onChange={(e) => setQuestion(e.target.value)}
            />
          )}

          <Button
            type="submit"
            variant={action === 'decline' ? 'danger' : 'primary'}
            loading={deciding}
            disabled={deciding || !onDecide}
            fullWidth
          >
            {submitLabel}
          </Button>
        </form>
      )}

      <ConfirmDialog
        open={confirming}
        title={m.confirmDeclineTitle}
        message={m.confirmDeclineMessage}
        tone="danger"
        confirmLabel={m.confirmDecline}
        cancelLabel={m.cancel}
        busy={deciding}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          const d = decision();
          if (d) void send(d);
        }}
      />
    </section>
  );
}
