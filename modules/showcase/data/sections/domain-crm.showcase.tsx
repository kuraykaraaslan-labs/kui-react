'use client';
import { useState } from 'react';
import type { ShowcaseComponent } from '../showcase.types';
import { Button } from '@/modules/ui/Button';
import { RecordHeader } from '@/modules/domains/crm/record/RecordHeader';
import { ActivityTimeline } from '@/modules/domains/crm/activity/ActivityTimeline';
import { ActivityComposer, type ActivityComposerValue } from '@/modules/domains/crm/activity/ActivityComposer';
import { TaskList } from '@/modules/domains/crm/activity/TaskList';
import { DueCalendar } from '@/modules/domains/crm/activity/DueCalendar';
import { PipelineBoard } from '@/modules/domains/crm/pipeline/PipelineBoard';
import { DealCard } from '@/modules/domains/crm/pipeline/DealCard';
import { LeadCard } from '@/modules/domains/crm/lead/LeadCard';
import { MergeDialog, type MergeDialogResult } from '@/modules/domains/crm/merge/MergeDialog';
import { SegmentBuilder } from '@/modules/domains/crm/segment/SegmentBuilder';
import { ConsentList } from '@/modules/domains/crm/consent/ConsentList';
import { CaseThread } from '@/modules/domains/crm/case/CaseThread';
import { CaseChecklist } from '@/modules/domains/crm/case/CaseChecklist';
import { CaseRateCard } from '@/modules/domains/crm/case/CaseRateCard';
import { CrmDashboard } from '@/modules/domains/crm/dashboard/CrmDashboard';
import { PartnerCustomerList } from '@/modules/domains/crm/partner/PartnerCustomerList';
import type {
  CrmActivity,
  CrmCase,
  CrmCaseItem,
  CrmCaseMessage,
  CrmConsentRow,
  CrmDeal,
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

/* ─── sample data (showcase only; every company and person is invented) ─── */

const NOW = '2026-12-18T10:00:00Z';
const TZ = 'UTC';
const SELIN: CrmOwner = { id: 'u1', name: 'Selin Aydın' };
const EMRE: CrmOwner = { id: 'u2', name: 'Emre Yıldız' };

const COMPANY: CrmRecord = {
  id: 'co1',
  kind: 'company',
  name: 'Lindenhof Cold Chain B.V.',
  subtitle: 'Food logistics · Rotterdam, Netherlands',
  types: ['customer'],
  owner: SELIN,
  tags: [{ id: 'gw', label: 'Gateways', tone: 'info' }, { id: 'terms', label: 'Net 30', tone: 'success' }],
  facts: [
    { id: 'country', label: 'Country', value: 'Netherlands' },
    { id: 'web', label: 'Website', value: 'lindenhof.example', href: '#' },
    { id: 'ltv', label: 'Lifetime value', value: '€48,200' },
    { id: 'orders', label: 'Orders', value: '7' },
  ],
};

const PERSON_REMOVED: CrmRecord = {
  id: 'p1',
  kind: 'person',
  name: 'Burak Öztürk',
  subtitle: 'Technical manager · Ege Su Hizmetleri',
  owner: EMRE,
  addedByPartner: 'Nordwind Distribution',
  removedByPartner: { partnerName: 'Nordwind Distribution', removedAt: '2026-12-10' },
};

const ACTIVITIES: CrmActivity[] = [
  { id: 'a1', kind: 'form', at: '2026-12-15T09:12:00Z', title: 'Contact form: cold room monitoring', source: 'Forms' },
  { id: 'a2', kind: 'call', at: '2026-12-16T13:00:00Z', title: 'Discovery call', actor: 'Selin Aydın', outcome: 'reached', body: 'Wants a pilot with four rooms first.' },
  { id: 'a3', kind: 'order', at: '2026-12-17T10:40:00Z', title: 'Order #5521 paid (€4,860)', source: 'Shop', href: '#' },
  { id: 'a4', kind: 'email', at: '2026-12-17T15:05:00Z', title: 'Quote Q-1042 sent', actor: 'Selin Aydın' },
  { id: 'a5', kind: 'note', at: '2026-12-18T08:30:00Z', title: 'Note', actor: 'Selin Aydın', body: 'Purchasing decides in January.' },
];

const TASKS: CrmTask[] = [
  { id: 't1', subject: 'Call back about pricing', kind: 'call', dueAt: '2026-12-17T14:00:00Z', owner: SELIN, priority: 'high', related: { label: 'Lindenhof Cold Chain B.V.' } },
  { id: 't2', subject: 'Send revised quote', kind: 'email', dueAt: '2026-12-18T15:00:00Z', owner: SELIN, related: { label: '40 gateways for cold rooms' } },
  { id: 't3', subject: 'Site visit at the bottling line', kind: 'meeting', dueAt: '2026-12-21T07:00:00Z', owner: EMRE },
  { id: 't4', subject: 'Book the training session', kind: 'task', dueAt: '2026-12-15T09:00:00Z', doneAt: '2026-12-15T08:40:00Z', owner: EMRE },
];

const STAGES: CrmStage[] = [
  { id: 'qualified', name: 'Qualified', probability: 25, rottingDays: 10 },
  { id: 'proposal', name: 'Proposal', probability: 60, rottingDays: 14 },
  { id: 'negotiation', name: 'Negotiation', probability: 80 },
  { id: 'won', name: 'Won', probability: 100, kind: 'won' },
  { id: 'lost', name: 'Lost', probability: 0, kind: 'lost' },
];

const DEALS: CrmDeal[] = [
  { id: 'd1', title: '40 gateways for cold rooms', stageId: 'proposal', value: { amount: 18400, currency: 'EUR' }, company: 'Lindenhof Cold Chain B.V.', owner: SELIN, expectedClose: '2027-01-15', idleDays: 3, nextStep: 'Call about the quote' },
  { id: 'd2', title: 'Energy dashboards, 3 sites', stageId: 'qualified', value: { amount: 6400, currency: 'EUR' }, company: 'Polder Facilities', owner: SELIN, idleDays: 12 },
  { id: 'd3', title: 'Water meter readers, pilot', stageId: 'qualified', value: { amount: 92000, currency: 'TRY' }, company: 'Ege Su Hizmetleri', owner: EMRE, partner: 'Nordwind Distribution' },
  { id: 'd4', title: 'Modbus gateways, bottling line', stageId: 'negotiation', value: { amount: 11200, currency: 'USD' }, company: 'Tekirova Ambalaj', owner: EMRE, expectedClose: '2026-12-30' },
  { id: 'd5', title: 'Fleet trackers, 120 vans', stageId: 'won', value: { amount: 21600, currency: 'EUR' }, company: 'Rijnmond Couriers', owner: SELIN },
];

const LEAD_HOT: CrmLead = {
  id: 'l1', name: 'Defne Arslan', company: 'Tekirova Ambalaj', source: 'AI chat', status: 'new', score: 88, hot: true,
  createdAt: '2026-12-18T07:30:00Z', slaDueAt: '2026-12-18T11:30:00Z', products: ['Modbus gateway'], country: 'TR',
};
const LEAD_LATE: CrmLead = {
  id: 'l2', name: 'Pieter de Wit', company: 'Polder Facilities', source: 'Contact form', status: 'new', score: 41, owner: SELIN,
  createdAt: '2026-12-17T06:00:00Z', slaDueAt: '2026-12-17T10:00:00Z', campaign: 'energy-q4', value: { amount: 6400, currency: 'EUR' },
};

const MERGE_FIELDS: CrmMergeField[] = [
  { key: 'name', label: 'Name', left: 'Jonas Vermeer', right: 'J. Vermeer' },
  { key: 'email', label: 'E-mail', left: 'jonas@lindenhof.example', right: 'jonas@lindenhof.example' },
  { key: 'mobile', label: 'Mobile', left: null, right: '+31 6 0000 0000' },
  { key: 'title', label: 'Job title', left: 'Operations manager', right: 'Head of operations' },
];

const SEGMENT_FIELDS: CrmSegmentField[] = [
  { key: 'country', label: 'Country', type: 'choice', options: [{ value: 'NL', label: 'Netherlands' }, { value: 'TR', label: 'Türkiye' }, { value: 'DE', label: 'Germany' }] },
  { key: 'bought', label: 'Bought from catalogue', type: 'text' },
  { key: 'orders', label: 'Orders', type: 'number' },
  { key: 'warrantyEnds', label: 'Warranty ends', type: 'date' },
  { key: 'emailMarketing', label: 'E-mail marketing consent', type: 'boolean' },
];

const SEGMENT: CrmSegment = {
  join: 'and',
  groups: [
    { id: 'g1', join: 'and', conditions: [
      { id: 'c1', field: 'bought', operator: 'contains', value: 'gateway' },
      { id: 'c2', field: 'warrantyEnds', operator: 'before', value: '2027-02-16' },
    ] },
    { id: 'g2', join: 'or', conditions: [
      { id: 'c3', field: 'country', operator: 'is', value: 'NL' },
      { id: 'c4', field: 'country', operator: 'is', value: 'DE' },
    ] },
  ],
};

const CONSENT: CrmConsentRow[] = [
  { id: 'r1', channel: 'email', purpose: 'service', granted: true, source: 'checkout', at: '2026-12-03T10:38:00Z', text: 'Send me order and delivery updates.', by: '/checkout' },
  { id: 'r2', channel: 'email', purpose: 'marketing', granted: true, source: 'platform', at: '2026-12-17T16:00:00Z', text: 'Newsletter double opt-in, text v3.', by: 'Mailing platform', iysReady: true },
  { id: 'r3', channel: 'sms', purpose: 'marketing', granted: false, source: 'staff', at: '2026-12-10T11:00:00Z', text: 'Said no on the phone.', by: 'Selin Aydın' },
  { id: 'r4', channel: 'whatsapp', purpose: 'service', granted: true, source: 'staff', at: '2026-12-11T09:20:00Z', text: 'Asked for order updates in the chat.', by: 'Selin Aydın' },
];

const CASE: CrmCase = {
  id: 'k1', number: 'CASE-2041', subject: 'Gateway does not come online after install', status: 'open', priority: 'high', category: 'Warranty',
  customer: 'Lindenhof Cold Chain B.V.', order: { label: 'Order #5521', href: '#' }, serial: { label: 'SN GW4-00A1-77F2', href: '#' },
  slaDueAt: '2026-12-18T13:00:00Z',
};
const THREAD: CrmCaseMessage[] = [
  { id: 'm1', author: 'Jonas Vermeer', from: 'customer', at: '2026-12-16T07:55:00Z', body: 'One gateway stays on an orange LED and never shows up in the portal.' },
  { id: 'm2', author: 'Selin Aydın', from: 'staff', at: '2026-12-16T08:40:00Z', body: 'Could you send a photo of the label and tell us which SIM card is inside?' },
  { id: 'm3', author: 'Emre Yıldız', from: 'staff', at: '2026-12-17T12:30:00Z', internal: true, body: 'Firmware 2.4 has the APN issue on this batch.' },
];

const PARTNER_CUSTOMERS: PartnerCustomer[] = [
  { id: 'c1', name: 'Ege Su Hizmetleri', kind: 'company', contact: 'Burak Öztürk', country: 'Türkiye', stage: 'customer', addedAt: '2026-06-02', openDeals: 2, protectedUntil: '2027-03-01' },
  { id: 'c2', name: 'Anadolu Soğuk Zincir', kind: 'company', contact: 'Elif Kılıç', country: 'Türkiye', stage: 'prospect', addedAt: '2026-11-20', openDeals: 1, protectedUntil: '2027-02-18' },
  { id: 'c3', name: 'Kemal Aksoy', kind: 'person', country: 'Türkiye', stage: 'customer', addedAt: '2026-04-15' },
  { id: 'c4', name: 'Brunnwald Kältetechnik GmbH', kind: 'company', contact: 'Lena Hoffmann', country: 'Germany', stage: 'customer', addedAt: '2026-08-30', openDeals: 1 },
];

/* ─── interactive demos ─── */

function Result({ value }: { value: unknown }) {
  if (value === null || value === undefined) return null;
  return <pre className="max-h-40 overflow-auto rounded-md bg-surface-sunken p-3 text-xs text-text-primary">{JSON.stringify(value, null, 2)}</pre>;
}

function ComposerDemo({ smsBlocked = false }: { smsBlocked?: boolean }) {
  const [last, setLast] = useState<ActivityComposerValue | null>(null);
  return (
    <div className="space-y-3">
      <ActivityComposer
        onSubmit={setLast}
        emailTo="jonas@lindenhof.example"
        smsTo="+31 6 0000 0000"
        defaultMode={smsBlocked ? 'sms' : undefined}
        disabledModes={smsBlocked ? { sms: 'This person has said no to service SMS.' } : undefined}
        templates={[{ id: 'f', label: 'Quote follow-up', subject: 'Your quote Q-1042', body: 'Hello Jonas,\n\nDid you have a chance to look at the quote?' }]}
      />
      <Result value={last} />
    </div>
  );
}

function TaskDemo({ hideOwner = false }: { hideOwner?: boolean }) {
  const [tasks, setTasks] = useState(TASKS);
  return (
    <TaskList
      tasks={tasks}
      now={NOW}
      timeZone={TZ}
      hideOwner={hideOwner}
      title={hideOwner ? 'My day' : undefined}
      onToggleDone={(t, done) => setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, doneAt: done ? NOW : undefined } : x)))}
      onDelete={(t) => setTasks((all) => all.filter((x) => x.id !== t.id))}
    />
  );
}

