'use client';
import { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faTriangleExclamation, faCircleMinus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { Card } from '@/modules/ui/Card';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import { insightsFormat } from '../insights/format';
import { fillInsights } from '../insights/messages';
import { SCAN_KINDS, type SecurityScanFinding, type SecurityScanKind, type SecurityScans } from './types';
import { DEFAULT_SECURITY_TOOLS_MESSAGES, type SecurityToolsMessages } from './toolsMessages';
import { scanState, type ScanState } from './tools';

type SecurityScansViewProps = {
  /** The latest run of each scan the host keeps. */
  scans: SecurityScans;
  /** Date and number formats (BCP 47). Default = the browser's. */
  locale?: string;
  /** Any subset of the view's words. */
  messages?: Partial<SecurityToolsMessages>;
  /** Shows "Scan now" when given; the host runs every scan and passes new `scans`. */
  onScan?: () => void;
  /** A scan is running: the button is busy. */
  scanning?: boolean;
  className?: string;
};

type Row = SecurityScanFinding & { kind: SecurityScanKind; _id: string };

const STATE: Record<ScanState, { variant: 'success' | 'error' | 'neutral'; icon: typeof faCircleCheck }> = {
  clean: { variant: 'success', icon: faCircleCheck },
  findings: { variant: 'error', icon: faTriangleExclamation },
  never: { variant: 'neutral', icon: faCircleMinus },
};

/**
 * SecurityScansView — the daily scans: one card per scan (files, database, updates and settings) with its state in
 * words and an icon (clean, findings, not run), when it last ran and how much it checked; then every finding in one
 * searchable table (scan, where, rule in words, detail). "Scan now" when the host can run them on demand.
 */
export function SecurityScansView({ scans, locale, messages, onScan, scanning = false, className }: SecurityScansViewProps) {
  const m = useMemo(() => ({ ...DEFAULT_SECURITY_TOOLS_MESSAGES, ...messages }), [messages]);
  const fmt = useMemo(() => insightsFormat(locale), [locale]);
  const label = (key: string, fallback: string) => (m as Record<string, string>)[key] ?? fallback;
  const byKind = new Map(scans.runs.map((r) => [r.kind, r]));
  const rows: Row[] = SCAN_KINDS.flatMap((k) => (byKind.get(k)?.findings ?? []).map((f, i) => ({ ...f, kind: k, _id: `${k}-${i}` })));

  const stateText = (s: ScanState, n: number) =>
    s === 'clean' ? m.stateClean : s === 'never' ? m.stateNever : n === 1 ? m.stateFindingsOne : fillInsights(m.stateFindingsMany, { count: fmt.int(n) });

  const columns: Column<Row>[] = [
    { key: 'kind', header: m.scan, sortable: true, searchValue: (r) => label(`kind_${r.kind}`, r.kind), render: (r) => label(`kind_${r.kind}`, r.kind) },
    { key: 'where', header: m.where, sortable: true, render: (r) => <code className="inline-block min-w-48 text-xs [overflow-wrap:anywhere]">{r.where}</code> },
    { key: 'rule', header: m.rule, sortable: true, searchValue: (r) => `${r.rule} ${label(`rule_${r.rule}`, r.rule)}`, render: (r) => label(`rule_${r.rule}`, r.rule) },
    { key: 'detail', header: m.detail, render: (r) => <span className="inline-block min-w-48 text-text-secondary [overflow-wrap:anywhere]">{r.detail}</span> },
  ];

  return (
    <section className={cn('@container flex w-full min-w-0 flex-col gap-4', className)} aria-label={m.scansTitle}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-text-primary">{m.scansTitle}</h2>
        {onScan && (
          <Button variant="primary" size="sm" onClick={onScan} loading={scanning} disabled={scanning} aria-busy={scanning}>
            {scanning ? m.scanning : m.scanNow}
          </Button>
        )}
      </header>
      <Callout variant="info" title={null}>{m.scansNote}</Callout>
      <div className="grid gap-3 @2xl:grid-cols-3">
        {SCAN_KINDS.map((k) => {
          const run = byKind.get(k);
          const s = scanState(run);
          const n = run?.findings.length ?? 0;
          return (
            <Card key={k} title={label(`kind_${k}`, k)}>
              <div className="flex flex-col gap-2">
                <Badge variant={STATE[s].variant} className="self-start">
                  <FontAwesomeIcon icon={STATE[s].icon} className="mr-1" aria-hidden="true" />
                  {stateText(s, n)}
                </Badge>
                <p className="text-sm text-text-secondary">{run?.at ? fillInsights(m.lastRun, { date: fmt.dateTime(run.at) }) : m.neverRun}</p>
                {run?.at && <p className="text-sm tabular-nums text-text-secondary">{fillInsights(m.checked, { count: fmt.int(run.checked) })}</p>}
              </div>
            </Card>
          );
        })}
      </div>
      <Card title={m.findings}>
        <DataTable
          mode="paginated"
          className="overflow-x-auto"
          caption={m.findings}
          columns={columns}
          rows={rows}
          rowId={(r) => r._id}
          searchable
          pageSize={20}
          emptyMessage={m.noFindings}
        />
      </Card>
    </section>
  );
}
