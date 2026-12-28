'use client';
// Showcase entries for the platform's alarm views (NB docs/concepts/alarm 03): one list, one alarm page and one bell for every source of alarms, run
// here on an in-memory adapter with two sources (IoT devices and a factory's work centres). All times are offsets from a fixed instant, so
// screenshots do not drift.

import { useState } from 'react';
import { faGears } from '@fortawesome/free-solid-svg-icons';
import type { ShowcaseComponent } from '../showcase.types';
import { AlarmAdapterProvider } from '@/modules/domains/common/alarm/AlarmAdapterProvider';
import { AlarmListView } from '@/modules/domains/common/alarm/AlarmListView';
import { AlarmDetailView } from '@/modules/domains/common/alarm/AlarmDetailView';
import { AlarmBellMenu, useAlarmBellSource } from '@/modules/domains/common/alarm/AlarmBellMenu';
import { NotificationMenu } from '@/modules/domains/common/notification/NotificationMenu';
import type { AlarmApi, AlarmListQuery, AlarmSourceOption } from '@/modules/domains/common/alarm/adapter';
import type { Alarm, AlarmEvent, AlarmSeverity } from '@/modules/domains/common/alarm/types';
import { compareSeverity } from '@/modules/domains/common/alarm/alarm-severity';

const NOW = new Date('2026-12-28T09:00:00Z').getTime();
const min = (n: number) => new Date(NOW - n * 60_000);

const SOURCES: AlarmSourceOption[] = [
  { sourceType: 'iot.device', label: 'Device' },
  { sourceType: 'mes.work_centre', label: 'Work centre' },
];

const device = (id: string, name: string, site: string) => ({ sourceType: 'iot.device', sourceId: id, sourceName: name, sourceHref: `#device-${id}`, sourceContext: site, runbook: null });
const centre = (id: string, name: string) => ({ sourceType: 'mes.work_centre', sourceId: id, sourceName: name, sourceHref: `#work-centre-${id}`, sourceContext: 'Plant Izmir' });

function seed(): Alarm[] {
  const a = (alarmId: string, severity: AlarmSeverity, title: string, at: number, src: Partial<Alarm>, more: Partial<Alarm> = {}): Alarm => ({
    alarmId, type: title.toLowerCase().replace(/[^a-z]+/g, '_'), severity, status: 'OPEN', title, openedAt: min(at), occurrences: 1, flapping: false,
    sourceType: '', sourceId: null, sourceName: null, ...src, ...more,
  });
  return [
    a('al-1', 'CRITICAL', 'Cold room above 8 °C', 4, device('d-12', 'Cold room 2', 'Warehouse'), {
      occurrences: 3,
      runbook: 'Check the door seal and the compressor. Move the stock to cold room 1 if it stays above 8 °C for 15 minutes.',
      facts: [{ id: 'raisedBy', label: 'Raised by', value: 'Profile rule Too warm (default flow, alarm evaluation)', href: '#rule' }, { id: 'topic', label: 'Topic', value: 'v1/devices/me/telemetry', code: true }],
    }),
    a('al-2', 'MAJOR', 'Line 2 stopped', 11, centre('wc-2', 'Filling line 2'), {
      facts: [{ id: 'shift', label: 'Shift', value: 'Night (22:00–06:00)' }, { id: 'order', label: 'Work order', value: 'WO-2611', href: '#order' }, { id: 'stop', label: 'Stop code', value: 'E-17 jam at capper', code: true }],
    }),
    a('al-3', 'MINOR', 'Battery low', 38, device('d-31', 'Door sensor B4', 'Warehouse'), { status: 'ACKNOWLEDGED', acknowledgedAt: min(20), assigneeUserId: 'u-1', assigneeName: 'Deniz Kaya' }),
    a('al-4', 'WARNING', 'Changeover running long', 52, centre('wc-5', 'Packing cell 5'), { assigneeUserId: 'u-me', assigneeName: 'You', assignedToMe: true }),
    a('al-5', 'INFO', 'Gateway firmware update available', 95, device('d-2', 'Gateway hall A', 'Plant Izmir')),
    a('al-6', 'MAJOR', 'Scrap rate above 4 %', 140, centre('wc-2', 'Filling line 2'), { status: 'ACKNOWLEDGED', acknowledgedAt: min(100) }),
  ];
}

