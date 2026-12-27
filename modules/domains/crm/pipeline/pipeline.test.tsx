import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PipelineBoard } from './PipelineBoard';
import { DealCard } from './DealCard';
import { dealActivityState, formatDealDay, matchesDeal } from './pipeline';
import { LeadCard } from '../lead/LeadCard';
import { axeViolations } from '../crm.test-utils';
import type { CrmDeal, CrmStage } from '../types';

const stages: CrmStage[] = [
  { id: 'qualified', name: 'Qualified', probability: 25, rottingDays: 10 },
  { id: 'proposal', name: 'Proposal', probability: 60 },
  { id: 'lost', name: 'Lost', probability: 0, kind: 'lost' },
];
const deals: CrmDeal[] = [
  { id: 'd1', title: '40 gateways for cold rooms', stageId: 'qualified', value: { amount: 18000, currency: 'EUR' }, company: 'Lindenhof Cold Chain', owner: { id: 'u1', name: 'Selin Aydın' }, idleDays: 12 },
  { id: 'd2', title: 'Energy dashboards', stageId: 'proposal', value: { amount: 6400, currency: 'EUR' }, owner: { id: 'u2', name: 'Emre Yıldız' } },
];

function focusCard(title: string) {
  const card = screen.getByText(title).closest('[data-card-id]') as HTMLElement;
  card.focus();
  return card;
}

