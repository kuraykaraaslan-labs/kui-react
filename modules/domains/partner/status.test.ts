import { describe, expect, it } from 'vitest';
import { applicationTrackerSteps, isMemberStatus, toStepperState } from './status';
import { daysUntil, fillPartnerText, formatDiscount, formatFigureAmount, formatLevelRef, formatPartnerDate, formatPartnerMoney, progressPercent } from './format';
import { decisionForSuggestion, levelAfterDecision } from './levels/levelReview';
import { PartnerMembershipStatusEnum, type PartnerMembershipStatus } from './types';

const states = (status: PartnerMembershipStatus) => applicationTrackerSteps({ status }).map((s) => s.state);

describe('applicationTrackerSteps', () => {
  it('maps the application statuses onto submitted → review → decision', () => {
    expect(states('draft')).toEqual(['current', 'upcoming', 'upcoming']);
    expect(states('submitted')).toEqual(['done', 'current', 'upcoming']);
    expect(states('under_review')).toEqual(['done', 'current', 'upcoming']);
    expect(states('information_requested')).toEqual(['done', 'attention', 'upcoming']);
    expect(states('declined')).toEqual(['done', 'done', 'declined']);
  });

  it('every status after an acceptance shows all three steps done', () => {
    for (const s of ['accepted', 'agreement_pending', 'active', 'review_due', 'suspended', 'ended'] as const) {
      expect(states(s)).toEqual(['done', 'done', 'done']);
      expect(isMemberStatus(s)).toBe(true);
    }
  });

  it('covers every status of the enum', () => {
    for (const s of PartnerMembershipStatusEnum.options) expect(states(s)).toHaveLength(3);
  });

  it('carries the dates of the steps that happened, never of upcoming ones', () => {
    const steps = applicationTrackerSteps({
      status: 'under_review',
      submittedAt: '2026-11-02',
      reviewStartedAt: '2026-11-04',
      decidedAt: '2026-11-09',
    });
    expect(steps.map((s) => s.at)).toEqual(['2026-11-02', '2026-11-04', undefined]);
    expect(applicationTrackerSteps({ status: 'draft', submittedAt: '2026-11-02' })[0].at).toBeUndefined();
  });

  it('translates to Stepper states', () => {
    expect(['done', 'current', 'attention', 'declined', 'upcoming'].map((s) => toStepperState(s as never)))
      .toEqual(['complete', 'active', 'warning', 'error', 'pending']);
  });
});

describe('format helpers', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(fillPartnerText('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });

  it('formats money, discounts and levels', () => {
    expect(formatPartnerMoney({ amount: 7500, currency: 'USD' })).toBe('$7,500');
    expect(formatPartnerMoney('250.000 TL')).toBe('250.000 TL');
    expect(formatFigureAmount(250000, { currency: 'TRY', label: 'TL' })).toBe('250,000 TL');
    expect(formatDiscount(30)).toBe('30 %');
    expect(formatDiscount(30, '%{value}')).toBe('%30');
    expect(formatLevelRef({ name: 'Registered integrator', discount: 30 })).toBe('Registered integrator, 30 %');
    expect(formatLevelRef({ name: 'Distributor' })).toBe('Distributor');
  });

  it('formats date-only strings without shifting the day', () => {
    expect(formatPartnerDate('2027-03-01')).toBe('Mar 1, 2027');
    expect(formatPartnerDate('not a date')).toBe('');
  });

  it('counts days and clamps progress', () => {
    expect(daysUntil('2026-12-16T00:00:00Z', new Date('2026-12-06T00:00:00Z'))).toBe(10);
    expect(daysUntil(undefined)).toBeNull();
    expect(progressPercent(5200, 7500)).toBe(69);
    expect(progressPercent(9000, 7500)).toBe(100);
    expect(progressPercent(10, undefined)).toBe(100);
  });
});

describe('level review', () => {
  const levels = [{ key: 'registered' }, { key: 'certified' }, { key: 'distributor' }];

  it('moves one level and clamps at both ends', () => {
    expect(levelAfterDecision(levels, 'registered', 'up')).toBe('certified');
    expect(levelAfterDecision(levels, 'distributor', 'up')).toBe('distributor');
    expect(levelAfterDecision(levels, 'registered', 'down')).toBe('registered');
    expect(levelAfterDecision(levels, 'certified', 'keep')).toBe('certified');
  });

  it('derives the decision from a suggestion', () => {
    expect(decisionForSuggestion(levels, 'registered', 'distributor')).toBe('up');
    expect(decisionForSuggestion(levels, 'certified', 'registered')).toBe('down');
    expect(decisionForSuggestion(levels, 'certified', undefined)).toBe('keep');
  });
});