function BoardDemo({ hideFilters = false }: { hideFilters?: boolean }) {
  const [deals, setDeals] = useState(DEALS);
  return (
    <PipelineBoard
      stages={STAGES}
      deals={deals}
      hideFilters={hideFilters}
      onDealMove={(deal, to) => setDeals((all) => all.map((d) => (d.id === deal.id ? { ...d, stageId: to, idleDays: 0 } : d)))}
    />
  );
}

/** The deals of the full board: what each is worth to look at next. */
const BOARD_DEALS: CrmDeal[] = DEALS.map((d) => ({
  ...d,
  ...({
    d1: { priority: 3, quote: { number: 'Q-2026-0010', version: 1, status: 'sent' }, nextActivity: { kind: 'call', subject: 'Follow up on the quote', dueAt: '2026-12-21' } },
    d2: { priority: 2, nextActivity: { kind: 'call', subject: 'Call back about the scope', dueAt: '2026-12-16' } },
    d3: { priority: 1, nextActivity: { kind: 'meeting', subject: 'Demo with the team', dueAt: '2026-12-18T13:00:00Z' } },
    d4: { quote: { number: 'Q-2026-0011', version: 2, status: 'accepted' }, nextActivity: { kind: 'task', subject: 'Send the contract', dueAt: '2026-12-18' } },
  } satisfies Record<string, Partial<CrmDeal>> as Record<string, Partial<CrmDeal>>)[d.id],
}));

