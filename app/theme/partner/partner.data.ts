import type {
  ApplicationQuestion,
  MembershipHistoryEntry,
  PartnerApplication,
  PartnerCompany,
  PartnerIntegrator,
  PartnerLevel,
  PartnerMembership,
  PartnerPerson,
  PartnerProgress,
  PartnerProject,
  PartnerRenewal,
  PartnerStep,
  PartnerYearFigures,
} from '@/modules/domains/partner/types';

// Sample data for the partner portal demo (a distributor that was accepted as Registered integrator, now Certified).

export const COMPANY_NAME = 'Northwind Automation';

/** "Today" of the demo, so dates and the review countdown read the same on every render. */
export const DEMO_NOW = '2026-12-06T09:00:00Z';

export const LEVELS: PartnerLevel[] = [
  {
    key: 'registered',
    name: 'Registered integrator',
    discount: 30,
    description: 'Every partner starts here.',
    requirements: ['Partner agreement signed', 'One trained person'],
    benefits: ['Free demo workspace (internal use)', 'Training and certification', 'Sales decks and use cases', 'Deal registration and price protection'],
  },
  {
    key: 'certified',
    name: 'Certified integrator',
    discount: 40,
    description: 'Reached with volume and certification.',
    requirements: ['A certified team', 'At least $7,500 · €6,900 · 250,000 TL of purchases a year'],
    benefits: ['Everything in Registered', 'Partner licence server for on-premises installs', 'Listed in the partner directory'],
  },
  {
    key: 'distributor',
    name: 'Distributor',
    discount: 50,
    description: 'Serves integrators and passes 30–40 % on to them.',
    requirements: ['At least $45,000 · €41,900 · 1,500,000 TL of purchases a year'],
    benefits: ['Everything in Certified', 'White label included', 'Your own integrators in the portal'],
  },
];

export const STEPS: PartnerStep[] = [
  { key: 'sign', label: 'Sign', description: 'Agreement, Registered level 30 %', state: 'done' },
  { key: 'train', label: 'Train', description: 'One person; the demo workspace opens', state: 'done' },
  { key: 'register', label: 'Register', description: 'Your first deals', state: 'done' },
  { key: 'grow', label: 'Grow', description: 'Certify for 40 %, or 50 % as a distributor', state: 'current' },
];

export const MEMBERSHIP: PartnerMembership = {
  status: 'active',
  level: { key: 'certified', name: 'Certified integrator', discount: 40 },
  acceptedLevel: { key: 'registered', name: 'Registered integrator', discount: 30 },
  acceptedAt: '2025-12-01',
  memberSince: '2025-12-15',
  nextReviewAt: '2026-12-20',
  accountManager: { name: 'Elif Aydın', email: 'partners@example.com', phone: '+90 212 555 01 23' },
};

export const PROGRESS: PartnerProgress = {
  currentLevel: { key: 'certified', name: 'Certified integrator', discount: 40 },
  nextLevel: { key: 'distributor', name: 'Distributor', discount: 50 },
  purchases: [
    { currency: 'USD', total: 18400, threshold: 45000 },
    { currency: 'EUR', total: 9600, threshold: 41900 },
    { currency: 'TRY', label: 'TL', total: 310000, threshold: 1500000 },
  ],
  certified: { count: 2, required: 2 },
  activity: [
    { id: 'new-sales', label: 'New sales this year (not renewals alone)', met: true },
    { id: 'trained', label: 'Trained people', met: true },
    { id: 'support', label: 'First- and second-line support for customers', met: true },
  ],
};

export const QUESTIONS: ApplicationQuestion[] = [
  { id: 'company', type: 'text', label: 'Company name', required: true, maxLength: 120 },
  { id: 'website', type: 'text', label: 'Website', placeholder: 'https://' },
  {
    id: 'country',
    type: 'select',
    label: 'Country',
    required: true,
    options: [
      { value: 'TR', label: 'Türkiye' },
      { value: 'DE', label: 'Germany' },
      { value: 'NL', label: 'Netherlands' },
      { value: 'GB', label: 'United Kingdom' },
    ],
  },
  { id: 'sectors', type: 'textarea', label: 'Sectors and typical projects', hint: 'Two or three sentences are enough.', required: true, maxLength: 1000 },
  { id: 'integrators', type: 'textarea', label: 'Integrators you already serve', appliesTo: ['distributor'], required: true },
  { id: 'profile', type: 'file', label: 'Company profile (optional)', accept: '.pdf' },
  { id: 'terms', type: 'checkbox', label: 'I have read the programme terms', required: true },
];

