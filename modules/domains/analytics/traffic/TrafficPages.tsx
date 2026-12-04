'use client';
import { useId, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { ButtonGroup } from '@/modules/ui/ButtonGroup';
import { Card } from '@/modules/ui/Card';
import { Select } from '@/modules/ui/Select';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column } from '@/modules/ui/Table/types';
import type { TrafficContentGroup, TrafficDecayRow, TrafficNotFoundRow, TrafficPageRow } from './types';
import { DeltaText, Muted, PagePath, ShareMeter, flowKeyLabel, type TrafficCtx } from './parts';
import { contentGroups, contentRows, pageFlow, trafficLabel, type FlowStep } from './trafficReport';

type PageRow = TrafficPageRow & Record<string, unknown>;

function PagesTable({ r, fmt, m, siteUrl }: TrafficCtx) {
  const n = (k: keyof TrafficPageRow, header: string, f: (v: number) => string, hideBelow?: 'sm' | 'md' | 'lg'): Column<PageRow> => ({
    key: k, header, align: 'right', sortable: true, searchable: false, hideBelow,
    render: (p) => <span className="tabular-nums">{f(p[k] as number)}</span>,
  });
  const columns: Column<PageRow>[] = [
    { key: 'key', header: m.page, tdClass: 'min-w-[14rem]', sortable: true, searchValue: (p) => `${p.title} ${p.key}`, sortValue: (p) => (p.title || p.key).toLowerCase(), render: (p) => <PagePath path={p.key} title={p.title} siteUrl={siteUrl} m={m} /> },
    n('views', m.views, fmt.int),
    n('visitors', m.visitors, fmt.int, 'md'),
    n('entries', m.entries, fmt.int, 'lg'),
    n('exits', m.exits, fmt.int, 'lg'),
    n('avgEngagedSeconds', m.avgTime, fmt.duration, 'md'),
    n('avgScroll', m.avgScroll, fmt.share, 'lg'),
    n('readRate', m.readRate, fmt.share, 'md'),
    n('copies', m.copies, fmt.int, 'lg'),
    n('rageClicks', m.rageClicks, fmt.int, 'lg'),
    n('errors', m.errorsCount, fmt.int, 'lg'),
  ];
  return (
    <DataTable<PageRow>
      mode="paginated"
      className="overflow-x-auto"
      caption={m.pages}
      columns={columns}
      rows={[...r.pages].sort((a, b) => b.views - a.views) as PageRow[]}
      rowId={(p) => p.key}
      searchable
      pageSize={10}
      searchPlaceholder={m.searchPlaceholder}
      emptyMessage={m.noData}
    />
  );
}

