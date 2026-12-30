import type {
  CrmActivity,
  CrmCannedReply,
  CrmCase,
  CrmCaseItem,
  CrmCaseMessage,
  CrmCaseRateFigures,
  CrmConsentRow,
  CrmDeal,
  CrmKpi,
  CrmLead,
  CrmMergeField,
  CrmOwner,
  CrmRecord,
  CrmSegment,
  CrmSegmentField,
  CrmStage,
  CrmTask,
  PartnerCustomer,
} from '@/modules/domains/crm/types';
import type { CrmDashboardCard } from '@/modules/domains/crm/dashboard/CrmDashboard';
import type { ActivityComposerTemplate } from '@/modules/domains/crm/activity/ActivityComposer';

// Sample data for the CRM admin demo: an IoT hardware seller's sales team. Every company, person and address is invented
// (".example" domains); nothing here is a real customer.

/** "Now" of the demo (the server's clock), so due states and SLAs read the same on every render. */
export const DEMO_NOW = '2026-12-18T10:00:00Z';
export const DEMO_TZ = 'Europe/Istanbul';

export const OWNERS: CrmOwner[] = [
  { id: 'u-selin', name: 'Selin Aydın' },
  { id: 'u-emre', name: 'Emre Yıldız' },
  { id: 'u-hanna', name: 'Hanna Brouwer' },
];
const [SELIN, EMRE, HANNA] = OWNERS;

export const STAGES: CrmStage[] = [
  { id: 'new', name: 'New', probability: 10, rottingDays: 5 },
  { id: 'qualified', name: 'Qualified', probability: 25, rottingDays: 10 },
  { id: 'proposal', name: 'Proposal', probability: 60, rottingDays: 14 },
  { id: 'negotiation', name: 'Negotiation', probability: 80, rottingDays: 10 },
  { id: 'won', name: 'Won', probability: 100, kind: 'won' },
  { id: 'lost', name: 'Lost', probability: 0, kind: 'lost' },
];

export const DEALS: CrmDeal[] = [
  { id: 'd-101', title: '40 gateways for cold rooms', stageId: 'proposal', value: { amount: 18400, currency: 'EUR' }, company: 'Lindenhof Cold Chain B.V.', person: 'Jonas Vermeer', owner: SELIN, expectedClose: '2027-01-15', idleDays: 3, nextStep: 'Call about the quote on Monday', priority: 3, quote: { number: 'Q-2026-0010', version: 1, status: 'sent' }, nextActivity: { kind: 'call', subject: 'Follow up on the quote', dueAt: '2026-12-21' } },
  { id: 'd-102', title: 'Energy dashboards, 3 sites', stageId: 'qualified', value: { amount: 6400, currency: 'EUR' }, company: 'Polder Facilities', owner: HANNA, expectedClose: '2027-02-01', idleDays: 12, priority: 2, nextActivity: { kind: 'call', subject: 'Call back about the scope', dueAt: '2026-12-16' } },
  { id: 'd-103', title: 'Water meter readers, pilot', stageId: 'new', value: { amount: 92000, currency: 'TRY' }, company: 'Ege Su Hizmetleri', owner: EMRE, idleDays: 1, partner: 'Nordwind Distribution', priority: 1, nextActivity: { kind: 'meeting', subject: 'Demo with the team', dueAt: '2026-12-18T13:00:00Z' } },
  { id: 'd-104', title: 'Modbus gateways for a bottling line', stageId: 'negotiation', value: { amount: 11200, currency: 'USD' }, company: 'Tekirova Ambalaj', owner: EMRE, expectedClose: '2026-12-30', idleDays: 2, tags: [{ id: 'q4', label: 'Q4', tone: 'info' }], priority: 2, quote: { number: 'Q-2026-0011', version: 2, status: 'accepted' }, nextActivity: { kind: 'task', subject: 'Send the contract', dueAt: '2026-12-18' } },
  { id: 'd-105', title: 'Greenhouse sensors, phase 2', stageId: 'proposal', value: { amount: 7900, currency: 'EUR' }, company: 'Westland Growers Co-op', owner: SELIN, expectedClose: '2027-01-31', idleDays: 16, quote: { number: 'Q-2026-0007', version: 1, status: 'expired' } },
  { id: 'd-106', title: 'Fleet trackers, 120 vans', stageId: 'won', value: { amount: 21600, currency: 'EUR' }, company: 'Rijnmond Couriers', owner: HANNA },
  { id: 'd-107', title: 'Boiler room monitoring', stageId: 'lost', value: { amount: 3100, currency: 'EUR' }, company: 'Halvemaan Hotels', owner: SELIN },
  { id: 'd-108', title: 'Pump station telemetry', stageId: 'qualified', value: { amount: 245000, currency: 'TRY' }, company: 'Ege Su Hizmetleri', owner: EMRE, expectedClose: '2027-03-01', idleDays: 4, nextActivity: { kind: 'email', subject: 'Send the data sheets', dueAt: '2027-01-04' } },
];