const time = (v: Date | string) => new Date(v).getTime();
const wait = () => new Promise((r) => setTimeout(r, 250));

/** An in-memory alarm adapter over two sources: what a host's API answers, filtered, sorted and paged here. */
function demoAlarmApi(fail: boolean): AlarmApi {
  let alarms = seed();
  const events = new Map<string, AlarmEvent[]>();
  const eventsOf = (a: Alarm): AlarmEvent[] => events.get(a.alarmId) ?? [{ eventId: `${a.alarmId}-o`, kind: 'opened', by: 'The platform', at: a.openedAt }];
  const add = (id: string, e: Omit<AlarmEvent, 'eventId' | 'at'>) => {
    const a = alarms.find((x) => x.alarmId === id)!;
    events.set(id, [...eventsOf(a), { ...e, eventId: `${id}-${Date.now()}-${Math.random()}`, at: new Date() }]);
  };
  const match = (a: Alarm, q: AlarmListQuery) => {
    const status = q.status ?? 'active';
    if (status === 'active' ? a.status === 'RESOLVED' : status !== 'any' && a.status !== status) return false;
    if (q.severity?.length && !q.severity.includes(a.severity)) return false;
    if (q.sourceType && a.sourceType !== q.sourceType) return false;
    if (q.sourceId && a.sourceId !== q.sourceId) return false;
    if (q.assignee === 'me' && !a.assignedToMe) return false;
    if (q.assignee === 'none' && a.assigneeUserId) return false;
    const s = (q.search ?? '').trim().toLowerCase();
    return !s || `${a.title} ${a.sourceName ?? ''}`.toLowerCase().includes(s);
  };
  const act = (ids: string[], to: 'ACKNOWLEDGED' | 'RESOLVED', note?: string) => ids.map((alarmId) => {
    const a = alarms.find((x) => x.alarmId === alarmId);
    if (!a || a.status === 'RESOLVED' || (to === 'ACKNOWLEDGED' && a.status !== 'OPEN')) return { alarmId, ok: false, reason: a ? 'not_active' : 'not_found' };
    alarms = alarms.map((x) => (x.alarmId === alarmId ? { ...x, status: to, ...(to === 'ACKNOWLEDGED' ? { acknowledgedAt: new Date() } : { resolvedAt: new Date() }) } : x));
    add(alarmId, { kind: to === 'ACKNOWLEDGED' ? 'acknowledged' : 'resolved', by: 'You', note, ...(to === 'RESOLVED' ? { reason: 'manual' } : {}) });
    return { alarmId, ok: true };
  });
  const give = (ids: string[], userId: string | 'me' | null) => ids.map((alarmId) => {
    const name = userId === null ? null : userId === 'me' || userId === 'u-me' ? 'You' : 'Deniz Kaya';
    alarms = alarms.map((x) => (x.alarmId === alarmId ? { ...x, assigneeUserId: userId === null ? null : userId === 'me' ? 'u-me' : userId, assigneeName: name, assignedToMe: name === 'You' } : x));
    add(alarmId, userId === null ? { kind: 'unassigned', by: 'You' } : { kind: 'assigned', by: 'You', assignee: { userId, name } });
    return { alarmId, ok: true };
  });
  return {
    async list(q) {
      await wait();
      if (fail) throw new Error('The alarms could not be read: the server did not answer.');
      const rows = alarms.filter((a) => match(a, q));
      const dir = q.sort?.dir === 'asc' ? 1 : -1;
      const key = q.sort?.key ?? 'opened';
      rows.sort((a, b) => dir * (key === 'severity' ? -compareSeverity(a.severity, b.severity)
        : key === 'title' ? a.title.localeCompare(b.title)
          : key === 'status' ? a.status.localeCompare(b.status) : time(a.openedAt) - time(b.openedAt)));
      return { items: rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize), total: rows.length };
    },
    async get(id) {
      await wait();
      const a = alarms.find((x) => x.alarmId === id);
      if (!a || fail) throw new Error('This alarm could not be read.');
      return a;
    },
    async events(id) { await wait(); const a = alarms.find((x) => x.alarmId === id); return a ? eventsOf(a) : []; },
    async acknowledge(ids, note) { await wait(); return act(ids, 'ACKNOWLEDGED', note); },
    async clear(ids, note) { await wait(); return act(ids, 'RESOLVED', note); },
    async comment(id, text) { await wait(); add(id, { kind: 'note', by: 'You', note: text }); },
    async counts(scope) {
      await wait();
      const open = alarms.filter((a) => a.status !== 'RESOLVED' && (!scope || (a.sourceType === scope.sourceType && a.sourceId === scope.sourceId)));
      const bySeverity = { CRITICAL: 0, MAJOR: 0, MINOR: 0, WARNING: 0, INFO: 0 };
      for (const a of open) bySeverity[a.severity] += 1;
      return { open: open.filter((a) => a.status === 'OPEN').length, acknowledged: open.filter((a) => a.status === 'ACKNOWLEDGED').length, bySeverity, assignedToMe: open.filter((a) => a.assignedToMe).length };
    },
    async assign(id, userId) { await wait(); give([id], userId); },
    async assignMany(ids, userId) { await wait(); return give(ids, userId); },
    async assignable(_id, search) {
      await wait();
      return [{ userId: 'u-me', name: 'You' }, { userId: 'u-1', name: 'Deniz Kaya' }].filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    },
    async sources() { await wait(); return SOURCES; },
  };
}