function FlowSide({ title, steps, fmt, m }: { title: string; steps: FlowStep[] } & Pick<TrafficCtx, 'fmt' | 'm'>) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <h4 className="text-xs font-semibold text-text-secondary">{title}</h4>
      {steps.length ? (
        <ul className="flex flex-col gap-2">
          {steps.map((s) => (
            <li key={s.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={s.key.startsWith('(') ? 'italic text-text-secondary' : 'break-all text-text-primary'}>{flowKeyLabel(s.key, m)}</span>
                <span className="shrink-0 tabular-nums text-text-secondary">{fmt.int(s.views)} · {fmt.share(s.share)}</span>
              </div>
              <ShareMeter share={s.share} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-text-secondary">{m.noData}</p>
      )}
    </div>
  );
}

/** From → page → to for one picked page (the top pages the host sent a flow for). */
function FlowCard({ r, fmt, m }: TrafficCtx) {
  const id = useId();
  const keys = r.flow.map((f) => f.key);
  const [picked, setPicked] = useState<string>(keys[0] ?? '');
  const flow = pageFlow(r.flow, keys.includes(picked) ? picked : keys[0]);
  return (
    <Card title={m.pageFlow} subtitle={m.pageFlowHint}>
      {flow ? (
        <div className="flex flex-col gap-4">
          <Select id={`${id}-flow`} label={m.pickPage} value={flow.key} onChange={(e) => setPicked(e.target.value)} options={keys.map((k) => ({ value: k, label: k }))} className="max-w-md" />
          <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start">
            <FlowSide title={m.flowFrom} steps={flow.from} fmt={fmt} m={m} />
            <div className="flex shrink-0 flex-col items-center gap-1 self-center rounded-lg border border-border bg-surface-sunken px-4 py-3 text-center">
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 rotate-90 text-text-secondary @3xl:rotate-0" aria-hidden="true" />
              <span className="break-all text-sm font-semibold text-text-primary">{flow.key}</span>
              <span className="text-xs tabular-nums text-text-secondary">{fmt.int(flow.views)} {m.views.toLowerCase()}</span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 rotate-90 text-text-secondary @3xl:rotate-0" aria-hidden="true" />
            </div>
            <FlowSide title={m.flowTo} steps={flow.to} fmt={fmt} m={m} />
          </div>
        </div>
      ) : (
        <Muted>{m.noData}</Muted>
      )}
    </Card>
  );
}

type NotFoundRow = TrafficNotFoundRow & Record<string, unknown>;

function NotFoundCard({ r, fmt, m }: TrafficCtx) {
  const columns: Column<NotFoundRow>[] = [
    { key: 'key', header: m.page, sortable: true, render: (x) => <span className="break-all text-text-primary">{x.key}</span> },
    { key: 'views', header: m.views, align: 'right', sortable: true, searchable: false, render: (x) => <span className="tabular-nums">{fmt.int(x.views)}</span> },
    { key: 'referrer', header: m.referrer, sortable: true, render: (x) => (x.referrer ? <span className="break-all">{x.referrer}</span> : <span className="text-text-secondary">{m.noReferrer}</span>) },
  ];
  return (
    <Card title={m.notFound} subtitle={m.notFoundHint}>
      <DataTable<NotFoundRow> mode="paginated" className="overflow-x-auto" caption={m.notFound} columns={columns} rows={[...r.notFound].sort((a, b) => b.views - a.views) as NotFoundRow[]} rowId={(x) => x.key} pageSize={10} emptyMessage={m.noData} />
    </Card>
  );
}

function ContentCard({ r, fmt, m }: TrafficCtx) {
  const groups = contentGroups(r.content);
  const [chosen, setChosen] = useState<TrafficContentGroup>(groups[0] ?? 'type');
  const group = groups.includes(chosen) ? chosen : groups[0];
  const rows = group ? contentRows(r.content, group) : [];
  type Row = (typeof rows)[number] & Record<string, unknown>;
  const columns: Column<Row>[] = [
    { key: 'label', header: trafficLabel(m, 'group', group ?? 'type'), sortable: true, render: (x) => <span className="font-medium text-text-primary">{x.label || x.key}</span> },
    { key: 'views', header: m.views, align: 'right', sortable: true, searchable: false, render: (x) => <span className="tabular-nums">{fmt.int(x.views)}</span> },
    { key: 'delta', header: m.change, align: 'right', sortable: true, searchable: false, sortValue: (x) => x.delta?.change ?? null, render: (x) => <DeltaText delta={x.delta} fmt={fmt} /> },
    { key: 'visitors', header: m.visitors, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (x) => <span className="tabular-nums">{fmt.int(x.visitors)}</span> },
    { key: 'avgEngagedSeconds', header: m.avgTime, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (x) => <span className="tabular-nums">{fmt.duration(x.avgEngagedSeconds)}</span> },
    { key: 'readRate', header: m.readRate, align: 'right', sortable: true, searchable: false, hideBelow: 'lg', render: (x) => <span className="tabular-nums">{fmt.share(x.readRate)}</span> },
  ];
  return (
    <Card
      title={m.content}
      headerRight={
        groups.length > 1 ? (
          <div role="group" aria-label={m.contentGroup}>
            <ButtonGroup size="xs" value={group} onChange={(v) => setChosen(v as TrafficContentGroup)} items={groups.map((g) => ({ value: g, label: trafficLabel(m, 'group', g) }))} />
          </div>
        ) : undefined
      }
    >
      {rows.length ? (
        <DataTable<Row> key={group} mode="paginated" className="overflow-x-auto" caption={`${m.content}: ${trafficLabel(m, 'group', group ?? 'type')}`} columns={columns} rows={rows as Row[]} rowId={(x) => x.key} pageSize={10} emptyMessage={m.noData} />
      ) : (
        <Muted>{m.noData}</Muted>
      )}
    </Card>
  );
}

type DecayRow = TrafficDecayRow & Record<string, unknown>;

function DecayCard({ r, fmt, m, siteUrl }: TrafficCtx) {
  const columns: Column<DecayRow>[] = [
    { key: 'key', header: m.page, sortable: true, tdClass: 'min-w-[12rem]', render: (x) => <PagePath path={x.key} title={x.title} siteUrl={siteUrl} m={m} /> },
    { key: 'views', header: m.views, align: 'right', sortable: true, searchable: false, render: (x) => <span className="tabular-nums">{fmt.int(x.views)}</span> },
    { key: 'earlierViews', header: m.earlierViews, align: 'right', sortable: true, searchable: false, hideBelow: 'md', render: (x) => <span className="tabular-nums">{fmt.int(x.earlierViews)}</span> },
    { key: 'change', header: m.change, align: 'right', sortable: true, searchable: false, render: (x) => <DeltaText delta={{ change: -x.change, good: false }} fmt={fmt} /> },
  ];
  return (
    <Card title={m.decay} subtitle={m.decayHint}>
      <DataTable<DecayRow> mode="paginated" className="overflow-x-auto" caption={m.decay} columns={columns} rows={[...r.decay].sort((a, b) => b.change - a.change) as DecayRow[]} rowId={(x) => x.key} pageSize={10} emptyMessage={m.noData} />
    </Card>
  );
}

/** Pages: the pages table, the page flow, the missing pages, content groups and pages losing visitors. */
export function TrafficPagesTab(ctx: TrafficCtx) {
  return (
    <div className="flex flex-col gap-4">
      <Card title={ctx.m.pages}>
        <PagesTable {...ctx} />
      </Card>
      <FlowCard {...ctx} />
      <ContentCard {...ctx} />
      <div className="grid gap-4 @6xl:grid-cols-2">
        <NotFoundCard {...ctx} />
        <DecayCard {...ctx} />
      </div>
    </div>
  );
}
