'use client';
import { useId, useMemo, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { Callout } from '@/modules/ui/Callout';
import { Card } from '@/modules/ui/Card';
import { Select } from '@/modules/ui/Select';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { insightsFormat } from '../insights/format';
import { fillInsights } from '../insights/messages';
import { ACTIVITY_GROUPS, type SecurityActivity, type SecurityActivityItem } from './types';
import { DEFAULT_SECURITY_TOOLS_MESSAGES, type SecurityToolsMessages } from './toolsMessages';
import { activityGroup, filterActivity } from './tools';

type SecurityActivityViewProps = {
  /** The log the host keeps (newest lines first or in any order; the view sorts them). */
  activity: SecurityActivity;
  /** Date formats (BCP 47). Default = the browser's. */
  locale?: string;
  /** Any subset of the view's words. */
  messages?: Partial<SecurityToolsMessages>;
  className?: string;
};

type Row = SecurityActivityItem & { _id: string };

/**
 * SecurityActivityView — the activity log: who changed what that matters for security (staff sign-ins, locked
 * accounts, accounts and roles, two-step sign-in, plugins, themes, updates, key settings), newest first, filtered by
 * group and searchable by person, object or address. The lines hold IP addresses (the note says how long they are
 * kept). The host keeps the log (`SecurityActivity`); the view only reads it.
 */
export function SecurityActivityView({ activity, locale, messages, className }: SecurityActivityViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SECURITY_TOOLS_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => insightsFormat(locale), [locale]);
  const id = useId();
  const [group, setGroup] = useState('');
  const label = (key: string) => (m as Record<string, string>)[key];
  const groupLabel = (g: string) => label(`group_${g}`) ?? g;

  const rows: Row[] = useMemo(() => filterActivity(activity.items, group).map((r, i) => ({ ...r, _id: `${i}` })), [activity.items, group]);
  const present = useMemo(() => new Set(activity.items.map((r) => activityGroup(r.action))), [activity.items]);
  const groups = [...ACTIVITY_GROUPS.filter((g) => present.has(g)), ...[...present].filter((g) => !(ACTIVITY_GROUPS as readonly string[]).includes(g))];

  const columns: Column<Row>[] = [
    { key: 'at', header: m.when, sortable: true, searchable: false, sortValue: (r) => r.at, render: (r) => <span className="whitespace-nowrap tabular-nums">{fmt.dateTime(r.at)}</span> },
    { key: 'actor', header: m.who, sortable: true, render: (r) => r.actor || '—' },
    { key: 'action', header: m.action, sortable: true, render: (r) => <code className="text-xs">{r.action}</code> },
    { key: 'object', header: m.object, sortable: true, render: (r) => <span className="inline-block min-w-48 [overflow-wrap:anywhere]">{r.object}</span> },
    { key: 'detail', header: m.detail, render: (r) => <span className="text-text-secondary">{r.detail}</span> },
    { key: 'ip', header: m.address, searchValue: (r) => `${r.ip} ${r.country}`, render: (r) => (r.ip ? <code className="text-xs">{r.ip}{r.country ? ` (${r.country})` : ''}</code> : '—') },
  ];

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.activityTitle}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-bold text-text-primary">{m.activityTitle}</h2>
        <Select
          id={`${id}-group`}
          label={m.group}
          options={[{ value: '', label: m.group_all }, ...groups.map((g) => ({ value: g, label: groupLabel(g) }))]}
          value={group}
          onChange={(e) => setGroup(e.target.value)}
          className="w-56 max-w-full"
        />
      </header>
      <Callout variant="info" title={null}>{fillInsights(m.activityNote, { days: activity.keepDays })}</Callout>
      <Card title={group ? groupLabel(group) : m.group_all}>
        <DataTable
          mode="paginated"
          className="overflow-x-auto"
          caption={group ? groupLabel(group) : m.group_all}
          columns={columns}
          rows={rows}
          rowId={(r) => r._id}
          searchable
          pageSize={20}
          searchPlaceholder={m.searchPlaceholder}
          emptyMessage={m.noActivity}
        />
      </Card>
    </section>
  );
}
