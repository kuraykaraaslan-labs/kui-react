'use client';
import { useId, useState } from 'react';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClockRotateLeft, faFileSignature } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { Stepper } from '@/modules/ui/Stepper';
import { Textarea } from '@/modules/ui/Textarea';
import { fillPartnerText, formatPartnerDate as formatDate, formatLevelRef, toPartnerDate } from '../format';
import { applicationTrackerSteps, toStepperState, type ApplicationTrackerStepKey } from '../status';
import { PartnerStatusBadge } from '../membership/PartnerStatusBadge';
import { useTodayMs } from '../useTodayMs';
import type { PartnerApplication, PartnerMembershipStatus } from '../types';

export type ApplicationTrackerMessages = {
  title: string;
  stepSubmitted: string;
  stepReview: string;
  stepDecision: string;
  /** Headlines per status. `{date}`, `{level}` where noted. */
  draft: string;
  /** `{date}` */
  submitted: string;
  underReview: string;
  informationRequested: string;
  /** `{level}`, `{date}` */
  accepted: string;
  /** `{level}` */
  agreementPending: string;
  declined: string;
  /** `{level}` */
  active: string;
  reviewDue: string;
  suspended: string;
  /** `{date}` */
  ended: string;
  /** Text under the agreement-pending headline. */
  agreementHint: string;
  signAgreement: string;
  continueApplication: string;
  /** Header of the team's question; `{date}` when it was asked. */
  questionTitle: string;
  answerLabel: string;
  answerHint: string;
  answerRequired: string;
  sendAnswer: string;
  sending: string;
  declineReasonTitle: string;
  /** `{date}` */
  reapplyAfter: string;
  reapplyNow: string;
  applyAgain: string;
  history: string;
};

export const DEFAULT_APPLICATION_TRACKER_MESSAGES: ApplicationTrackerMessages = {
  title: 'Your application',
  stepSubmitted: 'Submitted',
  stepReview: 'Under review',
  stepDecision: 'Decision',
  draft: 'Your application is not sent yet.',
  submitted: 'Received on {date}.',
  underReview: 'Your application is under review.',
  informationRequested: 'The team has a question for you.',
  accepted: 'Accepted as {level} on {date}.',
  agreementPending: 'Accepted as {level}. Sign the partner agreement to start.',
  declined: 'Your application was not accepted.',
  active: 'You are a partner: {level}.',
  reviewDue: 'Your yearly level review is coming up.',
  suspended: 'Your membership is suspended.',
  ended: 'Your membership ended on {date}.',
  agreementHint: 'The partner prices open once the agreement is signed.',
  signAgreement: 'Sign the partner agreement',
  continueApplication: 'Continue your application',
  questionTitle: 'Question from the team',
  answerLabel: 'Your answer',
  answerHint: 'The team sees your answer with the application.',
  answerRequired: 'Write an answer first.',
  sendAnswer: 'Send answer',
  sending: 'Sending…',
  declineReasonTitle: 'Reason',
  reapplyAfter: 'You may apply again after {date}.',
  reapplyNow: 'You may apply again.',
  applyAgain: 'Apply again',
  history: 'Full history',
};