function Fixture({ fail = false, children }: { fail?: boolean; children: React.ReactNode }) {
  const [api] = useState(() => demoAlarmApi(fail));
  return (
    <AlarmAdapterProvider api={api} capabilities={{ canRead: true, canAcknowledge: true, canClear: true, canComment: true }} locale="en-GB">
      {children}
    </AlarmAdapterProvider>
  );
}

const href = (id: string) => `#alarm-${id}`;
const bellHrefs = { alarms: '#alarms', alarm: href };

/** A host's notification bell with the alarms of every source as items of its one list. */
function OneList() {
  const alarms = useAlarmBellSource({ hrefs: bellHrefs });
  return (
    <div className="flex justify-end">
      <NotificationMenu
        items={[{ id: 'n1', title: 'Shift report ready', at: new Date(NOW - 5 * 60_000), read: false, variant: 'info' }]}
        sources={alarms ? [alarms] : []}
        now={NOW}
        locale="en-GB"
      />
    </div>
  );
}

export function buildCommonAlarmEntries(): ShowcaseComponent[] {
  return [
    {
      id: 'common-alarm-list-view',
      title: 'AlarmListView (all sources)',
      category: 'Domain',
      abbr: 'Aq',
      description: 'Every alarm the viewer may see, whatever raised it (the platform\'s `alarm` module): the source of each alarm named and linked, with its kind when there are several and a Source filter; count chips, the status choice, severity and assignee filters, search, the columns the host sorts by, server paging, bulk acknowledge / assign / clear sharing one note, "Acknowledge all", live arrivals on the adapter\'s live topic or a 30 s re-read without one. With `scope` it is one item\'s alarms. The IoT kit\'s AlarmListView is this view over the IoT adapter.',
      filePath: 'modules/domains/common/alarm/AlarmListView.tsx',
      sourceCode: `<AlarmAdapterProvider api={alarmApi} capabilities={caps} notify={toast}>
  <AlarmListView hrefs={{ alarm: (id) => \`/alarms/\${id}\` }} onQueryChange={toUrl} />
</AlarmAdapterProvider>`,
      variants: [
        { title: 'Two sources', layout: 'stack', preview: <Fixture><AlarmListView hrefs={{ alarm: href }} now={NOW} /></Fixture>, code: '<AlarmListView hrefs={{ alarm }} />' },
        {
          title: 'One work centre\'s alarms',
          layout: 'stack',
          preview: <Fixture><AlarmListView hrefs={{ alarm: href }} scope={{ sourceType: 'mes.work_centre', sourceId: 'wc-2' }} embedded now={NOW} /></Fixture>,
          code: `<AlarmListView hrefs={{ alarm }} scope={{ sourceType: 'mes.work_centre', sourceId: workCentreId }} embedded />`,
        },
        { title: 'Failing adapter', layout: 'stack', preview: <Fixture fail><AlarmListView hrefs={{ alarm: href }} embedded now={NOW} /></Fixture>, code: '<AlarmListView hrefs={{ alarm }} embedded />' },
      ],
    },
    {
      id: 'common-alarm-detail-view',
      title: 'AlarmDetailView (all sources)',
      category: 'Domain',
      abbr: 'Az',
      description: 'One alarm, whatever raised it: the header with acknowledge and clear (optimistic, rolled back with a toast on refusal), its assignee, the timeline with a note box, and a Related panel with what it is about and the source\'s own facts (linked where they name a page, identifiers as code). A runbook drawer shows when the source keeps runbooks. The IoT kit\'s AlarmDetailView is this view over the IoT adapter.',
      filePath: 'modules/domains/common/alarm/AlarmDetailView.tsx',
      sourceCode: `<AlarmAdapterProvider api={alarmApi} capabilities={caps}>
  <AlarmDetailView alarmId={id} onNavigate={router.push} sourceIcon={faGears} />
</AlarmAdapterProvider>`,
      variants: [
        { title: 'A work centre\'s alarm', layout: 'stack', preview: <Fixture><AlarmDetailView alarmId="al-2" sourceIcon={faGears} now={NOW} /></Fixture>, code: '<AlarmDetailView alarmId="al-2" sourceIcon={faGears} />' },
        { title: 'A device\'s alarm, with its runbook', layout: 'stack', preview: <Fixture><AlarmDetailView alarmId="al-1" now={NOW} /></Fixture>, code: '<AlarmDetailView alarmId="al-1" />' },
        { title: 'Not readable', layout: 'stack', preview: <Fixture fail><AlarmDetailView alarmId="al-1" /></Fixture>, code: '<AlarmDetailView alarmId="missing" />' },
      ],
    },
    {
      id: 'common-alarm-bell-menu',
      title: 'AlarmBellMenu (all sources)',
      category: 'Domain',
      abbr: 'Bq',
      description: 'The platform\'s alarm bell over every alarm the viewer may see: the count of OPEN alarms (its dot in the colour of the worst one), the latest alarms with their source and where it sits, inline Acknowledge, Acknowledge all (behind a confirmation with an optional note) and View all. Counts and list follow the adapter\'s live topic without asking the host again, or re-read every 60 s without one; nothing shows for a viewer without `canRead`. In a host that already has a bell, useAlarmBellSource puts the alarms into its NotificationMenu\'s one list. The IoT kit\'s AlarmBellMenu is this bell over the IoT adapter.',
      filePath: 'modules/domains/common/alarm/AlarmBellMenu.tsx',
      sourceCode: `<AlarmAdapterProvider api={alarmApi} capabilities={{ canRead, canAcknowledge }}>
  <AlarmBellMenu hrefs={{ alarms: '/alarms', alarm: (id) => \`/alarms/\${id}\` }} onNavigate={router.push} />
</AlarmAdapterProvider>`,
      variants: [
        { title: 'Two sources', layout: 'side', preview: <Fixture><div className="flex justify-end"><AlarmBellMenu hrefs={bellHrefs} now={NOW} /></div></Fixture>, code: '<AlarmBellMenu hrefs={hrefs} />' },
        { title: 'One bell, one list: the alarms are items of the notification menu', layout: 'side', preview: <Fixture><OneList /></Fixture>, code: 'const alarms = useAlarmBellSource({ hrefs, onNavigate: router.push });\n<NotificationMenu items={notifications} sources={alarms ? [alarms] : []} />' },
      ],
    },
  ];
}