export const LEADS: CrmLead[] = [
  { id: 'l-1', name: 'Jonas Vermeer', company: 'Lindenhof Cold Chain B.V.', email: 'jonas@lindenhof.example', source: 'Quote request', status: 'contacted', score: 74, owner: SELIN, createdAt: '2026-12-17T08:10:00Z', firstResponseAt: '2026-12-17T09:05:00Z', value: { amount: 18400, currency: 'EUR' }, products: ['Cellular gateway', 'Temperature probe'], country: 'NL', campaign: 'cold-chain-q4' },
  { id: 'l-2', name: 'Defne Arslan', company: 'Tekirova Ambalaj', email: 'defne@tekirova.example', source: 'AI chat', status: 'new', score: 88, hot: true, createdAt: '2026-12-18T07:30:00Z', slaDueAt: '2026-12-18T11:30:00Z', products: ['Modbus gateway'], country: 'TR' },
  { id: 'l-3', name: 'Pieter de Wit', company: 'Polder Facilities', source: 'Contact form', status: 'new', score: 41, owner: HANNA, createdAt: '2026-12-17T06:00:00Z', slaDueAt: '2026-12-17T10:00:00Z', country: 'NL' },
  { id: 'l-4', name: 'Murat Şahin', source: 'Back-in-stock alert', status: 'qualified', score: 55, owner: EMRE, createdAt: '2026-12-12T13:00:00Z', firstResponseAt: '2026-12-12T14:20:00Z', country: 'TR' },
  { id: 'l-5', name: 'Info desk', company: 'free-prizes.example', source: 'Contact form', status: 'spam', createdAt: '2026-12-16T22:00:00Z' },
];

export const RECORD: CrmRecord = {
  id: 'co-lindenhof',
  kind: 'company',
  name: 'Lindenhof Cold Chain B.V.',
  subtitle: 'Food logistics · Rotterdam, Netherlands',
  types: ['customer'],
  owner: SELIN,
  tags: [
    { id: 'gw', label: 'Gateways', tone: 'info' },
    { id: 'eu', label: 'EU account', tone: 'neutral' },
    { id: 'terms', label: 'Net 30', tone: 'success' },
  ],
  facts: [
    { id: 'country', label: 'Country', value: 'Netherlands' },
    { id: 'vat', label: 'VAT number', value: 'NL000099998B57' },
    { id: 'web', label: 'Website', value: 'lindenhof.example', href: 'https://lindenhof.example' },
    { id: 'ltv', label: 'Lifetime value', value: '€48,200' },
    { id: 'orders', label: 'Orders', value: '7' },
    { id: 'last', label: 'Last order', value: 'Dec 3, 2026' },
    { id: 'devices', label: 'Devices in warranty', value: '64' },
    { id: 'cases', label: 'Open cases', value: '1' },
  ],
  addedByPartner: 'Nordwind Distribution',
  removedByPartner: { partnerName: 'Nordwind Distribution', removedAt: '2026-12-10' },
};