type ApplicationTrackerProps = {
  application: PartnerApplication;
  /** Ended: the date the membership ended. */
  endedAt?: string | Date;
  locale?: string;
  /** "Now" for the apply-again date (server time keeps the first render stable). */
  now?: string | Date;
  /** Information requested: sends the applicant's answer. A rejected promise keeps the text. */
  onAnswer?: (answer: string) => void | Promise<void>;
  /** Draft: opens the application form. */
  onContinue?: () => void;
  /** Agreement pending: opens the agreement (or use `agreementHref`). */
  onSignAgreement?: () => void;
  agreementHref?: string;
  /** Declined, once the apply-again date has passed. */
  onApplyAgain?: () => void;
  /** Opens the full history (e.g. in a Drawer). */
  onShowHistory?: () => void;
  /** Translated status labels for the badge. */
  statusLabels?: Partial<Record<PartnerMembershipStatus, string>>;
  /** Under the tracker: e.g. the programme steps once accepted. */
  footer?: React.ReactNode;
  messages?: Partial<ApplicationTrackerMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

const STEP_LABEL: Record<ApplicationTrackerStepKey, keyof ApplicationTrackerMessages> = {
  submitted: 'stepSubmitted',
  review: 'stepReview',
  decision: 'stepDecision',
};

/** The headline for a status, with its placeholders filled. */
export function applicationHeadline(
  application: Pick<PartnerApplication, 'status' | 'submittedAt' | 'decidedAt' | 'acceptedLevel'>,
  messages: ApplicationTrackerMessages,
  locale?: string,
  endedAt?: string | Date,
): string {
  const level = formatLevelRef(application.acceptedLevel);
  const values = { level, date: '' };
  switch (application.status) {
    case 'draft': return messages.draft;
    case 'submitted': return fillPartnerText(messages.submitted, { date: formatDate(application.submittedAt, locale) });
    case 'under_review': return messages.underReview;
    case 'information_requested': return messages.informationRequested;
    case 'accepted': return fillPartnerText(messages.accepted, { level, date: formatDate(application.decidedAt, locale) });
    case 'agreement_pending': return fillPartnerText(messages.agreementPending, values);
    case 'declined': return messages.declined;
    case 'active': return fillPartnerText(messages.active, values);
    case 'review_due': return messages.reviewDue;
    case 'suspended': return messages.suspended;
    case 'ended': return fillPartnerText(messages.ended, { date: formatDate(endedAt, locale) });
    default: return '';
  }
}

/**
 * The company's application: submitted → under review → decision with dates, the headline for its status (announced
 * politely to screen readers), the team's question with an answer box, the accepted level, the agreement to sign, or
 * the visible decline reason and when the company may apply again.
 */
export function ApplicationTracker({
  application,
  endedAt,
  locale,
  now,
  onAnswer,
  onContinue,
  onSignAgreement,
  agreementHref,
  onApplyAgain,
  onShowHistory,
  statusLabels,
  footer,
  messages,
  className,
  ...rest
}: ApplicationTrackerProps) {
  const m = { ...DEFAULT_APPLICATION_TRACKER_MESSAGES, ...messages };
  const uid = useId();
  const [answer, setAnswer] = useState('');
  const [answerError, setAnswerError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  const { status } = application;
  const steps = applicationTrackerSteps(application);
  const headline = applicationHeadline(application, m, locale, endedAt);

  const today = useTodayMs(now);
  const reapplyAt = toPartnerDate(application.reapplyAfter);
  // Unknown "today" (server render without `now`): treat the date as not yet passed.
  const canReapply = !reapplyAt || (today !== null && today >= reapplyAt.getTime());

  async function submitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!onAnswer) return;
    const text = answer.trim();
    if (!text) {
      setAnswerError(m.answerRequired);
      return;
    }
    setAnswerError(undefined);
    setSending(true);
    try {
      await onAnswer(text);
      setAnswer('');
    } catch {
      // The host shows its own error; the text stays for another try.
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn('rounded-xl border border-border bg-surface-raised p-5 space-y-5', className)}
      {...rest}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-base font-semibold text-text-primary">{m.title}</h3>
          <p role="status" aria-live="polite" className="mt-1 text-sm text-text-primary">{headline}</p>
        </div>
        <div className="flex items-center gap-2">
          <PartnerStatusBadge status={status} labels={statusLabels} />
          {onShowHistory && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onShowHistory}
              iconLeft={<FontAwesomeIcon icon={faClockRotateLeft} className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {m.history}
            </Button>
          )}
        </div>
      </header>

      <Stepper
        steps={steps.map((s) => ({
          label: m[STEP_LABEL[s.key]],
          description: s.at ? formatDate(s.at, locale) : undefined,
          state: toStepperState(s.state),
        }))}
      />

      {status === 'draft' && onContinue && (
        <Button variant="primary" onClick={onContinue}>{m.continueApplication}</Button>
      )}

      {status === 'information_requested' && application.infoRequest && (
        <div className="space-y-3">
          <Callout
            variant="warning"
            title={fillPartnerText(m.questionTitle, { date: formatDate(application.infoRequest.askedAt, locale) })}
          >
            <p className="whitespace-pre-line">{application.infoRequest.question}</p>
            {application.infoRequest.askedBy && (
              <p className="mt-1 text-xs opacity-80">{application.infoRequest.askedBy}</p>
            )}
          </Callout>
          {onAnswer && (
            <form onSubmit={submitAnswer} noValidate className="space-y-3" aria-busy={sending || undefined}>
              <Textarea
                id={`${uid}-answer`}
                label={m.answerLabel}
                hint={m.answerHint}
                error={answerError}
                required
                rows={4}
                value={answer}
                disabled={sending}
                onChange={(e) => setAnswer(e.target.value)}
              />
              <Button type="submit" variant="primary" loading={sending} disabled={sending}>
                {sending ? m.sending : m.sendAnswer}
              </Button>
            </form>
          )}
        </div>
      )}

      {status === 'agreement_pending' && (
        <Callout variant="info" title={null} icon={<FontAwesomeIcon icon={faFileSignature} className="h-4 w-4" aria-hidden="true" />}>
          <p>{m.agreementHint}</p>
          {(onSignAgreement || agreementHref) && (
            <div className="mt-3">
              {agreementHref ? (
                <Button as="a" href={agreementHref} variant="primary" size="sm">{m.signAgreement}</Button>
              ) : (
                <Button variant="primary" size="sm" onClick={onSignAgreement}>{m.signAgreement}</Button>
              )}
            </div>
          )}
        </Callout>
      )}

      {status === 'declined' && (
        <div className="space-y-3">
          {application.declineReason && (
            <Callout variant="note" title={m.declineReasonTitle}>
              <p className="whitespace-pre-line">{application.declineReason}</p>
            </Callout>
          )}
          <p className="text-sm text-text-secondary">
            {reapplyAt && !canReapply
              ? fillPartnerText(m.reapplyAfter, { date: formatDate(application.reapplyAfter, locale) })
              : m.reapplyNow}
          </p>
          {onApplyAgain && (
            <Button variant="outline" onClick={onApplyAgain} disabled={!canReapply}>{m.applyAgain}</Button>
          )}
        </div>
      )}

      {footer}
    </section>
  );
}
