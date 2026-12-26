'use client';
import { useState } from 'react';
import type { ShowcaseComponent } from '../showcase.types';
import { Button } from '@/modules/ui/Button';
import { PartnerStatusBadge } from '@/modules/domains/partner/membership/PartnerStatusBadge';
import { PartnerLevels } from '@/modules/domains/partner/levels/PartnerLevels';
import { PartnerSteps } from '@/modules/domains/partner/steps/PartnerSteps';
import { ApplicationTracker } from '@/modules/domains/partner/application/ApplicationTracker';
import { ApplicationForm, type ApplicationFormValue } from '@/modules/domains/partner/application/ApplicationForm';
import { MembershipHistory } from '@/modules/domains/partner/membership/MembershipHistory';
import { PartnerMembershipCard } from '@/modules/domains/partner/membership/PartnerMembershipCard';
import { LevelProgress } from '@/modules/domains/partner/levels/LevelProgress';
import { TeamList } from '@/modules/domains/partner/team/TeamList';
import { IntegratorList } from '@/modules/domains/partner/team/IntegratorList';
import { ApplicationReview } from '@/modules/domains/partner/application/ApplicationReview';
import { LevelReview } from '@/modules/domains/partner/levels/LevelReview';
import { PartnerCompanyHeader } from '@/modules/domains/partner/dashboard/PartnerCompanyHeader';
import { PartnerFigures } from '@/modules/domains/partner/dashboard/PartnerFigures';
import { PartnerProjectList } from '@/modules/domains/partner/dashboard/PartnerProjectList';
import { PartnerRenewalList } from '@/modules/domains/partner/dashboard/PartnerRenewalList';
import { PartnerMembershipStatusEnum } from '@/modules/domains/partner/types';
import type {
  ApplicationDecision,
  ApplicationQuestion,
  LevelReviewDecision,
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

/* ─── sample data (showcase only) ─── */

const COMPANY: PartnerCompany = {
  name: 'Northwind Automation',
  typeLabel: 'Distributor',
  status: 'active',
  country: 'Netherlands',
  website: 'https://northwind.example',
};

const FIGURES: PartnerYearFigures = {
  completed: { year: 6, total: 14 },
  renewals: { year: 9, ending: 2, days: 90 },
  gain: { year: [{ amount: 12400, currency: 'EUR' }], total: [{ amount: 31850, currency: 'EUR' }] },
  open: { count: 3, registered: 21 },
  level: { name: 'Distributor', discount: 50 },
  memberSince: '2025-12-15',
  nextReviewAt: '2026-12-20',
};

const PROJECTS: PartnerProject[] = [
  { id: 'd1', customer: 'Nordwerk Dairy GmbH', country: 'Germany', statusLabel: 'Won', tone: 'success', date: '2026-11-18' },
  { id: 'd2', customer: 'Baltic Cold Chain SIA', country: 'Latvia', statusLabel: 'New', tone: 'info', date: '2026-12-01', registeredBy: 'Delta Controls' },
];

const RENEWALS: PartnerRenewal[] = [
  { id: 'r1', packageName: 'Pro package, 12 months', codeHint: '7KA1', endsAt: '2027-01-20' },
  { id: 'r2', packageName: 'Starter package, 12 months', codeHint: 'M4QX', endsAt: '2027-02-24' },
];

const LEVELS: PartnerLevel[] = [
  {
    key: 'registered',
    name: 'Registered integrator',
    discount: 30,
    description: 'Every partner starts here.',
    requirements: ['Partner agreement signed', 'One trained person'],
    benefits: ['Free demo workspace (internal use)', 'Training and certification', 'Sales decks and use cases', 'Deal registration'],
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

const LEVELS_WITH_CHECKS: PartnerLevel[] = LEVELS.map((l) =>
  l.key === 'certified'
    ? { ...l, requirements: [{ label: 'A certified team', met: true }, { label: 'At least $7,500 · €6,900 · 250,000 TL of purchases a year', met: false }] }
    : l,
);

const STEPS_ACCEPTED: PartnerStep[] = [
  { key: 'sign', label: 'Sign', description: 'Agreement, Registered level 30 %', state: 'done' },
  { key: 'train', label: 'Train', description: 'One person; the demo workspace opens', state: 'current' },
  { key: 'register', label: 'Register', description: 'Your first deals', state: 'upcoming' },
  { key: 'grow', label: 'Grow', description: 'Certify for 40 %, or 50 % as a distributor', state: 'upcoming' },
];

const STEPS_GROWING: PartnerStep[] = STEPS_ACCEPTED.map((s) => ({
  ...s,
  state: s.key === 'grow' ? 'current' : 'done',
}));

const QUESTIONS: ApplicationQuestion[] = [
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

const ANSWERS = {
  company: 'Northwind Automation',
  website: 'https://northwind.example',
  country: 'NL',
  sectors: 'Cold-chain monitoring for food retail and building energy dashboards for facility managers.',
  integrators: 'Twelve integrators in the Benelux, four of them with their own installation teams.',
  profile: ['northwind-profile.pdf'],
  terms: true,
};

const APP_INFO: PartnerApplication = {
  id: 'app-1',
  status: 'information_requested',
  applyingAs: 'integrator',
  submittedAt: '2026-11-02',
  reviewStartedAt: '2026-11-04',
  answers: ANSWERS,
  infoRequest: { question: 'How many people would you send to the first training?', askedAt: '2026-11-05', askedBy: 'Partner team' },
};

const APP_DISTRIBUTOR: PartnerApplication = {
  id: 'app-2',
  status: 'under_review',
  applyingAs: 'distributor',
  companyName: 'Northwind Automation B.V.',
  submittedBy: 'Sanne de Vries',
  submittedAt: '2026-11-28',
  reviewStartedAt: '2026-12-01',
  answers: ANSWERS,
};

const MEMBERSHIP: PartnerMembership = {
  status: 'active',
  level: { key: 'certified', name: 'Certified integrator', discount: 40 },
  acceptedLevel: { key: 'registered', name: 'Registered integrator', discount: 30 },
  acceptedAt: '2025-12-15',
  memberSince: '2025-12-15',
  nextReviewAt: '2026-12-20',
  accountManager: { name: 'Elif Aydın', email: 'partners@example.com', phone: '+90 212 555 01 23' },
};

const MEMBERSHIP_SUSPENDED: PartnerMembership = {
  status: 'suspended',
  level: { key: 'registered', name: 'Registered integrator', discount: 30 },
  acceptedAt: '2026-03-02',
  memberSince: '2026-03-02',
  nextReviewAt: '2027-03-02',
  suspensionReason: 'No trained person after the six-month grace period.',
};

const HISTORY: MembershipHistoryEntry[] = [
  { id: 'h1', at: '2025-11-20T09:14:00Z', kind: 'status', to: 'Submitted', by: 'Sanne de Vries' },
  { id: 'h2', at: '2025-11-24T10:02:00Z', kind: 'status', from: 'Submitted', to: 'Under review', by: 'Partner team' },
  { id: 'h3', at: '2025-12-01T15:40:00Z', kind: 'status', from: 'Under review', to: 'Accepted', by: 'Partner team', note: 'Accepted as Registered integrator, 30 %.' },
  { id: 'h4', at: '2025-12-15T08:30:00Z', kind: 'status', from: 'Agreement pending', to: 'Active', by: 'System', note: 'Partner agreement signed.' },
  { id: 'h5', at: '2026-06-01T07:00:00Z', kind: 'level', from: 'Registered integrator, 30 %', to: 'Certified integrator, 40 %', by: 'Partner team', note: 'Two certified people and $8,150 of purchases.' },
];

const PROGRESS: PartnerProgress = {
  currentLevel: { key: 'registered', name: 'Registered integrator', discount: 30 },
  nextLevel: { key: 'certified', name: 'Certified integrator', discount: 40 },
  purchases: [
    { currency: 'USD', total: 5200, threshold: 7500 },
    { currency: 'EUR', total: 1800, threshold: 6900 },
    { currency: 'TRY', label: 'TL', total: 260000, threshold: 250000 },
  ],
  certified: { count: 1, required: 2 },
  activity: [
    { id: 'new-sales', label: 'New sales this year (not renewals alone)', met: true },
    { id: 'trained', label: 'Trained people', met: true },
    { id: 'support', label: 'First- and second-line support for customers', met: false, hint: 'Two tickets escalated without a first answer.' },
  ],
};

const PROGRESS_TOP: PartnerProgress = {
  currentLevel: { key: 'distributor', name: 'Distributor', discount: 50 },
  nextLevel: null,
  purchases: [{ currency: 'USD', total: 61200 }, { currency: 'EUR', total: 12400 }],
  certified: { count: 6 },
  activity: [
    { id: 'new-sales', label: 'New sales this year', met: true },
    { id: 'integrators', label: 'Active integrators', met: true },
  ],
};

const PEOPLE: PartnerPerson[] = [
  { id: 'p1', name: 'Sanne de Vries', email: 'sanne@northwind.example', role: 'partner_admin', certifiedAt: '2026-02-11', certification: 'Platform installer' },
  { id: 'p2', name: 'Joost Bakker', email: 'joost@northwind.example', role: 'member', certifiedAt: '2026-05-28', certification: 'Platform installer' },
  { id: 'p3', name: 'Mila Jansen', email: 'mila@northwind.example', role: 'member' },
];

const INTEGRATORS: PartnerIntegrator[] = [
  { id: 'i1', name: 'Delta Controls', country: 'Netherlands', level: { name: 'Certified integrator', discount: 40 }, status: 'active', openRegistrations: 4, passedOnDiscount: 35 },
  { id: 'i2', name: 'Polder Systems', country: 'Belgium', level: { name: 'Registered integrator', discount: 30 }, status: 'review_due', openRegistrations: 1, passedOnDiscount: 30 },
  { id: 'i3', name: 'Haven Tech', country: 'Netherlands', status: 'under_review', openRegistrations: 0 },
  { id: 'i4', name: 'Kanaal Integraties', country: 'Belgium', level: { name: 'Registered integrator', discount: 30 }, status: 'suspended', openRegistrations: 0, passedOnDiscount: 30 },
];

/* ─── interactive demos ─── */

function TrackerAnswerDemo() {
  const [app, setApp] = useState<PartnerApplication>(APP_INFO);
  return (
    <ApplicationTracker
      application={app}
      locale="en-US"
      onAnswer={async () => {
        await new Promise((r) => setTimeout(r, 600));
        setApp((a) => ({ ...a, status: 'under_review', infoRequest: undefined }));
      }}
      onShowHistory={() => undefined}
    />
  );
}

function FormDemo({ submitting = false }: { submitting?: boolean }) {
  const [sent, setSent] = useState<ApplicationFormValue | null>(null);
  return (
    <div className="space-y-3">
      <ApplicationForm questions={QUESTIONS} submitting={submitting} onSubmit={setSent} onSaveDraft={setSent} />
      {sent && (
        <pre className="max-h-40 overflow-auto rounded-md bg-surface-sunken p-3 text-xs text-text-primary">
          {JSON.stringify({ applyingAs: sent.applyingAs, answers: sent.answers }, null, 2)}
        </pre>
      )}
    </div>
  );
}

function ReviewDemo() {
  const [last, setLast] = useState<ApplicationDecision | null>(null);
  return (
    <div className="space-y-3">
      <ApplicationReview
        application={APP_DISTRIBUTOR}
        questions={QUESTIONS}
        levels={LEVELS}
        suggestedLevelKey="distributor"
        locale="en-US"
        onDecide={setLast}
      />
      {last && <pre className="rounded-md bg-surface-sunken p-3 text-xs text-text-primary">{JSON.stringify(last, null, 2)}</pre>}
    </div>
  );
}

function LevelReviewDemo({ suggested }: { suggested: string }) {
  const [last, setLast] = useState<LevelReviewDecision | null>(null);
  return (
    <div className="space-y-3">
      <LevelReview
        levels={LEVELS}
        locale="en-US"
        review={{
          partnerName: 'Northwind Automation',
          currentLevelKey: 'registered',
          suggestedLevelKey: suggested,
          reviewDueAt: '2026-12-15',
          purchases: [
            { currency: 'USD', total: 8150, threshold: 7500 },
            { currency: 'EUR', total: 1800, threshold: 6900 },
          ],
          certified: { count: 2, required: 2 },
          activity: PROGRESS.activity,
        }}
        onDecide={setLast}
      />
      {last && <pre className="rounded-md bg-surface-sunken p-3 text-xs text-text-primary">{JSON.stringify(last, null, 2)}</pre>}
    </div>
  );
}

/* ─── builder ─── */

const IMPORT = `import { PartnerLevels, PartnerSteps, ApplicationTracker } from '@/modules/domains/partner';`;

export function buildPartnerDomainData(): ShowcaseComponent[] {
  return [
    {
      id: 'partner-status-badge',
      title: 'PartnerStatusBadge',
      category: 'Domain',
      abbr: 'PSb',
      description: 'The application / membership status (draft … ended) as a coloured badge; labels translatable.',
      filePath: 'modules/domains/partner/membership/PartnerStatusBadge.tsx',
      sourceCode: `import { PartnerStatusBadge } from '@/modules/domains/partner';\n<PartnerStatusBadge status="information_requested" />`,
      variants: [
        {
          title: 'Every status',
          layout: 'stack',
          preview: (
            <div className="flex flex-wrap gap-2">
              {PartnerMembershipStatusEnum.options.map((s) => <PartnerStatusBadge key={s} status={s} />)}
            </div>
          ),
          code: `{PartnerMembershipStatusEnum.options.map((s) => <PartnerStatusBadge key={s} status={s} />)}`,
        },
        {
          title: 'Translated labels, small',
          layout: 'stack',
          preview: (
            <div className="flex flex-wrap gap-2">
              <PartnerStatusBadge status="active" size="sm" labels={{ active: 'Aktiv' }} />
              <PartnerStatusBadge status="review_due" size="sm" labels={{ review_due: 'Prüfung fällig' }} />
            </div>
          ),
          code: `<PartnerStatusBadge status="active" size="sm" labels={{ active: 'Aktiv' }} />`,
        },
      ],
    },
    {
      id: 'partner-levels',
      title: 'PartnerLevels',
      category: 'Domain',
      abbr: 'PLv',
      description: 'The programme levels side by side: name, discount, requirements and benefits; current level highlighted, accepted level marked.',
      filePath: 'modules/domains/partner/levels/PartnerLevels.tsx',
      sourceCode: `${IMPORT}\n<PartnerLevels levels={levels} current="certified" accepted="registered" />`,
      variants: [
        {
          title: 'The programme (public)',
          layout: 'stack',
          preview: <PartnerLevels levels={LEVELS} renderAction={(l) => <Button variant="outline" size="sm" fullWidth>{l.key === 'distributor' ? 'Apply as distributor' : 'Apply as integrator'}</Button>} />,
          code: `<PartnerLevels\n  levels={levels}\n  renderAction={(l) => <Button variant="outline" size="sm" fullWidth>Apply</Button>}\n/>`,
        },
        {
          title: 'A partner: current and accepted level, requirement checks',
          layout: 'stack',
          preview: <PartnerLevels levels={LEVELS_WITH_CHECKS} current="certified" accepted="registered" />,
          code: `<PartnerLevels levels={levels} current="certified" accepted="registered" />`,
        },
      ],
    },
    {
      id: 'partner-steps',
      title: 'PartnerSteps',
      category: 'Domain',
      abbr: 'PSt',
      description: 'The steps of becoming a partner (Sign → Train → Register → Grow), each done, current or upcoming. Built on Stepper.',
      filePath: 'modules/domains/partner/steps/PartnerSteps.tsx',
      sourceCode: `${IMPORT}\n<PartnerSteps steps={steps} />`,
      variants: [
        {
          title: 'Horizontal, just accepted',
          layout: 'stack',
          preview: <PartnerSteps steps={STEPS_ACCEPTED} />,
          code: `<PartnerSteps steps={[\n  { key: 'sign', label: 'Sign', state: 'done' },\n  { key: 'train', label: 'Train', state: 'current' },\n  { key: 'register', label: 'Register' },\n  { key: 'grow', label: 'Grow' },\n]} />`,
        },
        {
          title: 'Vertical, growing',
          layout: 'stack',
          preview: <PartnerSteps steps={STEPS_GROWING} orientation="vertical" />,
          code: `<PartnerSteps steps={steps} orientation="vertical" />`,
        },
      ],
    },
    {
      id: 'partner-application-tracker',
      title: 'ApplicationTracker',
      category: 'Domain',
      abbr: 'PAt',
      description: 'The company’s application: submitted → under review → decision with dates, a polite live headline, the team’s question with an answer box, the accepted level, the agreement to sign, or the decline reason and the apply-again date.',
      filePath: 'modules/domains/partner/application/ApplicationTracker.tsx',
      sourceCode: `${IMPORT}\n<ApplicationTracker application={application} onAnswer={sendAnswer} onShowHistory={openHistory} />`,
      variants: [
        {
          title: 'Information requested (answer it)',
          layout: 'stack',
          preview: <TrackerAnswerDemo />,
          code: `<ApplicationTracker\n  application={{ status: 'information_requested', infoRequest: { question: '…' }, … }}\n  onAnswer={async (answer) => api.answer(answer)}\n/>`,
        },
        {
          title: 'Accepted, agreement pending',
          layout: 'stack',
          preview: (
            <ApplicationTracker
              application={{ id: 'a', status: 'agreement_pending', applyingAs: 'integrator', submittedAt: '2026-11-02', reviewStartedAt: '2026-11-04', decidedAt: '2026-11-12', acceptedLevel: { name: 'Registered integrator', discount: 30 } }}
              onSignAgreement={() => undefined}
              footer={<PartnerSteps steps={STEPS_ACCEPTED.map((s, i) => ({ ...s, state: i === 0 ? 'current' : 'upcoming' }))} />}
            />
          ),
          code: `<ApplicationTracker\n  application={{ status: 'agreement_pending', acceptedLevel: { name: 'Registered integrator', discount: 30 }, … }}\n  onSignAgreement={openAgreement}\n  footer={<PartnerSteps steps={steps} />}\n/>`,
        },
        {
          title: 'Declined with a visible reason',
          layout: 'stack',
          preview: (
            <ApplicationTracker
              application={{ id: 'b', status: 'declined', applyingAs: 'distributor', submittedAt: '2026-10-01', reviewStartedAt: '2026-10-03', decidedAt: '2026-10-20', declineReason: 'The distributor volume is not reached yet. You are welcome to start as an integrator.', reapplyAfter: '2027-04-20' }}
              now="2026-12-06"
              onApplyAgain={() => undefined}
            />
          ),
          code: `<ApplicationTracker\n  application={{ status: 'declined', declineReason: '…', reapplyAfter: '2027-04-20', … }}\n  onApplyAgain={startNewApplication}\n/>`,
        },
      ],
    },
    {
      id: 'partner-application-form',
      title: 'ApplicationForm',
      category: 'Domain',
      abbr: 'PAf',
      description: 'The partner application: apply as integrator or distributor, then the programme’s questions (text, textarea, select, checkbox, file) with validation, save draft and submit.',
      filePath: 'modules/domains/partner/application/ApplicationForm.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'ApplicationForm')}\n<ApplicationForm questions={questions} onSubmit={send} onSaveDraft={saveDraft} />`,
      variants: [
        {
          title: 'Empty (press Send to see the messages)',
          layout: 'stack',
          preview: <FormDemo />,
          code: `<ApplicationForm questions={questions} onSubmit={send} onSaveDraft={saveDraft} />`,
        },
        {
          title: 'Distributor, prefilled, submitting',
          layout: 'stack',
          preview: <ApplicationForm questions={QUESTIONS} initialApplyingAs="distributor" initialAnswers={ANSWERS} submitting onSubmit={() => undefined} />,
          code: `<ApplicationForm questions={questions} initialApplyingAs="distributor" initialAnswers={draft} submitting />`,
        },
      ],
    },
    {
      id: 'partner-membership-history',
      title: 'MembershipHistory',
      category: 'Domain',
      abbr: 'PMh',
      description: 'Append-only status and level changes (from → to, who, when, note), newest first. Built on Timeline.',
      filePath: 'modules/domains/partner/membership/MembershipHistory.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'MembershipHistory')}\n<MembershipHistory entries={history} />`,
      variants: [
        {
          title: 'From application to a level up',
          layout: 'stack',
          preview: <MembershipHistory entries={HISTORY} locale="en-US" timeZone="UTC" />,
          code: `<MembershipHistory entries={history} locale="en-US" />`,
        },
        {
          title: 'Grouped by day, empty state',
          layout: 'stack',
          preview: (
            <div className="space-y-6">
              <MembershipHistory entries={HISTORY.slice(3)} groupByDay locale="en-US" timeZone="UTC" />
              <MembershipHistory entries={[]} />
            </div>
          ),
          code: `<MembershipHistory entries={history} groupByDay />\n<MembershipHistory entries={[]} />`,
        },
      ],
    },
    {
      id: 'partner-membership-card',
      title: 'PartnerMembershipCard',
      category: 'Domain',
      abbr: 'PMc',
      description: 'Level and discount, status, accepted-at level and date, member since, next review (countdown when near) and the account manager.',
      filePath: 'modules/domains/partner/membership/PartnerMembershipCard.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'PartnerMembershipCard')}\n<PartnerMembershipCard membership={membership} />`,
      variants: [
        {
          title: 'Active, review near',
          layout: 'stack',
          preview: <PartnerMembershipCard membership={MEMBERSHIP} locale="en-US" now="2026-12-06T09:00:00Z" />,
          code: `<PartnerMembershipCard membership={membership} now={serverNow} />`,
        },
        {
          title: 'Suspended (discount paused)',
          layout: 'stack',
          preview: <PartnerMembershipCard membership={MEMBERSHIP_SUSPENDED} locale="en-US" />,
          code: `<PartnerMembershipCard membership={{ status: 'suspended', suspensionReason: '…', … }} />`,
        },
      ],
    },
    {
      id: 'partner-level-progress',
      title: 'LevelProgress',
      category: 'Domain',
      abbr: 'PLp',
      description: 'Progress to the next level: purchases per currency against the threshold, certified people against the requirement, the activity checks; a top-level state.',
      filePath: 'modules/domains/partner/levels/LevelProgress.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'LevelProgress')}\n<LevelProgress progress={progress} />`,
      variants: [
        {
          title: 'Towards Certified integrator',
          layout: 'stack',
          preview: <LevelProgress progress={PROGRESS} locale="en-US" />,
          code: `<LevelProgress progress={{ currentLevel, nextLevel, purchases: [{ currency: 'USD', total: 5200, threshold: 7500 }, …], certified: { count: 1, required: 2 }, activity }} />`,
        },
        {
          title: 'Top level reached',
          layout: 'stack',
          preview: <LevelProgress progress={PROGRESS_TOP} locale="en-US" />,
          code: `<LevelProgress progress={{ currentLevel: distributor, nextLevel: null, purchases, certified: { count: 6 } }} />`,
        },
      ],
    },
    {
      id: 'partner-team-list',
      title: 'TeamList',
      category: 'Domain',
      abbr: 'PTl',
      description: 'The company’s people: name, e-mail, portal role (partner admin / member) and certification, with add / remove requests.',
      filePath: 'modules/domains/partner/team/TeamList.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'TeamList')}\n<TeamList people={people} onRequestAdd={add} onRequestRemove={remove} />`,
      variants: [
        {
          title: 'Partner admin (with requests)',
          layout: 'stack',
          preview: <TeamList people={PEOPLE} locale="en-US" currentPersonId="p1" onRequestAdd={() => undefined} onRequestRemove={() => undefined} />,
          code: `<TeamList people={people} currentPersonId={me.id} onRequestAdd={requestAdd} onRequestRemove={requestRemove} />`,
        },
        {
          title: 'Member (read only)',
          layout: 'stack',
          preview: <TeamList people={PEOPLE} locale="en-US" />,
          code: `<TeamList people={people} />`,
        },
      ],
    },
    {
      id: 'partner-integrator-list',
      title: 'IntegratorList',
      category: 'Domain',
      abbr: 'PIl',
      description: 'A distributor’s integrators: level, status, open registrations, the discount passed on, and an invite.',
      filePath: 'modules/domains/partner/team/IntegratorList.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'IntegratorList')}\n<IntegratorList integrators={integrators} onInvite={invite} />`,
      variants: [
        {
          title: 'With invite and passed-on discount',
          layout: 'stack',
          preview: <IntegratorList integrators={INTEGRATORS} showPassedOn onInvite={() => undefined} onOpen={() => undefined} />,
          code: `<IntegratorList integrators={integrators} showPassedOn onInvite={invite} onOpen={openIntegrator} />`,
        },
        {
          title: 'Empty',
          layout: 'stack',
          preview: <IntegratorList integrators={[]} onInvite={() => undefined} />,
          code: `<IntegratorList integrators={[]} onInvite={invite} />`,
        },
      ],
    },
    {
      id: 'partner-application-review',
      title: 'ApplicationReview',
      category: 'Domain',
      abbr: 'PAr',
      description: 'Admin: the application’s answers and the decision: accept at a level, decline with a reason (shown or not) and an apply-again date, or ask for information.',
      filePath: 'modules/domains/partner/application/ApplicationReview.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'ApplicationReview')}\n<ApplicationReview application={application} questions={questions} levels={levels} onDecide={decide} />`,
      variants: [
        {
          title: 'Distributor applicant (try each decision)',
          layout: 'stack',
          preview: <ReviewDemo />,
          code: `<ApplicationReview application={application} questions={questions} levels={levels} suggestedLevelKey="distributor" onDecide={decide} />`,
        },
        {
          title: 'Read only',
          layout: 'stack',
          preview: <ApplicationReview application={{ ...APP_DISTRIBUTOR, status: 'accepted', applyingAs: 'integrator' }} questions={QUESTIONS} levels={LEVELS} readOnly locale="en-US" />,
          code: `<ApplicationReview application={application} questions={questions} levels={levels} readOnly />`,
        },
      ],
    },
    {
      id: 'partner-level-review',
      title: 'LevelReview',
      category: 'Domain',
      abbr: 'PLr',
      description: 'Admin: a partner’s twelve-month figures, current and suggested level, and the decision (keep, up, down) with a note.',
      filePath: 'modules/domains/partner/levels/LevelReview.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'LevelReview')}\n<LevelReview review={review} levels={levels} onDecide={decide} />`,
      variants: [
        {
          title: 'Suggested up',
          layout: 'stack',
          preview: <LevelReviewDemo suggested="certified" />,
          code: `<LevelReview review={{ currentLevelKey: 'registered', suggestedLevelKey: 'certified', purchases, certified, activity }} levels={levels} onDecide={decide} />`,
        },
        {
          title: 'Keep (no suggestion)',
          layout: 'stack',
          preview: <LevelReviewDemo suggested="registered" />,
          code: `<LevelReview review={{ currentLevelKey: 'registered', suggestedLevelKey: 'registered', … }} levels={levels} onDecide={decide} />`,
        },
      ],
    },
    {
      id: 'partner-company-header',
      title: 'PartnerCompanyHeader',
      category: 'Domain',
      abbr: 'PCh',
      description: 'Who the partner is: logo or initial, type, status, country and website. The partner admin adds, changes or removes the logo (JPEG, PNG, WebP).',
      filePath: 'modules/domains/partner/dashboard/PartnerCompanyHeader.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'PartnerCompanyHeader')}\n<PartnerCompanyHeader company={company} onLogoSave={save} onLogoRemove={remove} />`,
      variants: [
        {
          title: 'Partner admin (can add a logo)',
          layout: 'stack',
          preview: <PartnerCompanyHeader company={COMPANY} onLogoSave={() => undefined} onLogoRemove={() => undefined} />,
          code: `<PartnerCompanyHeader company={company} onLogoSave={saveLogo} onLogoRemove={removeLogo} />`,
        },
        {
          title: 'On the account overview (read only, with an action)',
          layout: 'stack',
          preview: <PartnerCompanyHeader company={COMPANY} action={<Button variant="outline" size="sm">Partner portal</Button>} />,
          code: `<PartnerCompanyHeader company={company} action={<Button variant="outline" size="sm">Partner portal</Button>} />`,
        },
      ],
    },
    {
      id: 'partner-figures',
      title: 'PartnerFigures',
      category: 'Domain',
      abbr: 'PFg',
      description: 'The partner’s year as tiles: completed projects, renewals, estimated gain per currency, open projects, discount and partner since. A figure that is left out has no tile.',
      filePath: 'modules/domains/partner/dashboard/PartnerFigures.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'PartnerFigures')}\n<PartnerFigures figures={figures} />`,
      variants: [
        {
          title: 'Distributor',
          layout: 'stack',
          preview: <PartnerFigures figures={FIGURES} />,
          code: `<PartnerFigures figures={{ completed, renewals, gain, open, level, memberSince, nextReviewAt }} />`,
        },
        {
          title: 'Integrator (no codes of its own)',
          layout: 'stack',
          preview: <PartnerFigures figures={{ completed: { year: 1, total: 1 }, open: { count: 2, registered: 3 }, level: { name: 'Registered integrator', discount: 30 } }} />,
          code: `<PartnerFigures figures={{ completed, open, level }} />`,
        },
      ],
    },
    {
      id: 'partner-project-list',
      title: 'PartnerProjectList',
      category: 'Domain',
      abbr: 'PPj',
      description: 'The latest deal registrations with country, status and date; names the integrator that registered one.',
      filePath: 'modules/domains/partner/dashboard/PartnerProjectList.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'PartnerProjectList')}\n<PartnerProjectList projects={projects} onRegister={register} />`,
      variants: [
        {
          title: 'With projects',
          layout: 'stack',
          preview: <PartnerProjectList projects={PROJECTS} onRegister={() => undefined} />,
          code: `<PartnerProjectList projects={projects} onRegister={openForm} />`,
        },
        {
          title: 'Empty',
          layout: 'stack',
          preview: <PartnerProjectList projects={[]} onRegister={() => undefined} />,
          code: `<PartnerProjectList projects={[]} onRegister={openForm} />`,
        },
      ],
    },
    {
      id: 'partner-renewal-list',
      title: 'PartnerRenewalList',
      category: 'Domain',
      abbr: 'PRn',
      description: 'Customer packages that end soon, the first to end first; shows only the end of a code.',
      filePath: 'modules/domains/partner/dashboard/PartnerRenewalList.tsx',
      sourceCode: `${IMPORT.replace('PartnerLevels, PartnerSteps, ApplicationTracker', 'PartnerRenewalList')}\n<PartnerRenewalList renewals={renewals} days={90} />`,
      variants: [
        {
          title: 'Two ending',
          layout: 'stack',
          preview: <PartnerRenewalList renewals={RENEWALS} />,
          code: `<PartnerRenewalList renewals={renewals} days={90} />`,
        },
        {
          title: 'None',
          layout: 'stack',
          preview: <PartnerRenewalList renewals={[]} />,
          code: `<PartnerRenewalList renewals={[]} days={90} />`,
        },
      ],
    },
  ];
}
