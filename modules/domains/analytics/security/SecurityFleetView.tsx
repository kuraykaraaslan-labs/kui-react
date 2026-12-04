'use client';
import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleExclamation, faCircleMinus, faTriangleExclamation, faPlugCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Card } from '@/modules/ui/Card';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { insightsFormat } from '../insights/format';
import { fillInsights } from '../insights/messages';
import { SCAN_KINDS, type SecurityFleet, type SecurityFleetSite } from './types';
import { DEFAULT_SECURITY_TOOLS_MESSAGES, type SecurityToolsMessages } from './toolsMessages';
import { fleetCounts, fleetState, sortFleet, type FleetState } from './tools';

type SecurityFleetViewProps = {
  /** One line per site, as the hub collected them. */
  fleet: SecurityFleet;
  /** Date and number formats (BCP 47). Default = the browser's. */
  locale?: string;
  /** Any subset of the view's words. */
  messages?: Partial<SecurityToolsMessages>;
  className?: string;
};

const STATE: Record<FleetState, { variant: 'success' | 'error' | 'warning' | 'neutral'; icon: typeof faCircleCheck }> = {
  ok: { variant: 'success', icon: faCircleCheck },
  off: { variant: 'neutral', icon: faCircleMinus },
  warning: { variant: 'warning', icon: faTriangleExclamation },
  critical: { variant: 'error', icon: faCircleExclamation },
  unreachable: { variant: 'error', icon: faPlugCircleXmark },
};
const ORDER: FleetState[] = ['unreachable', 'critical', 'warning', 'off', 'ok'];

type Row = SecurityFleetSite & { _id: string; _state: FleetState };

/**
 * SecurityFleetView — every site one person looks after on one screen: its state in words and an icon (not
 * answering, integrity alert, needs a look, server not reporting, no alerts), open alerts, the last 7 days' refusals,
 * failed sign-ins, bans and blocked requests, each scan's findings and the plugin version; the sites that need
 * attention come first. A summary counts the sites per state. Each line opens that site's own security screens.
 */
export function SecurityFleetView({ fleet, locale, messages, className }: SecurityFleetViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SECURITY_TOOLS_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => insightsFormat(locale), [locale]);
  const word = (key: string) => (m as Record<string, string>)[key] ?? key;
  const rows: Row[] = sortFleet(fleet.sites).map((s, i) => ({ ...s, _id: `${i}`, _state: fleetState(s) }));
  const counts = fleetCounts(fleet.sites);
  const num = (r: Row, v: number) => (r.reachable ? <span className="tabular-nums">{fmt.int(v)}</span> : '—');

  const columns: Column<Row>[] = [
    {
      key: 'name', header: m.site, sortable: true, searchValue: (r) => `${r.name} ${r.url}`,
      render: (r) => (
        <div className="flex min-w-40 flex-col">
          {r.adminUrl ? (
            <a href={r.adminUrl} className="font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">{r.name}</a>
          ) : <span className="font-medium text-text-primary">{r.name}</span>}
          <span className="text-xs text-text-secondary">{r.url.replace(/^https?:\/\//, '')}</span>
        </div>
      ),
    },
    {
      key: '_state', header: m.state, sortable: true, sortValue: (r) => String(ORDER.indexOf(r._state)), searchValue: (r) => word(`state_${r._state}`),
      render: (r) => (
        <div className="flex flex-col gap-1">
          <Badge variant={STATE[r._state].variant} className="self-start whitespace-nowrap">
            <FontAwesomeIcon icon={STATE[r._state].icon} className="mr-1" aria-hidden="true" />
            {word(`state_${r._state}`)}
          </Badge>
          {!r.reachable && r.error && <span className="text-xs text-text-secondary">{r.error}</span>}
        </div>
      ),
    },
    { key: 'alerts', header: m.alertsOpen, sortable: true, searchable: false, sortValue: (r) => String(r.integrityOpen + r.healthOpen).padStart(6, '0'), render: (r) => num(r, r.integrityOpen + r.healthOpen) },
    { key: 'refusals', header: `${m.weekRefusals} (7d)`, sortable: true, searchable: false, sortValue: (r) => String(r.week.refusals).padStart(9, '0'), render: (r) => num(r, r.week.refusals) },
    { key: 'failed', header: `${m.weekFailedSignIns} (7d)`, sortable: true, searchable: false, sortValue: (r) => String(r.week.failedSignIns).padStart(9, '0'), render: (r) => num(r, r.week.failedSignIns) },
    { key: 'bans', header: `${m.weekBans} (7d)`, sortable: true, searchable: false, sortValue: (r) => String(r.week.bans).padStart(9, '0'), render: (r) => num(r, r.week.bans) },
    { key: 'blocked', header: `${m.weekBlocked} (7d)`, sortable: true, searchable: false, sortValue: (r) => String(r.week.blocked).padStart(9, '0'), render: (r) => num(r, r.week.blocked) },
    {
      key: 'scans', header: m.scans, searchable: false,
      render: (r) => r.reachable ? (
        <ul className="flex flex-wrap gap-1" aria-label={m.scans}>
          {SCAN_KINDS.map((k) => {
            const s = r.scans.find((x) => x.kind === k);
            const variant = !s || !s.at ? 'neutral' : s.findings > 0 ? 'error' : 'success';
            return (
              <li key={k}>
                <Badge variant={variant} size="sm" className="whitespace-nowrap">
                  {word(`scanShort_${k}`)}: {!s || !s.at ? '—' : fmt.int(s.findings)}
                </Badge>
              </li>
            );
          })}
        </ul>
      ) : '—',
    },
    { key: 'version', header: m.version, sortable: true, render: (r) => <code className="text-xs">{r.version || '—'}</code> },
  ];

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.fleetTitle}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-text-primary">{m.fleetTitle}</h2>
          {fleet.generatedAt && <p className="text-xs text-text-secondary">{fillInsights(m.fleetChecked, { date: fmt.dateTime(fleet.generatedAt) })}</p>}
        </div>
        {fleet.sites.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label={fillInsights(m.fleetSummary, { count: fmt.int(fleet.sites.length) })}>
            {ORDER.filter((s) => counts[s] > 0).map((s) => (
              <li key={s}>
                <Badge variant={STATE[s].variant}>
                  <FontAwesomeIcon icon={STATE[s].icon} className="mr-1" aria-hidden="true" />
                  {word(`state_${s}`)}: {fmt.int(counts[s])}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </header>
      <Card title={fillInsights(m.fleetSummary, { count: fmt.int(fleet.sites.length) })}>
        <DataTable
          mode="paginated"
          className="overflow-x-auto"
          caption={m.fleetTitle}
          columns={columns}
          rows={rows}
          rowId={(r) => r._id}
          searchable
          pageSize={20}
          emptyMessage={m.noSites}
        />
      </Card>
    </section>
  );
}