export const ACTIVITIES: CrmActivity[] = [
  { id: 'a-1', kind: 'form', at: '2026-11-20T09:12:00Z', title: 'Contact form: cold room monitoring', source: 'Forms', body: 'We run 12 cold rooms and want alarms by SMS.' },
  { id: 'a-2', kind: 'call', at: '2026-11-21T13:00:00Z', title: 'Discovery call', actor: 'Selin Aydın', outcome: 'reached', body: 'Wants a pilot with 4 rooms first.' },
  { id: 'a-3', kind: 'stage', at: '2026-11-21T13:20:00Z', title: 'Deal moved to Qualified', actor: 'Selin Aydın' },
  { id: 'a-4', kind: 'order', at: '2026-12-03T10:40:00Z', title: 'Order #5521 paid (€4,860)', source: 'Shop', href: '#order-5521' },
  { id: 'a-5', kind: 'shipment', at: '2026-12-05T08:00:00Z', title: 'Shipment delivered', source: 'Shipping' },
  { id: 'a-6', kind: 'case', at: '2026-12-16T07:55:00Z', title: 'Case CASE-2041 opened: gateway does not come online', source: 'Service', href: '#case' },
  { id: 'a-7', kind: 'email', at: '2026-12-17T09:05:00Z', title: 'Quote Q-1042 sent', actor: 'Selin Aydın', body: '40 gateways and 80 probes, valid until Jan 15.' },
  { id: 'a-8', kind: 'note', at: '2026-12-17T15:30:00Z', title: 'Note', actor: 'Selin Aydın', body: 'Finance contact prefers e-mail; purchasing decides in January.' },
  { id: 'a-9', kind: 'consent', at: '2026-12-17T16:00:00Z', title: 'E-mail marketing: yes (newsletter)', source: 'Mailing platform' },
];

export const TEMPLATES: ActivityComposerTemplate[] = [
  { id: 'quote-follow-up', label: 'Quote follow-up', subject: 'Your quote Q-1042', body: 'Hello Jonas,\n\nDid you have a chance to look at the quote? Happy to walk you through it.\n\nBest regards,\nSelin' },
  { id: 'pilot', label: 'Pilot proposal', subject: 'A four-room pilot', body: 'Hello Jonas,\n\nAs discussed, here is a pilot for four cold rooms.\n\nBest regards,\nSelin' },
];

export const TASKS: CrmTask[] = [
  { id: 't-1', subject: 'Call back about pricing', kind: 'call', dueAt: '2026-12-17T14:00:00Z', owner: SELIN, priority: 'high', related: { label: 'Lindenhof Cold Chain B.V.', href: '#record' } },
  { id: 't-2', subject: 'Send revised quote', kind: 'email', dueAt: '2026-12-18T13:00:00Z', owner: SELIN, related: { label: '40 gateways for cold rooms' } },
  { id: 't-3', subject: 'Site visit at the bottling line', kind: 'meeting', dueAt: '2026-12-21T07:00:00Z', owner: EMRE, related: { label: 'Tekirova Ambalaj' } },
  { id: 't-4', subject: 'Prepare pilot plan', kind: 'task', dueAt: '2026-12-22T15:00:00Z', owner: HANNA, priority: 'low', related: { label: 'Polder Facilities' } },
  { id: 't-5', subject: 'Answer the AI chat request', kind: 'email', dueAt: '2026-12-18T11:30:00Z', owner: EMRE, priority: 'high', related: { label: 'Defne Arslan (lead)' } },
  { id: 't-6', subject: 'Book the training session', kind: 'task', dueAt: '2026-12-15T09:00:00Z', doneAt: '2026-12-15T08:40:00Z', owner: HANNA },
  { id: 't-7', subject: 'Check the pump station drawings', kind: 'task', dueAt: '2026-12-29T09:00:00Z', owner: EMRE, related: { label: 'Pump station telemetry' } },
];