function FullBoardDemo() {
  const [stages, setStages] = useState(STAGES);
  const [deals, setDeals] = useState(BOARD_DEALS);
  return (
    <PipelineBoard
      variant="board"
      height={560}
      searchable
      stages={stages}
      deals={deals}
      now={NOW}
      timeZone={TZ}
      onDealMove={(deal, to) => setDeals((all) => all.map((d) => (d.id === deal.id ? { ...d, stageId: to, idleDays: 0 } : d)))}
      onDealPriorityChange={(deal, priority) => setDeals((all) => all.map((d) => (d.id === deal.id ? { ...d, priority } : d)))}
      onDealAdd={(stage, v) => {
        if (!v.title) throw new Error('Give the deal a title.');
        setDeals((all) => [{ id: `n${all.length}`, title: v.title, stageId: stage.id, value: { amount: Number(v.value) || 0, currency: 'EUR' }, company: v.company, person: v.person }, ...all]);
      }}
      onStageAdd={(name) => {
        if (!name) throw new Error('Give the stage a name.');
        setStages((all) => [...all.slice(0, -2), { id: `s${all.length}`, name, probability: 50 }, ...all.slice(-2)]);
      }}
      onStageRename={(stage, name) => {
        if (!name) throw new Error('Give the stage a name.');
        setStages((all) => all.map((s) => (s.id === stage.id ? { ...s, name } : s)));
      }}
      onStageReorder={(ids) => setStages((all) => ids.map((id) => all.find((s) => s.id === id)!))}
      onStageRemove={(stage) => {
        if (deals.some((d) => d.stageId === stage.id)) throw new Error(`Move the deals out of ${stage.name} first.`);
        setStages((all) => all.filter((s) => s.id !== stage.id));
      }}
    />
  );
}