describe('PipelineBoard', () => {
  it('shows count, total and weighted total per stage', () => {
    render(<PipelineBoard stages={stages} deals={deals} />);
    const totals = document.querySelectorAll('[data-part="stage-totals"]');
    expect(totals[0]).toHaveTextContent('1 deals');
    expect(totals[0]).toHaveTextContent('Total €18,000');
    expect(totals[0]).toHaveTextContent('Weighted €4,500');
    expect(totals[2]).not.toHaveTextContent('Weighted');
    expect(screen.getByText('Idle 12 days')).toBeInTheDocument();
  });

  it('moves a deal to the next stage with Alt + Right and announces it', async () => {
    const user = userEvent.setup();
    const onDealMove = vi.fn();
    render(<PipelineBoard stages={stages} deals={deals} onDealMove={onDealMove} />);
    focusCard('40 gateways for cold rooms');
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(onDealMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'd1' }), 'proposal', 1, {}));
    expect(await screen.findByText('40 gateways for cold rooms moved from Qualified · 25 % to Proposal · 60 %')).toBeInTheDocument();
  });

  it('asks the lost reason in the ConfirmDialog; cancelling puts the deal back', async () => {
    const user = userEvent.setup();
    const onDealMove = vi.fn();
    render(<PipelineBoard stages={stages} deals={deals} onDealMove={onDealMove} />);
    focusCard('Energy dashboards');
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    let dialog = await screen.findByRole('dialog', { name: 'Mark deal lost' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(onDealMove).not.toHaveBeenCalled();
    await waitFor(() => {
      const proposal = screen.getByRole('list', { name: /Proposal/ });
      expect(within(proposal).getByText('Energy dashboards')).toBeInTheDocument();
    });

    focusCard('Energy dashboards');
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    dialog = await screen.findByRole('dialog', { name: 'Mark deal lost' });
    const confirm = within(dialog).getByRole('button', { name: 'Mark lost' });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByRole('textbox'), 'Chose a cheaper competitor');
    await user.click(confirm);
    await waitFor(() =>
      expect(onDealMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'd2' }), 'lost', 0, { lostReason: 'Chose a cheaper competitor' }),
    );
  });

  it('filters by owner and passes axe', async () => {
    const user = userEvent.setup();
    const { container } = render(<PipelineBoard stages={stages} deals={deals} />);
    await user.selectOptions(screen.getByLabelText('Owner'), 'u2');
    expect(screen.queryByText('40 gateways for cold rooms')).toBeNull();
    expect(screen.getByText('Energy dashboards')).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('DealCard and LeadCard', () => {
  it('DealCard opens from its title outside a board', async () => {
    const onOpen = vi.fn();
    render(<DealCard deal={deals[1]} stage={stages[1]} showProbability onOpen={onOpen} />);
    expect(screen.getByText('60 %')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Energy dashboards' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('LeadCard shows hot, status and an overdue SLA as a badge', async () => {
    const { container } = render(
      <LeadCard
        now="2026-12-20T15:00:00Z"
        lead={{ id: 'l1', name: 'Jonas Vermeer', company: 'Polder Facilities', source: 'AI chat', status: 'new', hot: true, score: 82, createdAt: '2026-12-20T08:00:00Z', slaDueAt: '2026-12-20T12:00:00Z' }}
      />,
    );
    expect(screen.getByText('Hot')).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
    expect(container.querySelector('[data-sla="missed"]')).toHaveTextContent('Response overdue by 3 h');
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe('PipelineBoard variant="board"', () => {
  const NOW = '2026-12-18T10:00:00Z';
  const planned: CrmDeal[] = [
    { ...deals[0], priority: 2, nextActivity: { kind: 'call', subject: 'Call back', dueAt: '2026-12-16' }, quote: { number: 'Q-7', version: 2, status: 'sent' } },
    { id: 'd3', title: 'Pump station', stageId: 'qualified', value: { amount: 2000, currency: 'EUR' }, company: 'Ege Su' },
    { ...deals[1], nextActivity: { kind: 'meeting', dueAt: '2026-12-18T08:00:00Z' } },
  ];
  const stage = (name: string) => screen.getByRole('region', { name: `Column ${name}` });

  it('header: name, probability, total, count, weighted; lost starts folded; only given controls', async () => {
    const { container } = render(<PipelineBoard variant="board" stages={stages} deals={planned} now={NOW} timeZone="UTC" />);
    expect(within(stage('Qualified')).getByRole('heading', { name: 'Qualified' })).toBeInTheDocument();
    const totals = stage('Qualified').querySelector('[data-part="stage-totals"]');
    expect(totals).toHaveTextContent('€20,0002 dealsWeighted €5,000');
    expect(stage('Proposal').querySelector('[data-part="stage-totals"]')).toHaveTextContent('1 deal');
    expect(stage('Lost')).toHaveAttribute('data-collapsed', 'true');
    expect(screen.queryByRole('button', { name: /^Add/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Priority/ })).toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('a part of the bar shows only its deals in its stage; pressed again, all; totals stay', async () => {
    const user = userEvent.setup();
    render(<PipelineBoard variant="board" stages={stages} deals={planned} now={NOW} timeZone="UTC" />);
    const part = within(stage('Qualified')).getByRole('button', { name: 'Overdue: 1' });
    await user.click(part);
    expect(part).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Pump station')).toBeNull();
    expect(screen.getByText('Energy dashboards')).toBeInTheDocument();
    expect(stage('Qualified').querySelector('[data-part="stage-totals"]')).toHaveTextContent('2 deals');
    await user.click(part);
    expect(screen.getByText('Pump station')).toBeInTheDocument();
  });

  it('search hides cards and says when a stage has no match', async () => {
    const user = userEvent.setup();
    render(<PipelineBoard variant="board" searchable stages={stages} deals={planned} now={NOW} timeZone="UTC" />);
    await user.type(screen.getByRole('searchbox', { name: 'Search the board' }), 'ege');
    expect(screen.getByText('Pump station')).toBeInTheDocument();
    expect(screen.queryByText('Energy dashboards')).toBeNull();
    expect(within(stage('Proposal')).getByText('No deal fits here')).toBeInTheDocument();
  });

  it('quick add gives the texts and shows a refusal; priority and stage edits reach the host with the stage', async () => {
    const user = userEvent.setup();
    const onDealAdd = vi.fn().mockRejectedValue(new Error('Give a company for the deal.'));
    const onDealPriorityChange = vi.fn();
    const onStageReorder = vi.fn();
    render(
      <PipelineBoard variant="board" stages={stages} deals={planned} now={NOW} timeZone="UTC" onDealAdd={onDealAdd}
        onDealPriorityChange={onDealPriorityChange} onStageReorder={onStageReorder} />,
    );
    expect(screen.queryByRole('button', { name: 'Add a deal to Lost' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Add a deal to Qualified' }));
    await user.type(screen.getByRole('textbox', { name: 'Deal title' }), 'Pilot');
    await user.type(screen.getByRole('textbox', { name: 'Value' }), '2500{Enter}');
    expect(onDealAdd).toHaveBeenCalledWith(stages[0], { title: 'Pilot', company: '', person: '', email: '', value: '2500' });
    expect(await screen.findByText('Give a company for the deal.')).toBeInTheDocument();

    const card = screen.getByText('40 gateways for cold rooms').closest('article') as HTMLElement;
    await user.click(within(card).getByRole('button', { name: 'Priority 2 of 3' }));
    expect(onDealPriorityChange).toHaveBeenLastCalledWith(planned[0], 0);
    await user.click(within(card).getByRole('button', { name: 'Priority 3 of 3' }));
    expect(onDealPriorityChange).toHaveBeenLastCalledWith(planned[0], 3);

    await user.click(screen.getByRole('button', { name: 'Options of Qualified' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move right' }));
    expect(onStageReorder).toHaveBeenCalledWith(['proposal', 'qualified', 'lost'], stages[0]);
  });

  it('keeps the card in the lost stage while its reason is asked, and returns focus to it on cancel', async () => {
    const user = userEvent.setup();
    render(<PipelineBoard variant="board" foldedStageIds={[]} stages={stages} deals={planned} now={NOW} timeZone="UTC" />);
    focusCard('Energy dashboards');
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    const dialog = await screen.findByRole('dialog', { name: 'Mark deal lost' });
    expect(within(stage('Lost')).getByText('Energy dashboards')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(within(stage('Proposal')).getByText('Energy dashboards').closest('[data-card-id]')).toHaveFocus());
  });

  it('DealCard shows the quote, the activity with its state, and initials', async () => {
    const { container } = render(<DealCard variant="board" deal={planned[0]} stage={stages[0]} now={NOW} timeZone="UTC" />);
    expect(screen.getByText('Q-7 v2 · Sent')).toBeInTheDocument();
    expect(container.querySelector('[data-part="next-activity"]')).toHaveAttribute('data-state', 'overdue');
    expect(container.querySelector('[data-part="next-activity"]')).toHaveTextContent('Call backOverdue Dec 16');
    expect(screen.getByRole('img', { name: 'Priority 2 of 3' })).toBeInTheDocument();
    expect(screen.getByText('SA')).toBeInTheDocument();
    expect(screen.getByText('25 %')).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('dealActivityState goes by calendar day in the time zone', () => {
    const at = (dueAt?: string): CrmDeal => ({ ...deals[0], nextActivity: { kind: 'task', dueAt } });
    expect(dealActivityState(deals[0], NOW, 'UTC')).toBe('none');
    expect(dealActivityState(at(), NOW, 'UTC')).toBe('planned');
    expect(dealActivityState(at('2026-12-18T08:00:00Z'), NOW, 'UTC')).toBe('today');
    expect(dealActivityState(at('2026-12-17'), NOW, 'UTC')).toBe('overdue');
    expect(dealActivityState(at('2026-12-18'), NOW, 'America/New_York')).toBe('today');
    expect(dealActivityState(at('2026-12-17T22:30:00Z'), NOW, 'Europe/Istanbul')).toBe('today');
    expect(formatDealDay('2026-12-28', 'en-US', NOW)).toBe('Dec 28');
    expect(formatDealDay('2027-01-04', 'en-US', NOW)).toBe('Jan 4, 2027');
    expect(matchesDeal(planned[0], 'q-7 SELIN')).toBe(true);
    expect(matchesDeal(planned[0], 'q-7 emre')).toBe(false);
  });
});
