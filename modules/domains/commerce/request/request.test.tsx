import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RequestForm } from './RequestForm';
import { RequestList } from './RequestList';
import { requestStatusMeta } from './requestStatus';
import type { MemberRequest, RequestField } from './types';
import { validateRequest } from './validateRequest';

const fields: RequestField[] = [
  { key: 'company', label: 'Customer company', type: 'text', required: true },
  { key: 'country', label: 'Customer country', type: 'country', required: true },
  { key: 'email', label: 'Contact e-mail', type: 'email' },
  { key: 'devices', label: 'Expected devices', type: 'number' },
  { key: 'consent', label: 'The customer agreed', type: 'checkbox', required: true },
];

const req = (over: Partial<MemberRequest> = {}): MemberRequest => ({
  id: 'r1',
  title: 'Acme GmbH',
  kindLabel: 'Deal registration',
  status: 'new',
  createdAt: '2026-10-02',
  fields: [{ label: 'Project', value: 'Cold rooms' }],
  ...over,
});

describe('validateRequest', () => {
  it('reports required, consent, e-mail, country and number problems', () => {
    expect(validateRequest(fields, {})).toEqual({
      company: 'Customer company is required.',
      country: 'Customer country is required.',
      consent: 'Please confirm: The customer agreed',
    });
    expect(validateRequest(fields, { company: 'A', country: 'DEU', email: 'x@', devices: 'ten', consent: true })).toEqual({
      country: 'Use the two-letter country code, e.g. DE.',
      email: 'Enter an e-mail address like name@example.com.',
      devices: 'Enter a number.',
    });
    expect(validateRequest(fields, { company: 'A', country: 'de', email: 'a@b.co', devices: '12', consent: true })).toEqual({});
  });
});

describe('validateRequest, phone', () => {
  const phone: RequestField[] = [{ key: 'phone', label: 'Contact phone', type: 'tel', required: true }];
  it.each(['+90 (212) 555 01 23', '030/1234-567', '02125550123'])('accepts %s', (v) => {
    expect(validateRequest(phone, { phone: v })).toEqual({});
  });
  it.each(['12345', 'call me', '1234567890123456', '+90 212 555 x12'])('refuses %s', (v) => {
    expect(validateRequest(phone, { phone: v })).toEqual({ phone: 'Enter a phone number, with the country code if it is abroad.' });
  });
});

describe('requestStatusMeta', () => {
  it('uses the kind’s own label and tone, then translations, then defaults, then the key', () => {
    expect(requestStatusMeta('approved', { label: 'Approved, protected' })).toEqual({ label: 'Approved, protected', tone: 'success' });
    expect(requestStatusMeta('new', undefined, { new: 'Neu' })).toEqual({ label: 'Neu', tone: 'info' });
    expect(requestStatusMeta('awaiting')).toEqual({ label: 'Awaiting confirmation', tone: 'warning' });
    expect(requestStatusMeta('custom')).toEqual({ label: 'custom', tone: 'neutral' });
  });
});

describe('RequestList', () => {
  it('shows the empty text and no waiting section without requests', () => {
    render(<RequestList requests={[]} />);
    expect(screen.getByText('You have not sent a request yet.')).toBeInTheDocument();
    expect(screen.queryByText('Waiting for your confirmation')).not.toBeInTheDocument();
  });

  it('shows status, protection and history of own requests', () => {
    render(
      <RequestList
        requests={[
          req({
            status: 'approved',
            statusLabel: 'Approved, protected',
            protected: true,
            history: [
              { id: 'a', at: '2026-10-02', status: 'new' },
              { id: 'b', at: '2026-10-05', status: 'approved', statusLabel: 'Approved, protected' },
            ],
          }),
        ]}
      />,
    );
    const card = screen.getByRole('article', { name: 'Acme GmbH' });
    expect(within(card).getAllByText('Approved, protected').length).toBeGreaterThan(0);
    expect(within(card).getByText('Protected')).toBeInTheDocument();
    expect(within(card).getByText('History')).toBeInTheDocument();
    expect(within(card).getByText('Cold rooms')).toBeInTheDocument();
  });

  it('lets a confirmer confirm or reject, with names per request', async () => {
    const onConfirm = vi.fn();
    const onReject = vi.fn();
    render(<RequestList requests={[]} waiting={[req({ status: 'awaiting' })]} onConfirm={onConfirm} onReject={onReject} />);
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Acme GmbH' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reject Acme GmbH' }));
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1' }));
    expect(onReject).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1' }));
  });
});

describe('RequestForm', () => {
  it('shows an error summary and does not send with missing answers', async () => {
    const onSubmit = vi.fn();
    render(<RequestForm kindLabel="Deal registration" fields={fields} onSubmit={onSubmit} />);
    expect(screen.getByRole('heading', { name: 'New: Deal registration' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Please check 3 field(s) below.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends the values, the chosen country’s code, and the basket choice', async () => {
    const onSubmit = vi.fn();
    render(<RequestForm kindLabel="Deal registration" fields={fields} basketCount={2} onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/Customer company/), 'Acme');
    await userEvent.click(screen.getByRole('combobox', { name: /Customer country/ }));
    await userEvent.click(screen.getByRole('option', { name: /Germany/ }));
    await userEvent.click(screen.getByLabelText(/The customer agreed/));
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith({ values: { company: 'Acme', country: 'DE', consent: true }, includeBasket: true });
  });
});
