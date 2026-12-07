import type { PartnerApplication, PartnerMembershipStatus, PartnerStepState } from './types';

export type PartnerStatusTone = 'neutral' | 'info' | 'primary' | 'warning' | 'success' | 'error';

/** Default English label of each status. Hosts translate through `labels` props. */
export const PARTNER_STATUS_LABELS: Record<PartnerMembershipStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  information_requested: 'Information requested',
  accepted: 'Accepted',
  agreement_pending: 'Agreement pending',
  declined: 'Declined',
  active: 'Active',
  review_due: 'Review due',
  suspended: 'Suspended',
  ended: 'Ended',
};

export const PARTNER_STATUS_TONE: Record<PartnerMembershipStatus, PartnerStatusTone> = {
  draft: 'neutral',
  submitted: 'info',
  under_review: 'info',
  information_requested: 'warning',
  accepted: 'success',
  agreement_pending: 'warning',
  declined: 'error',
  active: 'success',
  review_due: 'primary',
  suspended: 'error',
  ended: 'neutral',
};

/** Statuses of a company that has not been decided on yet. */
export const PARTNER_APPLICATION_STATUSES: readonly PartnerMembershipStatus[] = [
  'draft', 'submitted', 'under_review', 'information_requested',
];

/** Statuses after an acceptance (the company is, or was, a partner). */
export const PARTNER_MEMBER_STATUSES: readonly PartnerMembershipStatus[] = [
  'accepted', 'agreement_pending', 'active', 'review_due', 'suspended', 'ended',
];

export function isApplicationStatus(status: PartnerMembershipStatus): boolean {
  return PARTNER_APPLICATION_STATUSES.includes(status);
}

export function isMemberStatus(status: PartnerMembershipStatus): boolean {
  return PARTNER_MEMBER_STATUSES.includes(status);
}

/** Whether the level's discount and protection are paused (suspended) or gone (ended). */
export function isDiscountPaused(status: PartnerMembershipStatus): boolean {
  return status === 'suspended' || status === 'ended';
}

/** Default screen-reader words for the programme step states. */
export const PARTNER_STEP_STATE_LABELS: Record<PartnerStepState, string> = {
  done: 'Done',
  current: 'Current step',
  upcoming: 'Upcoming',
};

/* ─── application tracker ─── */

export type ApplicationTrackerStepKey = 'submitted' | 'review' | 'decision';

/**
 * A tracker step's state. Beyond the programme step states: `attention` (the team asked a question and waits for the
 * applicant) and `declined` (the decision step of a declined application).
 */
export type ApplicationTrackerStepState = PartnerStepState | 'attention' | 'declined';

export type ApplicationTrackerStep = {
  key: ApplicationTrackerStepKey;
  state: ApplicationTrackerStepState;
  /** The date that belongs to the step (sent, taken up, decided), when known. */
  at?: string | Date;
};

/**
 * The three tracker steps (submitted → under review → decision) for a status:
 *
 * | status                                                        | submitted | review    | decision |
 * |---------------------------------------------------------------|-----------|-----------|----------|
 * | draft                                                         | current   | upcoming  | upcoming |
 * | submitted                                                     | done      | current   | upcoming |
 * | under_review                                                  | done      | current   | upcoming |
 * | information_requested                                         | done      | attention | upcoming |
 * | accepted, agreement_pending, active, review_due, suspended, ended | done  | done      | done     |
 * | declined                                                      | done      | done      | declined |
 */
export function applicationTrackerSteps(
  application: Pick<PartnerApplication, 'status' | 'submittedAt' | 'reviewStartedAt' | 'decidedAt'>,
): ApplicationTrackerStep[] {
  const { status, submittedAt, reviewStartedAt, decidedAt } = application;
  const states = TRACKER_STATES[status];
  return [
    { key: 'submitted', state: states[0], at: status === 'draft' ? undefined : submittedAt },
    { key: 'review', state: states[1], at: states[1] === 'upcoming' ? undefined : reviewStartedAt },
    { key: 'decision', state: states[2], at: states[2] === 'upcoming' ? undefined : decidedAt },
  ];
}

type TrackerRow = [ApplicationTrackerStepState, ApplicationTrackerStepState, ApplicationTrackerStepState];

const DECIDED: TrackerRow = ['done', 'done', 'done'];

const TRACKER_STATES: Record<PartnerMembershipStatus, TrackerRow> = {
  draft: ['current', 'upcoming', 'upcoming'],
  submitted: ['done', 'current', 'upcoming'],
  under_review: ['done', 'current', 'upcoming'],
  information_requested: ['done', 'attention', 'upcoming'],
  accepted: DECIDED,
  agreement_pending: DECIDED,
  active: DECIDED,
  review_due: DECIDED,
  suspended: DECIDED,
  ended: DECIDED,
  declined: ['done', 'done', 'declined'],
};

/** The Stepper state of a tracker or programme step. */
export function toStepperState(state: ApplicationTrackerStepState): 'complete' | 'active' | 'warning' | 'error' | 'pending' {
  switch (state) {
    case 'done': return 'complete';
    case 'current': return 'active';
    case 'attention': return 'warning';
    case 'declined': return 'error';
    default: return 'pending';
  }
}
