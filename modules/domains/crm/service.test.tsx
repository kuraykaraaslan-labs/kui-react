import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConsentList } from './consent/ConsentList';
import { CaseThread } from './case/CaseThread';
import { CrmDashboard } from './dashboard/CrmDashboard';
import { PartnerCustomerList } from './partner/PartnerCustomerList';
import { axeViolations } from './crm.test-utils';
import type { CrmCase, CrmCaseMessage, CrmConsentRow, PartnerCustomer } from './types';

const consent: CrmConsentRow[] = [
  { id: 'r1', channel: 'email', purpose: 'marketing', granted: true, source: 'newsletter', at: '2026-02-01T09:00:00Z', text: 'Send me product news.', language: 'en' },
  { id: 'r2', channel: 'email', purpose: 'marketing', granted: false, source: 'unsubscribe', at: '2026-09-14T18:20:00Z' },
  { id: 'r3', channel: 'sms', purpose: 'service', granted: true, source: 'checkout', at: '2026-03-03T12:00:00Z', iysReady: true },
];

describe('ConsentList', () => {
  it('shows the latest row per channel and purpose, and the ledger in a DataTable', async () => {
    const { container } = render(<ConsentList rows={consent} showIys locale="en-US" timeZone="UTC" />);
    const emailMarketing = container.querySelector('[data-channel="email"][data-purpose="marketing"]')!;
    expect(emailMarketing).toHaveAttribute('data-state', 'no');
    expect(container.querySelector('[data-channel="call"][data-purpose="marketing"]')).toHaveAttribute('data-state', 'never');
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    expect(screen.getByText('Fit for İYS')).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('records a staff answer through the ConfirmDialog with the required "how" text', async () => {
    const user = userEvent.setup();
    const onRecord = vi.fn();
    const { container } = render(<ConsentList rows={consent} onRecord={onRecord} />);
    const card = container.querySelector('[data-channel="sms"][data-purpose="service"]') as HTMLElement;
    await user.click(within(card).getByRole('button', { name: /Record no/ }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Record “No” for Service by sms');
    const confirm = within(dialog).getByRole('button', { name: 'Record' });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByRole('textbox'), 'Asked on the phone');
    await user.click(confirm);
    await waitFor(() => expect(onRecord).toHaveBeenCalledWith({ channel: 'sms', purpose: 'service', granted: false, note: 'Asked on the phone' }));
  });

  it('shows WhatsApp as a channel of its own and records an answer for it', async () => {
    const user = userEvent.setup();
    const onRecord = vi.fn();
    const { container } = render(<ConsentList rows={consent} onRecord={onRecord} />);
    const card = container.querySelector('[data-channel="whatsapp"][data-purpose="marketing"]') as HTMLElement;
    expect(card).toHaveAttribute('data-state', 'never');
    await user.click(within(card).getByRole('button', { name: /Record yes/ }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox'), 'Wrote it in the chat');
    await user.click(within(dialog).getByRole('button', { name: 'Record' }));
    await waitFor(() => expect(onRecord).toHaveBeenCalledWith({ channel: 'whatsapp', purpose: 'marketing', granted: true, note: 'Wrote it in the chat' }));
  });

  it('leaves WhatsApp out when the channels are given', () => {
    const { container } = render(<ConsentList rows={consent} channels={['email', 'sms', 'call']} />);
    expect(container.querySelector('[data-channel="whatsapp"]')).toBeNull();
    expect(container.querySelectorAll('[data-part="states"] > li')).toHaveLength(6);
  });
});

const caseInfo: CrmCase = {
  id: 'k1', number: 'CASE-2041', subject: 'Gateway does not come online', status: 'open', priority: 'high',
  customer: 'Lindenhof Cold Chain', order: { label: 'Order #5521', href: '/orders/5521' }, slaDueAt: '2026-12-20T12:00:00Z',
};
const thread: CrmCaseMessage[] = [
  { id: 'm1', author: 'Jonas Vermeer', from: 'customer', body: 'The LED stays orange.', at: '2026-12-20T08:00:00Z' },
  { id: 'm2', author: 'Selin Aydın', from: 'staff', body: 'Firmware 2.4 has a known issue.', at: '2026-12-20T08:30:00Z', internal: true },
];

describe('CaseThread', () => {
  it('marks internal notes, switches reply / note with a segmented control and sends on the button', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const { container } = render(
      <CaseThread
        caseInfo={caseInfo}
        thread={thread}
        now="2026-12-20T10:00:00Z"
        cannedReplies={[{ id: 'fw', label: 'Firmware update', body: 'Please update to firmware 2.5.' }]}
        onSend={onSend}
        timeZone="UTC"
      />,
    );
    expect(screen.getByText('Internal note', { selector: 'span' })).toBeInTheDocument();
    expect(container.querySelector('[data-part="sla"]')).toHaveTextContent('Next reply due in 2 h');
    await user.selectOptions(screen.getByLabelText('Canned reply'), 'fw');
    expect(screen.getByLabelText(/^Reply/)).toHaveValue('Please update to firmware 2.5.');
    await user.click(screen.getByRole('button', { name: /Send reply/ }));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith({ body: 'Please update to firmware 2.5.', internal: false }));

    await user.click(screen.getByRole('button', { name: 'Internal note' }));
    expect(screen.getByRole('button', { name: 'Internal note' })).toHaveAttribute('aria-pressed', 'true');
    await user.type(screen.getByLabelText(/Note \(staff only\)/), 'Escalate if 2.5 fails');
    await user.click(screen.getByRole('button', { name: /Add note/ }));
    await waitFor(() => expect(onSend).toHaveBeenLastCalledWith({ body: 'Escalate if 2.5 fails', internal: true }));
    expect(await axeViolations(container)).toEqual([]);
  });

  it('changes the status on Apply only', async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();
    render(<CaseThread caseInfo={caseInfo} thread={thread} onStatusChange={onStatusChange} />);
    const apply = screen.getByRole('button', { name: 'Apply' });
    expect(apply).toBeDisabled();
    await user.selectOptions(screen.getByLabelText('Status'), 'waiting');
    expect(onStatusChange).not.toHaveBeenCalled();
    await user.click(apply);
    expect(onStatusChange).toHaveBeenCalledWith('waiting');
  });
});

describe('CrmDashboard', () => {
  it('draws KPI tiles with an arrowed delta, ranked cards and the SLA meter with words', async () => {
    const { container } = render(
      <CrmDashboard
        kpis={[
          { id: 'pipe', label: 'Open pipeline', value: '€412K', delta: { value: '+8 %', direction: 'up', good: true, period: 'vs last month' } },
          { id: 'cycle', label: 'Sales cycle', value: '34 days', delta: { value: '+3 days', direction: 'up', good: false } },
        ]}
        cards={[{ id: 'funnel', title: 'Lead funnel', sort: 'none', rows: [{ id: 'l', label: 'Leads', value: 240 }, { id: 'q', label: 'Qualified', value: 96 }] }]}
        sla={{ met: 43, total: 50 }}
      />,
    );
    expect(screen.getByText('Open pipeline')).toBeInTheDocument();
    expect(container.querySelector('[data-direction="up"]')).toHaveTextContent('+8 %');
    expect(screen.getByRole('list', { name: 'Lead funnel' })).toHaveTextContent('240');
    expect(container.querySelector('[data-card="sla"]')).toHaveAttribute('data-state', 'warn');
    expect(screen.getByText('86 % answered in time (43 of 50)')).toBeInTheDocument();
    expect(screen.getByText('Below target')).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

const customers: PartnerCustomer[] = [
  { id: 'c1', name: 'Polder Facilities', kind: 'company', contact: 'Jonas Vermeer', country: 'Netherlands', stage: 'customer', addedAt: '2026-05-04', openDeals: 2, protectedUntil: '2027-02-01' },
  { id: 'c2', name: 'Anadolu Soğuk Zincir', kind: 'company', country: 'Türkiye', stage: 'prospect', addedAt: '2026-11-20' },
];

describe('PartnerCustomerList', () => {
  it('lists only what it is given, with no staff columns, and filters by stage', async () => {
    const user = userEvent.setup();
    const { container } = render(<PartnerCustomerList customers={customers} now="2026-12-20" />);
    expect(screen.queryByText(/Owner/)).toBeNull();
    expect(screen.getByText('Only the customers your company added are shown here.')).toBeInTheDocument();
    expect(screen.getByText('Until Feb 1, 2027')).toBeInTheDocument();
    await user.click(within(screen.getByRole('group', { name: 'Stage' })).getByRole('button', { name: 'Prospect' }));
    expect(screen.queryByText('Polder Facilities')).toBeNull();
    expect(screen.getByText('Anadolu Soğuk Zincir')).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('removes from the partner’s list only after the ConfirmDialog', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<PartnerCustomerList customers={customers} onRemove={onRemove} />);
    const row = screen.getByText('Polder Facilities').closest('tr')!;
    await user.click(within(row).getByRole('button', { name: /actions/i }));
    await user.click(await screen.findByRole('menuitem', { name: 'Remove from my list' }));
    const dialog = await screen.findByRole('dialog', { name: 'Remove customer' });
    expect(onRemove).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Remove from my list' }));
    await waitFor(() => expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' })));
  });
});