export const MERGE_PAIR = {
  left: { id: 'p-201', name: 'Jonas Vermeer (contact form)' },
  right: { id: 'p-318', name: 'J. Vermeer (shop order)' },
};

export const MERGE_FIELDS: CrmMergeField[] = [
  { key: 'name', label: 'Name', left: 'Jonas Vermeer', right: 'J. Vermeer' },
  { key: 'email', label: 'E-mail', left: 'jonas@lindenhof.example', right: 'jonas@lindenhof.example' },
  { key: 'mobile', label: 'Mobile', left: null, right: '+31 6 0000 0000' },
  { key: 'title', label: 'Job title', left: 'Operations manager', right: 'Head of operations' },
  { key: 'language', label: 'Language', left: 'English', right: 'Dutch' },
];

export const MERGE_REFERENCES = ['1 deal', '1 lead', '3 orders', '18 timeline events', '2 consent rows'];

export const SEGMENT_FIELDS: CrmSegmentField[] = [
  { key: 'country', label: 'Country', type: 'choice', options: [{ value: 'NL', label: 'Netherlands' }, { value: 'TR', label: 'Türkiye' }, { value: 'DE', label: 'Germany' }] },
  { key: 'type', label: 'Company type', type: 'choice', options: [{ value: 'customer', label: 'Customer' }, { value: 'prospect', label: 'Prospect' }, { value: 'partner', label: 'Partner' }] },
  { key: 'bought', label: 'Bought from catalogue', type: 'text' },
  { key: 'orders', label: 'Orders', type: 'number' },
  { key: 'ltv', label: 'Lifetime value (EUR)', type: 'number' },
  { key: 'warrantyEnds', label: 'Warranty ends', type: 'date' },
  { key: 'lastOrder', label: 'Last order', type: 'date' },
  { key: 'emailMarketing', label: 'E-mail marketing consent', type: 'boolean' },
];

export const SEGMENT: CrmSegment = {
  join: 'and',
  groups: [
    {
      id: 'g-1',
      join: 'and',
      conditions: [
        { id: 'c-1', field: 'bought', operator: 'contains', value: 'gateway' },
        { id: 'c-2', field: 'warrantyEnds', operator: 'before', value: '2027-02-16' },
      ],
    },
    {
      id: 'g-2',
      join: 'or',
      conditions: [
        { id: 'c-3', field: 'country', operator: 'is', value: 'NL' },
        { id: 'c-4', field: 'country', operator: 'is', value: 'DE' },
      ],
    },
  ],
};

export const CONSENT: CrmConsentRow[] = [
  { id: 'cr-1', channel: 'email', purpose: 'service', granted: true, source: 'checkout', at: '2026-12-03T10:38:00Z', text: 'Send me order and delivery updates.', language: 'en', by: '/checkout' },
  { id: 'cr-2', channel: 'email', purpose: 'marketing', granted: false, source: 'form', at: '2026-11-20T09:12:00Z', text: 'Keep me posted about products (unticked).', language: 'en', by: '/contact' },
  { id: 'cr-3', channel: 'email', purpose: 'marketing', granted: true, source: 'platform', at: '2026-12-17T16:00:00Z', text: 'Newsletter double opt-in, text v3.', language: 'en', by: 'Mailing platform' },
  { id: 'cr-4', channel: 'sms', purpose: 'service', granted: true, source: 'checkout', at: '2026-12-03T10:38:00Z', text: 'Text me about my delivery.', language: 'en', by: '/checkout', iysReady: false },
  { id: 'cr-5', channel: 'sms', purpose: 'marketing', granted: false, source: 'staff', at: '2026-12-10T11:00:00Z', text: 'Said no on the phone.', by: 'Selin Aydın' },
  { id: 'cr-6', channel: 'whatsapp', purpose: 'service', granted: true, source: 'staff', at: '2026-12-11T09:20:00Z', text: 'Asked for order updates in the chat.', by: 'Selin Aydın' },
];

