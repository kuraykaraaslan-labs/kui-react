'use client';
import { useState } from 'react';
import { InlineAlert } from '@/modules/app/InlineAlert';
import { RequestForm, RequestList, type MemberRequest, type RequestField } from '@/modules/domains/commerce/request';

/** A deal registration is a request kind: the customer the partner works with, protected while the partner is active. */
const FIELDS: RequestField[] = [
  { key: 'company', label: 'Customer company', type: 'text', required: true },
  { key: 'country', label: 'Customer country', type: 'country', required: true },
  { key: 'city', label: 'City', type: 'text' },
  { key: 'contact', label: 'Contact name', type: 'text', required: true },
  { key: 'email', label: 'Contact e-mail', type: 'email', required: true },
  { key: 'phone', label: 'Contact phone', type: 'tel', required: true },
  { key: 'project', label: 'Project', type: 'textarea', required: true },
  { key: 'devices', label: 'Expected devices', type: 'number' },
  { key: 'start', label: 'Expected start', type: 'text', hint: 'e.g. 2027-03' },
  { key: 'consent', label: 'The customer agreed that we register them', type: 'checkbox', required: true },
];

const OWN: MemberRequest[] = [
  {
    id: 'r12',
    title: 'Nordwerk Dairy GmbH',
    kindLabel: 'Deal registration',
    status: 'approved',
    statusLabel: 'Approved, protected',
    tone: 'success',
    createdAt: '2026-10-02',
    protected: true,
    fields: [
      { label: 'Customer country', value: 'Germany' },
      { label: 'Project', value: 'Cold-room monitoring in 3 plants' },
      { label: 'Expected devices', value: '140' },
    ],
    history: [
      { id: 'h1', at: '2026-10-02', status: 'awaiting' },
      { id: 'h2', at: '2026-10-03', status: 'new' },
      { id: 'h3', at: '2026-10-06', status: 'approved', statusLabel: 'Approved, protected' },
    ],
  },
  {
    id: 'r15',
    title: 'Ege Su Kooperatifi',
    kindLabel: 'Deal registration',
    status: 'awaiting',
    createdAt: '2026-11-28',
    fields: [
      { label: 'Customer country', value: 'Türkiye' },
      { label: 'Project', value: 'Irrigation pumps, LoRaWAN' },
    ],
  },
];

const WAITING: MemberRequest[] = [
  {
    id: 'r16',
    title: 'Baltic Cold Chain SIA',
    kindLabel: 'Deal registration',
    status: 'awaiting',
    createdAt: '2026-12-01',
    fields: [
      { label: 'Registered by', value: 'Delta Automation (integrator)' },
      { label: 'Customer country', value: 'Latvia' },
      { label: 'Project', value: 'Fleet of 60 reefer trailers' },
    ],
  },
];

export default function PartnerDealsPage() {
  const [notice, setNotice] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(WAITING);
  return (
    <>
      <h2 className="text-lg font-semibold text-text-primary">Deal registration</h2>
      <p className="text-sm text-text-secondary">
        Register a customer before you quote them: the first partner to register keeps the discount for that customer while
        its membership is active.
      </p>
      <div role="status">{notice && <InlineAlert variant="success" message={notice} />}</div>
      <RequestList
        requests={OWN}
        waiting={waiting}
        locale="en-US"
        onConfirm={(r) => {
          setWaiting((w) => w.filter((x) => x.id !== r.id));
          setNotice(`Confirmed. ${r.title} now goes to the team.`);
        }}
        onReject={(r) => {
          setWaiting((w) => w.filter((x) => x.id !== r.id));
          setNotice(`Rejected. The integrator sees it in their requests.`);
        }}
      />
      <div className="rounded-lg border border-border bg-surface-raised p-4">
        <RequestForm
          kindLabel="Deal registration"
          fields={FIELDS}
          onSubmit={() => setNotice('Thank you. Your deal registration has reached us.')}
        />
      </div>
    </>
  );
}