function BoardCardDemo() {
  const [deal, setDeal] = useState<CrmDeal>({ ...BOARD_DEALS[1], quote: { number: 'Q-2026-0007', version: 1, status: 'draft' } });
  return (
    <div className="max-w-xs rounded-lg border border-s-[3px] border-border border-s-warning bg-surface-base p-3">
      <DealCard deal={deal} stage={STAGES[0]} variant="board" now={NOW} timeZone={TZ} onPriorityChange={(_, priority) => setDeal((d) => ({ ...d, priority }))} />
    </div>
  );
}

function MergeDemo({ survivor = 'left' }: { survivor?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<MergeDialogResult | null>(null);
  return (
    <div className="space-y-3">
      <Button variant="outline" onClick={() => setOpen(true)}>Merge duplicates</Button>
      <MergeDialog
        open={open}
        kindLabel="people"
        left={{ id: 'p201', name: 'Jonas Vermeer (contact form)' }}
        right={{ id: 'p318', name: 'J. Vermeer (shop order)' }}
        fields={MERGE_FIELDS}
        references={['1 deal', '3 orders', '18 timeline events']}
        defaultSurvivor={survivor}
        onMerge={(r) => { setLast(r); setOpen(false); }}
        onCancel={() => setOpen(false)}
      />
      <Result value={last} />
    </div>
  );
}

function SegmentDemo({ empty = false }: { empty?: boolean }) {
  const [saved, setSaved] = useState<CrmSegment | null>(null);
  return (
    <div className="space-y-3">
      <SegmentBuilder
        fields={SEGMENT_FIELDS}
        value={empty ? undefined : SEGMENT}
        onSave={setSaved}
        onCount={() => new Promise((r) => setTimeout(() => r(42), 400))}
      />
      <Result value={saved} />
    </div>
  );
}

function ConsentDemo() {
  const [rows, setRows] = useState(CONSENT);
  return (
    <ConsentList
      rows={rows}
      showIys
      timeZone={TZ}
      onRecord={(e) => setRows((all) => [...all, { id: `r${all.length + 1}`, channel: e.channel, purpose: e.purpose, granted: e.granted, source: 'staff', at: NOW, text: e.note, by: 'Selin Aydın' }])}
      onExport={() => undefined}
    />
  );
}

function CaseDemo() {
  const [thread, setThread] = useState(THREAD);
  const [info, setInfo] = useState(CASE);
  return (
    <CaseThread
      caseInfo={info}
      thread={thread}
      now={NOW}
      timeZone={TZ}
      cannedReplies={[{ id: 'fw', label: 'Firmware update', body: 'Please update the gateway to firmware 2.5 and restart it.' }]}
      onSend={({ body, internal }) => setThread((all) => [...all, { id: `m${all.length + 1}`, author: 'Selin Aydın', from: 'staff', at: NOW, body, internal }])}
      onStatusChange={(status) => setInfo((c) => ({ ...c, status }))}
    />
  );
}

const CODE_CASE_ITEMS: CrmCaseItem[] = [
  { id: 'customer', label: 'Customer', state: 'done', hint: 'Ege Su Hizmetleri' },
  { id: 'location', label: 'Location', state: 'done', hint: 'İzmir, Türkiye' },
  { id: 'system', label: 'System photos', state: 'done', countLabel: '4 photos' },
  { id: 'devices', label: 'Device photos', state: 'missing', hint: 'Label and serial number readable', action: { label: 'Add' } },
  { id: 'invoice', label: 'Invoice', state: 'missing', action: { label: 'Add' } },
  { id: 'serials', label: 'Serial numbers', state: 'optional', action: { label: 'Add' } },
];

function CaseChecklistDemo() {
  const [items, setItems] = useState(CODE_CASE_ITEMS);
  return (
    <div className="max-w-xl">
      <CaseChecklist
        items={items}
        onItemAction={(item) => setItems((all) => all.map((i) => (i.id === item.id ? { ...i, state: 'done' as const, countLabel: '1 file', action: { label: 'Replace' } } : i)))}
      />
    </div>
  );
}

const IMPORT = `import { RecordHeader, ActivityTimeline, PipelineBoard } from '@/modules/domains/crm';`;
const imp = (names: string) => IMPORT.replace('RecordHeader, ActivityTimeline, PipelineBoard', names);

export function buildCrmDomainData(): ShowcaseComponent[] {
  return [
    {
      id: 'crm-record-header',
      title: 'RecordHeader',
      category: 'Domain',
      abbr: 'CRh',
      description: 'Top of a person or company record: photo or logo, name, company types, owner, tags, key facts, header actions, and for staff the "removed by <partner>" mark.',
      filePath: 'modules/domains/crm/record/RecordHeader.tsx',
      sourceCode: `${imp('RecordHeader')}\n<RecordHeader record={company} actions={<Button>Edit</Button>} />`,
      variants: [
        {
          title: 'Company with facts and actions',
          layout: 'stack',
          preview: <RecordHeader record={COMPANY} actions={<><Button size="sm" variant="outline">Edit</Button><Button size="sm">New deal</Button></>} />,
          code: `<RecordHeader record={company} actions={<><Button>Edit</Button><Button>New deal</Button></>} />`,
        },
        {
          title: 'Person removed by a partner (staff view)',
          layout: 'stack',
          preview: <RecordHeader record={PERSON_REMOVED} headingLevel={2} onOwnerClick={() => undefined} />,
          code: `<RecordHeader record={{ …person, removedByPartner: { partnerName: 'Nordwind Distribution', removedAt: '2026-12-10' } }} onOwnerClick={changeOwner} />`,
        },
      ],
    },
    {
      id: 'crm-activity-timeline',
      title: 'ActivityTimeline',
      category: 'Domain',
      abbr: 'CAt',
      description: 'One timeline per customer on the ui Timeline: activities and events other plugins write, filtered by kind with toggle buttons.',
      filePath: 'modules/domains/crm/activity/ActivityTimeline.tsx',
      sourceCode: `${imp('ActivityTimeline')}\n<ActivityTimeline activities={activities} />`,
      variants: [
        {
          title: 'With the kind filter',
          layout: 'stack',
          preview: <ActivityTimeline activities={ACTIVITIES} timeZone={TZ} />,
          code: `<ActivityTimeline activities={activities} timeZone={viewerZone} />`,
        },
        {
          title: 'Calls only, load older',
          layout: 'stack',
          preview: <ActivityTimeline activities={ACTIVITIES} defaultSelectedKinds={['call']} hasMore onLoadMore={() => undefined} timeZone={TZ} />,
          code: `<ActivityTimeline activities={activities} defaultSelectedKinds={['call']} hasMore onLoadMore={loadOlder} />`,
        },
      ],
    },
    {
      id: 'crm-activity-composer',
      title: 'ActivityComposer',
      category: 'Domain',
      abbr: 'CAc',
      description: 'Note, task, call log, e-mail or SMS from a record: the kind is a segmented control (no tab row) and nothing is saved before the action button.',
      filePath: 'modules/domains/crm/activity/ActivityComposer.tsx',
      sourceCode: `${imp('ActivityComposer')}\n<ActivityComposer onSubmit={save} emailTo={person.email} templates={templates} />`,
      variants: [
        {
          title: 'All five kinds, with e-mail templates',
          layout: 'stack',
          preview: <ComposerDemo />,
          code: `<ActivityComposer onSubmit={save} emailTo={person.email} smsTo={person.mobile} templates={templates} />`,
        },
        {
          title: 'SMS refused by the consent ledger',
          layout: 'stack',
          preview: <ComposerDemo smsBlocked />,
          code: `<ActivityComposer onSubmit={save} disabledModes={{ sms: 'This person has said no to service SMS.' }} />`,
        },
      ],
    },
    {
      id: 'crm-task-list',
      title: 'TaskList',
      category: 'Domain',
      abbr: 'CTl',
      description: 'Tasks, calls, meetings and e-mails to do in a DataTable: due state against the server clock, done tick, filters, delete through the ConfirmDialog.',
      filePath: 'modules/domains/crm/activity/TaskList.tsx',
      sourceCode: `${imp('TaskList')}\n<TaskList tasks={tasks} now={serverNow} onToggleDone={toggle} onDelete={remove} />`,
      variants: [
        { title: 'Team tasks', layout: 'stack', preview: <TaskDemo />, code: `<TaskList tasks={tasks} now={serverNow} onToggleDone={toggle} onDelete={remove} />` },
        { title: 'My day (no owner column)', layout: 'stack', preview: <TaskDemo hideOwner />, code: `<TaskList tasks={myTasks} now={serverNow} hideOwner title="My day" onToggleDone={toggle} />` },
      ],
    },
    {
      id: 'crm-due-calendar',
      title: 'DueCalendar',
      category: 'Domain',
      abbr: 'CDu',
      description: 'Due dates per person or for the team on the app Calendar, coloured by state with a legend; drag to reschedule when the host allows it.',
      filePath: 'modules/domains/crm/activity/DueCalendar.tsx',
      sourceCode: `${imp('DueCalendar')}\n<DueCalendar tasks={tasks} now={serverNow} people={team} onReschedule={move} />`,
      variants: [
        {
          title: 'Team month, drag to reschedule',
          layout: 'stack',
          preview: <DueCalendar tasks={TASKS} now={NOW} timeZone={TZ} people={[SELIN, EMRE]} defaultDate={new Date(NOW)} onReschedule={() => undefined} />,
          code: `<DueCalendar tasks={tasks} now={serverNow} people={team} onReschedule={move} />`,
        },
        {
          title: 'Agenda, read only',
          layout: 'stack',
          preview: <DueCalendar tasks={TASKS} now={NOW} timeZone={TZ} defaultView="agenda" defaultDate={new Date(NOW)} hideTitle />,
          code: `<DueCalendar tasks={tasks} now={serverNow} defaultView="agenda" />`,
        },
      ],
    },
    {
      id: 'crm-pipeline-board',
      title: 'PipelineBoard',
      category: 'Domain',
      abbr: 'CPb',
      description: 'Deals in stages on the KanbanBoard: drag or Alt + Left / Right, totals and weighted totals per currency, a lost move asks for the reason. `variant="board"` is the full pipeline screen: stages that scroll under their headers, a bar of next activities that filters its stage, folding, search, and (each with its callback) quick add, priority stars and stage editing.',
      filePath: 'modules/domains/crm/pipeline/PipelineBoard.tsx',
      sourceCode: `${imp('PipelineBoard')}\n<PipelineBoard stages={stages} deals={deals} onDealMove={move} />`,
      variants: [
        { title: 'With owner and idle filters', layout: 'stack', preview: <BoardDemo />, code: `<PipelineBoard stages={stages} deals={deals} onDealMove={move} onDealOpen={open} />` },
        { title: 'Board only', layout: 'stack', preview: <BoardDemo hideFilters />, code: `<PipelineBoard stages={stages} deals={deals} hideFilters onDealMove={move} />` },
        {
          title: 'Full board: next activities, folding, quick add, stage editing',
          layout: 'stack',
          preview: <FullBoardDemo />,
          code: `<PipelineBoard
  variant="board"
  height="calc(100dvh - 12rem)"      // stages scroll on their own under their headers
  searchable
  stages={stages}
  deals={deals}                       // priority, quote, nextActivity: { kind, subject, dueAt }
  now={serverNow}                     // overdue / today of the next activities
  foldedStageIds={folded}             // optional: without it the board keeps it, lost starts folded
  onFoldedStagesChange={remember}
  onDealMove={move}
  onDealPriorityChange={(deal, priority) => api.setPriority(deal.id, priority)}
  onDealAdd={async (stage, values) => { await api.addDeal(stage.id, values); }}  // a rejection's message shows in the form
  onStageAdd={(name) => api.addStage(name)}
  onStageRename={(stage, name) => api.renameStage(stage.id, name)}
  onStageReorder={(ids) => api.orderStages(ids)}
  onStageRemove={(stage) => api.removeStage(stage.id)}   // a rejection's message shows over the board
/>`,
        },
      ],
    },
    {
      id: 'crm-deal-card',
      title: 'DealCard',
      category: 'Domain',
      abbr: 'CDc',
      description: 'One deal: company, value, expected close, owner, next step, quote, next activity with its state, priority stars, partner of a registered deal, tags and the idle mark.',
      filePath: 'modules/domains/crm/pipeline/DealCard.tsx',
      sourceCode: `${imp('DealCard')}\n<DealCard deal={deal} stage={stage} />`,
      variants: [
        {
          title: 'Open deal with next step',
          layout: 'side',
          preview: <div className="max-w-xs rounded-md border border-border bg-surface-base p-3"><DealCard deal={DEALS[0]} stage={STAGES[1]} showProbability onOpen={() => undefined} /></div>,
          code: `<DealCard deal={deal} stage={stage} showProbability onOpen={open} />`,
        },
        {
          title: 'Idle too long, partner deal',
          layout: 'side',
          preview: <div className="max-w-xs rounded-md border border-border bg-surface-base p-3"><DealCard deal={{ ...DEALS[2], idleDays: 11 }} stage={STAGES[0]} /></div>,
          code: `<DealCard deal={{ …deal, partner: 'Nordwind Distribution', idleDays: 11 }} stage={{ rottingDays: 10, … }} />`,
        },
        {
          title: 'Board card: quote, next activity, priority stars',
          layout: 'side',
          preview: <BoardCardDemo />,
          code: `<DealCard
  variant="board"
  deal={{ …deal, priority: 2, quote: { number: 'Q-2026-0007', version: 1, status: 'draft' }, nextActivity: { kind: 'call', subject: 'Call back', dueAt: '2026-12-16' } }}
  stage={stage}
  now={serverNow}
  onPriorityChange={(deal, priority) => save(deal.id, priority)}   // the chosen star again gives 0
/>`,
        },
      ],
    },
    {
      id: 'crm-lead-card',
      title: 'LeadCard',
      category: 'Domain',
      abbr: 'CLc',
      description: 'One inbound request: source and campaign, status, score and hot mark, owner, value and products, and the first-response SLA.',
      filePath: 'modules/domains/crm/lead/LeadCard.tsx',
      sourceCode: `${imp('LeadCard')}\n<LeadCard lead={lead} now={serverNow} actions={…} />`,
      variants: [
        {
          title: 'Hot, unassigned, SLA running',
          layout: 'side',
          preview: <div className="max-w-sm"><LeadCard lead={LEAD_HOT} now={NOW} timeZone={TZ} actions={<><Button size="xs" variant="outline">Convert</Button><Button size="xs" variant="ghost">Disqualify</Button></>} /></div>,
          code: `<LeadCard lead={lead} now={serverNow} actions={<><Button>Convert</Button><Button>Disqualify</Button></>} />`,
        },
        {
          title: 'Response overdue',
          layout: 'side',
          preview: <div className="max-w-sm"><LeadCard lead={LEAD_LATE} now={NOW} timeZone={TZ} /></div>,
          code: `<LeadCard lead={{ …lead, slaDueAt: '2026-12-17T10:00:00Z' }} now={serverNow} />`,
        },
      ],
    },
    {
      id: 'crm-merge-dialog',
      title: 'MergeDialog',
      category: 'Domain',
      abbr: 'CMd',
      description: 'Two duplicates side by side: one choice per differing field, the record that stays, a live preview, and an acknowledged irreversible confirm.',
      filePath: 'modules/domains/crm/merge/MergeDialog.tsx',
      sourceCode: `${imp('MergeDialog')}\n<MergeDialog open={open} kindLabel="people" left={a} right={b} fields={fields} onMerge={merge} onCancel={close} />`,
      variants: [
        { title: 'Keep the left record', layout: 'stack', preview: <MergeDemo />, code: `<MergeDialog open left={a} right={b} fields={fields} references={moves} onMerge={merge} onCancel={close} />` },
        { title: 'Keep the right record', layout: 'stack', preview: <MergeDemo survivor="right" />, code: `<MergeDialog open defaultSurvivor="right" left={a} right={b} fields={fields} onMerge={merge} onCancel={close} />` },
      ],
    },
    {
      id: 'crm-segment-builder',
      title: 'SegmentBuilder',
      category: 'Domain',
      abbr: 'CSb',
      description: 'Condition rows in groups joined with And / Or, the segment in words, Count people, and Save only (no autosave).',
      filePath: 'modules/domains/crm/segment/SegmentBuilder.tsx',
      sourceCode: `${imp('SegmentBuilder')}\n<SegmentBuilder fields={fields} value={segment} onSave={save} onCount={count} />`,
      variants: [
        { title: 'Two groups', layout: 'stack', preview: <SegmentDemo />, code: `<SegmentBuilder fields={fields} value={segment} onSave={save} onCount={count} />` },
        { title: 'New segment', layout: 'stack', preview: <SegmentDemo empty />, code: `<SegmentBuilder fields={fields} onSave={save} />` },
      ],
    },
    {
      id: 'crm-consent-list',
      title: 'ConsentList',
      category: 'Domain',
      abbr: 'CCl',
      description: 'Consent per channel (e-mail, SMS, call, WhatsApp) and purpose from the append-only ledger, the ledger in a DataTable, and staff entries through the ConfirmDialog.',
      filePath: 'modules/domains/crm/consent/ConsentList.tsx',
      sourceCode: `${imp('ConsentList')}\n<ConsentList rows={ledger} onRecord={record} onExport={exportProof} />`,
      variants: [
        { title: 'Staff view with İYS', layout: 'stack', preview: <ConsentDemo />, code: `<ConsentList rows={ledger} showIys onRecord={record} onExport={exportProof} />` },
        { title: 'Read only, nothing recorded', layout: 'stack', preview: <ConsentList rows={[]} channels={['email', 'sms']} />, code: `<ConsentList rows={[]} channels={['email', 'sms']} />` },
      ],
    },
    {
      id: 'crm-case-thread',
      title: 'CaseThread',
      category: 'Domain',
      abbr: 'CCt',
      description: 'A service case on ChatThread: status, priority, order and serial, SLA, internal notes, canned replies, reply / note switch, status on Apply.',
      filePath: 'modules/domains/crm/case/CaseThread.tsx',
      sourceCode: `${imp('CaseThread')}\n<CaseThread caseInfo={caseInfo} thread={messages} onSend={send} onStatusChange={setStatus} />`,
      variants: [
        { title: 'Staff, with composer', layout: 'stack', preview: <CaseDemo />, code: `<CaseThread caseInfo={caseInfo} thread={messages} cannedReplies={canned} now={serverNow} onSend={send} onStatusChange={setStatus} />` },
        { title: 'Read only, resolved', layout: 'stack', preview: <CaseThread caseInfo={{ ...CASE, status: 'resolved' }} thread={THREAD} timeZone={TZ} />, code: `<CaseThread caseInfo={{ …caseInfo, status: 'resolved' }} thread={messages} />` },
      ],
    },
    {
      id: 'crm-case-checklist',
      title: 'CaseChecklist',
      category: 'Domain',
      abbr: 'CCk',
      description: 'What a case holds and misses: done / missing / optional rows with counts, hints and an Add action, a completeness bar, and "Case complete" or "Case open, Missing: …".',
      filePath: 'modules/domains/crm/case/CaseChecklist.tsx',
      sourceCode: `${imp('CaseChecklist')}\n<CaseChecklist items={items} onItemAction={add} />`,
      variants: [
        { title: 'Case open (Add marks an item done)', layout: 'stack', preview: <CaseChecklistDemo />, code: `<CaseChecklist items={items} onItemAction={add} />` },
        {
          title: 'Case complete',
          layout: 'stack',
          preview: (
            <div className="max-w-xl">
              <CaseChecklist items={CODE_CASE_ITEMS.map((i) => (i.state === 'missing' ? { ...i, state: 'done' as const, action: undefined } : { ...i, action: undefined }))} />
            </div>
          ),
          code: `<CaseChecklist items={items} />`,
        },
      ],
    },
    {
      id: 'crm-case-rate-card',
      title: 'CaseRateCard',
      category: 'Domain',
      abbr: 'CCr',
      description: 'One partner’s codes and cases on StatCard tiles: bought, used, used with a case, cases complete, the case rate with a meter ("—" when nothing is used) and the open flags.',
      filePath: 'modules/domains/crm/case/CaseRateCard.tsx',
      sourceCode: `${imp('CaseRateCard')}\n<CaseRateCard partner="Nordwind Distribution" figures={figures} flagsHref={flags} casesHref={cases} />`,
      variants: [
        {
          title: 'Figures, rate and open flags',
          layout: 'stack',
          preview: (
            <CaseRateCard
              partner="Nordwind Distribution"
              period="Last 12 months"
              figures={{ bought: 48, used: 31, withCase: 24, complete: 15, cases: 19, openFlags: 2 }}
              flagsHref="#"
              casesHref="#"
            />
          ),
          code: `<CaseRateCard partner="Nordwind Distribution" period="Last 12 months" figures={{ bought: 48, used: 31, withCase: 24, complete: 15, cases: 19, openFlags: 2 }} flagsHref={flags} casesHref={cases} />`,
        },
        {
          title: 'No code used yet',
          layout: 'stack',
          preview: <CaseRateCard figures={{ bought: 10, used: 0, withCase: 0, complete: 0, openFlags: 0 }} />,
          code: `<CaseRateCard figures={{ bought: 10, used: 0, withCase: 0, complete: 0, openFlags: 0 }} />`,
        },
      ],
    },
    {
      id: 'crm-dashboard',
      title: 'CrmDashboard',
      category: 'Domain',
      abbr: 'CDb',
      description: 'Report cards: KPI row on StatCard with arrowed deltas, ranked BarList cards (funnel, stages, sources) and the lead-response SLA meter.',
      filePath: 'modules/domains/crm/dashboard/CrmDashboard.tsx',
      sourceCode: `${imp('CrmDashboard')}\n<CrmDashboard kpis={kpis} cards={cards} sla={{ met: 172, total: 191 }} />`,
      variants: [
        {
          title: 'KPIs, funnel and SLA',
          layout: 'stack',
          preview: (
            <CrmDashboard
              kpis={[
                { id: 'p', label: 'Open pipeline (EUR)', value: '€412K', delta: { value: '+8 %', direction: 'up', good: true, period: 'vs last month' } },
                { id: 'w', label: 'Win rate', value: '31 %', delta: { value: '−2 pts', direction: 'down', good: false, period: 'vs last quarter' } },
                { id: 'c', label: 'Sales cycle', value: '34 days', delta: { value: '0', direction: 'flat' } },
                { id: 'n', label: 'New leads', value: '128' },
              ]}
              cards={[{ id: 'funnel', title: 'Lead funnel', sort: 'none', rows: [
                { id: 'l', label: 'Leads', value: 412 }, { id: 'q', label: 'Qualified', value: 168, meta: '41 %' },
                { id: 'd', label: 'Became deals', value: 96, meta: '23 %' }, { id: 'w', label: 'Won', value: 31, meta: '8 %' },
              ] }]}
              sla={{ met: 172, total: 191 }}
            />
          ),
          code: `<CrmDashboard kpis={kpis} cards={[funnel]} sla={{ met: 172, total: 191 }} />`,
        },
        {
          title: 'Revenue by source, SLA far below target',
          layout: 'stack',
          preview: (
            <CrmDashboard
              hideTitle
              cards={[{ id: 's', title: 'Revenue by first-touch source', currency: 'EUR', showPercent: true, rows: [
                { id: 'f', label: 'Contact form', value: 96400 }, { id: 'c', label: 'AI chat', value: 41200 },
                { id: 'q', label: 'Quote request', value: 128900 }, { id: 'p', label: 'Partner deal registration', value: 63800 },
              ] }]}
              sla={{ met: 31, total: 50 }}
            />
          ),
          code: `<CrmDashboard cards={[{ title: 'Revenue by first-touch source', currency: 'EUR', showPercent: true, rows }]} sla={{ met: 31, total: 50 }} />`,
        },
      ],
    },
    {
      id: 'crm-partner-customer-list',
      title: 'PartnerCustomerList',
      category: 'Domain',
      abbr: 'CPc',
      description: 'The partner portal’s "My customers": partner-scoped rows in a DataTable, no staff fields; removing hides the record for the partner only.',
      filePath: 'modules/domains/crm/partner/PartnerCustomerList.tsx',
      sourceCode: `${imp('PartnerCustomerList')}\n<PartnerCustomerList customers={mine} now={serverNow} onAdd={add} onRemove={hide} />`,
      variants: [
        {
          title: 'With add and remove',
          layout: 'stack',
          preview: <PartnerCustomerList customers={PARTNER_CUSTOMERS} now={NOW} onAdd={() => undefined} onOpen={() => undefined} onRemove={() => undefined} />,
          code: `<PartnerCustomerList customers={mine} now={serverNow} onAdd={add} onOpen={open} onRemove={hide} />`,
        },
        {
          title: 'Empty',
          layout: 'stack',
          preview: <PartnerCustomerList customers={[]} onAdd={() => undefined} />,
          code: `<PartnerCustomerList customers={[]} onAdd={add} />`,
        },
      ],
    },
  ];
}