export const CASE: CrmCase = {
  id: 'k-2041',
  number: 'CASE-2041',
  subject: 'Gateway does not come online after install',
  status: 'open',
  priority: 'high',
  category: 'Warranty',
  customer: 'Lindenhof Cold Chain B.V.',
  order: { label: 'Order #5521', href: '#order-5521' },
  serial: { label: 'SN GW4-00A1-77F2', href: '#serial' },
  slaDueAt: '2026-12-18T13:00:00Z',
};

export const CASE_THREAD: CrmCaseMessage[] = [
  { id: 'm-1', author: 'Jonas Vermeer', from: 'customer', at: '2026-12-16T07:55:00Z', body: 'One of the four gateways stays on an orange LED and never shows up in the portal.' },
  { id: 'm-2', author: 'Selin Aydın', from: 'staff', at: '2026-12-16T08:40:00Z', body: 'Thank you, Jonas. Could you send a photo of the label and tell us which SIM card is inside?' },
  { id: 'm-3', author: 'Jonas Vermeer', from: 'customer', at: '2026-12-17T12:10:00Z', body: 'Photo attached. It is the SIM that came in the box.' },
  { id: 'm-4', author: 'Emre Yıldız', from: 'staff', at: '2026-12-17T12:30:00Z', internal: true, body: 'Firmware 2.4 has the APN issue on this batch. If 2.5 does not fix it, swap the unit.' },
];

export const CANNED: CrmCannedReply[] = [
  { id: 'fw', label: 'Firmware update', body: 'Hello Jonas,\n\nPlease update the gateway to firmware 2.5 from the device page and restart it. Let us know if the LED turns green.\n\nBest regards' },
  { id: 'rma', label: 'Replacement unit', body: 'Hello Jonas,\n\nWe are sending a replacement unit today. Please return the faulty one with the prepaid label.\n\nBest regards' },
];

export const KPIS: CrmKpi[] = [
  { id: 'pipeline', label: 'Open pipeline (EUR)', value: '€412K', delta: { value: '+8 %', direction: 'up', good: true, period: 'vs last month' } },
  { id: 'won', label: 'Won this month', value: '€86.4K', delta: { value: '+12 %', direction: 'up', good: true, period: 'vs November' } },
  { id: 'winrate', label: 'Win rate', value: '31 %', delta: { value: '−2 pts', direction: 'down', good: false, period: 'vs last quarter' } },
  { id: 'cycle', label: 'Sales cycle', value: '34 days', delta: { value: '0', direction: 'flat', period: 'vs last quarter' } },
];

export const DASHBOARD_CARDS: CrmDashboardCard[] = [
  {
    id: 'stages',
    title: 'Pipeline by stage',
    description: 'Open deals in euros, stages in order.',
    currency: 'EUR',
    sort: 'none',
    rows: [
      { id: 'new', label: 'New', value: 48000, meta: '9 deals' },
      { id: 'qualified', label: 'Qualified', value: 121000, meta: '14 deals' },
      { id: 'proposal', label: 'Proposal', value: 164000, meta: '11 deals' },
      { id: 'negotiation', label: 'Negotiation', value: 79000, meta: '4 deals' },
    ],
  },
  {
    id: 'funnel',
    title: 'Lead funnel',
    description: 'Leads of the last 90 days and how far they got.',
    sort: 'none',
    rows: [
      { id: 'leads', label: 'Leads', value: 412 },
      { id: 'qualified', label: 'Qualified', value: 168, meta: '41 %' },
      { id: 'deals', label: 'Became deals', value: 96, meta: '23 %' },
      { id: 'won', label: 'Won', value: 31, meta: '8 %' },
      { id: 'paid', label: 'Paid orders', value: 29, meta: '7 %' },
    ],
  },
  {
    id: 'sources',
    title: 'Revenue by first-touch source',
    description: 'Paid orders of the last 90 days.',
    currency: 'EUR',
    showPercent: true,
    rows: [
      { id: 'form', label: 'Contact form', value: 96400 },
      { id: 'chat', label: 'AI chat', value: 41200 },
      { id: 'quote', label: 'Quote request', value: 128900 },
      { id: 'partner', label: 'Partner deal registration', value: 63800 },
      { id: 'alert', label: 'Back-in-stock alert', value: 9100 },
    ],
    footnote: 'Attribution by the lead’s first touch; paid orders only.',
  },
];