/** A second, still open application: the company asked to move up to Distributor. */
export const APPLICATION: PartnerApplication = {
  id: 'app-2026-14',
  status: 'information_requested',
  applyingAs: 'distributor',
  companyName: COMPANY_NAME,
  submittedBy: 'Sanne de Vries',
  submittedAt: '2026-11-28',
  reviewStartedAt: '2026-12-01',
  answers: {
    company: COMPANY_NAME,
    website: 'https://northwind.example',
    country: 'NL',
    sectors: 'Cold-chain monitoring for food retail and building energy dashboards for facility managers.',
    integrators: 'Twelve integrators in the Benelux, four of them with their own installation teams.',
    terms: true,
  },
  infoRequest: {
    question: 'Which of the twelve integrators would apply under you in the first quarter?',
    askedAt: '2026-12-03',
    askedBy: 'Partner team',
  },
};

export const HISTORY: MembershipHistoryEntry[] = [
  { id: 'h1', at: '2025-11-20T09:14:00Z', kind: 'status', to: 'Submitted', by: 'Sanne de Vries' },
  { id: 'h2', at: '2025-11-24T10:02:00Z', kind: 'status', from: 'Submitted', to: 'Under review', by: 'Partner team' },
  { id: 'h3', at: '2025-12-01T15:40:00Z', kind: 'status', from: 'Under review', to: 'Accepted', by: 'Partner team', note: 'Accepted as Registered integrator, 30 %.' },
  { id: 'h4', at: '2025-12-15T08:30:00Z', kind: 'status', from: 'Agreement pending', to: 'Active', by: 'System', note: 'Partner agreement signed.' },
  { id: 'h5', at: '2026-06-01T07:00:00Z', kind: 'level', from: 'Registered integrator, 30 %', to: 'Certified integrator, 40 %', by: 'Partner team', note: 'Two certified people and $8,150 of purchases.' },
  { id: 'h6', at: '2026-11-28T13:20:00Z', kind: 'status', from: 'Active', to: 'Submitted (distributor application)', by: 'Sanne de Vries' },
  { id: 'h7', at: '2026-12-03T11:05:00Z', kind: 'status', from: 'Under review', to: 'Information requested', by: 'Partner team' },
];

export const PEOPLE: PartnerPerson[] = [
  { id: 'p1', name: 'Sanne de Vries', email: 'sanne@northwind.example', role: 'partner_admin', certifiedAt: '2026-02-11', certification: 'Platform installer' },
  { id: 'p2', name: 'Joost Bakker', email: 'joost@northwind.example', role: 'member', certifiedAt: '2026-05-28', certification: 'Platform installer' },
  { id: 'p3', name: 'Mila Jansen', email: 'mila@northwind.example', role: 'member' },
];

export const INTEGRATORS: PartnerIntegrator[] = [
  { id: 'i1', name: 'Delta Controls', country: 'Netherlands', level: { name: 'Certified integrator', discount: 40 }, status: 'active', openRegistrations: 4, passedOnDiscount: 35 },
  { id: 'i2', name: 'Polder Systems', country: 'Belgium', level: { name: 'Registered integrator', discount: 30 }, status: 'review_due', openRegistrations: 1, passedOnDiscount: 30 },
  { id: 'i3', name: 'Haven Tech', country: 'Netherlands', status: 'under_review', openRegistrations: 0 },
];

export const COMPANY: PartnerCompany = {
  name: COMPANY_NAME,
  typeLabel: 'Integrator',
  status: 'active',
  country: 'Netherlands',
  website: 'https://northwind.example',
};

export const FIGURES: PartnerYearFigures = {
  completed: { year: 6, total: 7 },
  renewals: { year: 4, ending: 2, days: 90 },
  gain: { year: [{ amount: 8240, currency: 'EUR' }], total: [{ amount: 8900, currency: 'EUR' }] },
  open: { count: 3, registered: 12 },
  level: MEMBERSHIP.level,
  memberSince: MEMBERSHIP.memberSince,
  nextReviewAt: MEMBERSHIP.nextReviewAt,
};

export const PROJECTS: PartnerProject[] = [
  { id: 'd1', customer: 'Baltic Cold Chain SIA', country: 'Latvia', statusLabel: 'Awaiting confirmation', tone: 'warning', date: '2026-12-01', registeredBy: 'Delta Controls' },
  { id: 'd2', customer: 'Ege Su Kooperatifi', country: 'Türkiye', statusLabel: 'New', tone: 'info', date: '2026-11-28' },
  { id: 'd3', customer: 'Nordwerk Dairy GmbH', country: 'Germany', statusLabel: 'Won', tone: 'success', date: '2026-10-19' },
];

export const RENEWALS: PartnerRenewal[] = [
  { id: 'r1', packageName: 'Pro package, 12 months', codeHint: '7KA1', endsAt: '2027-01-20' },
  { id: 'r2', packageName: 'Starter package, 12 months', codeHint: 'M4QX', endsAt: '2027-02-24' },
];