export const SLA = { met: 172, total: 191 };

export const PARTNER_NAME = 'Nordwind Distribution';

export const PARTNER_CUSTOMERS: PartnerCustomer[] = [
  { id: 'pc-1', name: 'Ege Su Hizmetleri', kind: 'company', contact: 'Burak Öztürk', email: 'burak@egesu.example', country: 'Türkiye', stage: 'customer', addedAt: '2026-06-02', openDeals: 2, protectedUntil: '2027-03-01' },
  { id: 'pc-2', name: 'Anadolu Soğuk Zincir', kind: 'company', contact: 'Elif Kılıç', country: 'Türkiye', stage: 'prospect', addedAt: '2026-11-20', openDeals: 1, protectedUntil: '2027-02-18' },
  { id: 'pc-3', name: 'Marmara Greenhouses', kind: 'company', country: 'Türkiye', stage: 'prospect', addedAt: '2026-12-09' },
  { id: 'pc-4', name: 'Kemal Aksoy', kind: 'person', email: 'kemal@aksoy-mühendislik.example', country: 'Türkiye', stage: 'customer', addedAt: '2026-04-15', openDeals: 0, protectedUntil: '2026-10-15' },
  { id: 'pc-5', name: 'Brunnwald Kältetechnik GmbH', kind: 'company', contact: 'Lena Hoffmann', country: 'Germany', stage: 'customer', addedAt: '2026-08-30', openDeals: 1 },
];

/* ─── code cases: a partner's case for an installation, and its case rate ─── */

export const CODE_CASE_NUMBER = 'CASE-3107';

/** The checklist of one code case: two codes used at one customer's cold rooms. */
export const CODE_CASE_ITEMS: CrmCaseItem[] = [
  { id: 'customer', label: 'Customer', state: 'done', hint: 'Ege Su Hizmetleri' },
  { id: 'location', label: 'Location', state: 'done', hint: 'İzmir, Türkiye' },
  { id: 'system', label: 'System photos', state: 'done', countLabel: '4 photos', action: { label: 'Add', href: '#system-photos' } },
  { id: 'devices', label: 'Device photos', state: 'missing', hint: 'One per device, with the label and serial number readable.', action: { label: 'Add' } },
  { id: 'invoice', label: 'Invoice', state: 'missing', hint: 'The invoice to the customer: a file, its number, date and amount.', action: { label: 'Add' } },
  { id: 'serials', label: 'Serial numbers', state: 'optional', hint: 'Typed serials help us match a later service request.', action: { label: 'Add' } },
];

/** What adding an item does in the demo (the real form uploads a file). */
export const CODE_CASE_ADDED: Record<string, Partial<CrmCaseItem>> = {
  devices: { countLabel: '2 devices, 2 photos' },
  invoice: { countLabel: '1 file', hint: 'INV-2026-0418, Dec 12, 2026' },
  serials: { countLabel: '2 serials' },
};

/** One partner's figures over the last 12 months (staff only). */
export const CASE_RATE: CrmCaseRateFigures = { bought: 48, used: 31, withCase: 24, complete: 15, cases: 19, openFlags: 2 };

/** A partner that bought codes but has not used one yet. */
export const CASE_RATE_NEW_PARTNER: CrmCaseRateFigures = { bought: 10, used: 0, withCase: 0, complete: 0, openFlags: 0 };
